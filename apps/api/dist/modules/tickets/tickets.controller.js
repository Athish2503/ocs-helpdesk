import path from "path";
import fs from "fs";
import { createTicketSchema, addMessageSchema, updateTicketSchema } from "./tickets.schemas.js";
import * as TicketsService from "./tickets.service.js";
import { sseManager } from "../../services/sse.service.js";
import { prisma } from "../../config/prisma.js";
import { UPLOADS_BASE_DIR } from "../../middleware/uploadMiddleware.js";
import { canAccessTicket } from "../../middleware/abac.middleware.js";
function ok(res, data, statusCode = 200) {
    res.status(statusCode).json({ success: true, data });
}
// ─── Ticket CRUD Handlers ────────────────────────────────────────────────────
export async function createTicketHandler(req, res, next) {
    try {
        const input = createTicketSchema.parse(req.body);
        const isStaff = req.user.role !== "CUSTOMER";
        if (isStaff && !input.customerId) {
            res.status(400).json({
                success: false,
                error: { message: "Customer is required when creating a ticket on behalf of a customer." },
            });
            return;
        }
        const targetCustomerId = isStaff ? input.customerId : req.user.id;
        const ticket = await TicketsService.createTicket(input, targetCustomerId, req.user.role, req.user.email, req.user.id);
        // ── Real-time SSE: Targeted broadcast ─────────────────────────────────
        // Payload includes enough metadata for clients to decide whether to refresh
        const ssePayload = {
            ticketId: ticket.id,
            action: "create",
            assignedAgentId: ticket.agentId ?? null,
            assignedTeamId: ticket.teamId ?? null,
            customerId: ticket.customerId,
            priority: ticket.priority,
            status: ticket.status,
        };
        // 1. Notify the assigned agent directly (if any)
        if (ticket.agentId) {
            sseManager.broadcastToUser(ticket.agentId, "ticket.update", ssePayload);
        }
        // 2. Notify all team members (if assigned to a team)
        if (ticket.teamId) {
            const team = await prisma.team.findUnique({
                where: { id: ticket.teamId },
                select: { members: { select: { id: true } } },
            });
            if (team) {
                const memberIds = team.members.map((m) => m.id).filter((id) => id !== ticket.agentId);
                sseManager.broadcastToUsers(memberIds, "ticket.update", ssePayload);
            }
        }
        // 3. Notify all admins
        sseManager.broadcastToUsersWithRole("ADMIN", "ticket.update", ssePayload);
        // 4. Notify the customer (so their ticket list refreshes)
        sseManager.broadcastToUser(ticket.customerId, "ticket.update", ssePayload);
        ok(res, { ticket }, 201);
    }
    catch (err) {
        next(err);
    }
}
export async function listTicketsHandler(req, res, next) {
    try {
        const tickets = await TicketsService.listTickets(req.user);
        ok(res, { tickets });
    }
    catch (err) {
        next(err);
    }
}
export async function getTicketByIdHandler(req, res, next) {
    try {
        const id = req.params["id"];
        const ticket = await TicketsService.getTicketById(id, req.user);
        ok(res, { ticket });
    }
    catch (err) {
        next(err);
    }
}
export async function addTicketMessageHandler(req, res, next) {
    try {
        const id = req.params["id"];
        const input = addMessageSchema.parse(req.body);
        const message = await TicketsService.addTicketMessage(id, input, req.user.id, req.user);
        // Notify ticket participants about the new message
        const ticket = await prisma.ticket.findUnique({
            where: { id },
            select: { agentId: true, teamId: true, customerId: true, team: { select: { members: { select: { id: true } } } } },
        });
        if (ticket) {
            const ssePayload = { ticketId: id, action: "message" };
            if (ticket.agentId)
                sseManager.broadcastToUser(ticket.agentId, "ticket.update", ssePayload);
            if (ticket.team) {
                const memberIds = ticket.team.members.map((m) => m.id).filter((mid) => mid !== ticket.agentId);
                sseManager.broadcastToUsers(memberIds, "ticket.update", ssePayload);
            }
            sseManager.broadcastToUser(ticket.customerId, "ticket.update", ssePayload);
            sseManager.broadcastToUsersWithRole("ADMIN", "ticket.update", ssePayload);
        }
        ok(res, { message }, 201);
    }
    catch (err) {
        next(err);
    }
}
export async function updateTicketHandler(req, res, next) {
    try {
        const id = req.params["id"];
        const input = updateTicketSchema.parse(req.body);
        const ticket = await TicketsService.updateTicket(id, input, req.user);
        // ── Real-time SSE: Broadcast assignment/status changes ─────────────────
        const ssePayload = {
            ticketId: ticket.id,
            action: "update",
            assignedAgentId: ticket.agentId ?? null,
            assignedTeamId: ticket.teamId ?? null,
            status: ticket.status,
            priority: ticket.priority,
        };
        // 1. Notify the (new) assigned agent
        if (ticket.agentId) {
            sseManager.broadcastToUser(ticket.agentId, "ticket.update", ssePayload);
        }
        // 2. Notify team members
        if (ticket.teamId) {
            const team = await prisma.team.findUnique({
                where: { id: ticket.teamId },
                select: { members: { select: { id: true } } },
            });
            if (team) {
                const memberIds = team.members.map((m) => m.id).filter((id) => id !== ticket.agentId);
                sseManager.broadcastToUsers(memberIds, "ticket.update", ssePayload);
            }
        }
        // 3. Notify all admins
        sseManager.broadcastToUsersWithRole("ADMIN", "ticket.update", ssePayload);
        // 4. Notify the customer
        sseManager.broadcastToUser(ticket.customerId, "ticket.update", ssePayload);
        // 5. If the actor's userId differs from assigned agent (e.g. admin reassigning), notify actor too
        if (req.user.id !== ticket.agentId) {
            sseManager.broadcastToUser(req.user.id, "ticket.update", ssePayload);
        }
        ok(res, { ticket });
    }
    catch (err) {
        next(err);
    }
}
// ─── Attachment Handlers ─────────────────────────────────────────────────────
/**
 * POST /api/tickets/:id/attachments
 *
 * Upload a file attachment to a ticket.
 * - Uses ticketAttachmentUpload multer (broad MIME support, dedicated directory).
 * - Stores the relative filesystem path in DB (not the URL).
 * - Verifies ticket exists before storing attachment.
 */
export async function uploadTicketAttachmentHandler(req, res, next) {
    try {
        const id = req.params.id;
        if (!req.file) {
            res.status(400).json({ success: false, error: { message: "No file uploaded" } });
            return;
        }
        const ticket = await prisma.ticket.findUnique({ where: { id } });
        if (!ticket) {
            // Clean up the uploaded file
            fs.unlink(req.file.path, () => { });
            res.status(404).json({ success: false, error: { message: "Ticket not found" } });
            return;
        }
        const allowed = await canAccessTicket(req.user.id, req.user.role, id);
        if (!allowed) {
            fs.unlink(req.file.path, () => { });
            res.status(403).json({ success: false, error: { message: "Access denied to this ticket" } });
            return;
        }
        // Store relative path from uploads base dir (portable across environments)
        // e.g. "ticket-attachments/ticket-1234567890-filename.pdf"
        const relativePath = path.relative(path.resolve(UPLOADS_BASE_DIR), path.resolve(req.file.path)).replace(/\\/g, "/"); // normalize to forward slashes
        const attachment = await prisma.ticketAttachment.create({
            data: {
                ticketId: id,
                filename: req.file.originalname, // human-readable original name for display
                filePath: relativePath, // filesystem-relative path (not URL) for serving
                mimeType: req.file.mimetype,
                uploadedById: req.user.id,
            },
            include: {
                uploadedBy: { select: { id: true, name: true, role: true } },
            },
        });
        console.log(`[Attachment] Uploaded: ticketId=${id}, filename=${req.file.originalname}, ` +
            `storedAs=${req.file.filename}, uploadedBy=${req.user.id}`);
        // Notify ticket participants about new attachment
        const ssePayload = { ticketId: id, action: "attachment", attachmentId: attachment.id };
        if (ticket.agentId)
            sseManager.broadcastToUser(ticket.agentId, "ticket.update", ssePayload);
        sseManager.broadcastToUser(ticket.customerId, "ticket.update", ssePayload);
        sseManager.broadcastToUsersWithRole("ADMIN", "ticket.update", ssePayload);
        res.status(201).json({ success: true, data: { attachment } });
    }
    catch (err) {
        // Clean up file on error
        if (req.file?.path) {
            fs.unlink(req.file.path, () => { });
        }
        next(err);
    }
}
/**
 * GET /api/tickets/:id/attachments/:attachmentId
 *
 * Authenticated, authorized attachment download endpoint.
 *
 * Security:
 * - User must be authenticated (requireAuth applied in routes).
 * - Customer can only download attachments from their own tickets.
 * - Agents/admins can download attachments from tickets they have access to.
 * - Path traversal prevention: only filenames within the controlled upload dir are served.
 * - Content-Disposition header forces browser download with safe filename.
 */
export async function downloadTicketAttachmentHandler(req, res, next) {
    try {
        const { id: ticketId, attachmentId } = req.params;
        const user = req.user;
        // 1. Load the attachment record
        const attachment = await prisma.ticketAttachment.findUnique({
            where: { id: attachmentId },
            include: {
                ticket: {
                    select: {
                        id: true,
                        customerId: true,
                        agentId: true,
                        teamId: true,
                    },
                },
            },
        });
        if (!attachment || attachment.ticketId !== ticketId) {
            res.status(404).json({ success: false, error: { message: "Attachment not found" } });
            return;
        }
        const ticket = attachment.ticket;
        // 2. Authorization check
        if (user.role === "CUSTOMER") {
            // Customers can only access their own tickets' attachments
            if (ticket.customerId !== user.id) {
                res.status(403).json({ success: false, error: { message: "Access denied" } });
                return;
            }
        }
        else if (user.role === "AGENT" ||
            user.role === "SUPERVISOR" ||
            user.role === "SUPPORT_L1" ||
            user.role === "SUPPORT_L2" ||
            user.role === "BILLING") {
            // Agents must be the assigned agent or a team member
            const isAssignedAgent = ticket.agentId === user.id;
            let isTeamMember = false;
            if (!isAssignedAgent && ticket.teamId) {
                const teamMembership = await prisma.team.findFirst({
                    where: { id: ticket.teamId, members: { some: { id: user.id } } },
                });
                isTeamMember = !!teamMembership;
            }
            const isUnassigned = !ticket.agentId && !ticket.teamId;
            if (!isAssignedAgent && !isTeamMember && !isUnassigned) {
                res.status(403).json({ success: false, error: { message: "Access denied to this ticket's attachments" } });
                return;
            }
        }
        // ADMIN role: no restrictions
        // 3. Resolve the filesystem path safely (prevent path traversal)
        const uploadsBaseResolved = path.resolve(UPLOADS_BASE_DIR);
        const filePath = path.resolve(uploadsBaseResolved, attachment.filePath);
        // Ensure the resolved path stays within the uploads directory
        if (!filePath.startsWith(uploadsBaseResolved + path.sep) && filePath !== uploadsBaseResolved) {
            console.error(`[Attachment] Path traversal attempt blocked: userId=${user.id}, ` +
                `attachmentId=${attachmentId}, requestedPath=${attachment.filePath}`);
            res.status(400).json({ success: false, error: { message: "Invalid attachment path" } });
            return;
        }
        // 4. Verify file exists on disk
        if (!fs.existsSync(filePath)) {
            console.error(`[Attachment] File missing on disk: ${filePath} (attachmentId=${attachmentId})`);
            res.status(404).json({ success: false, error: { message: "Attachment file not found on server" } });
            return;
        }
        // 5. Sanitize the filename for Content-Disposition header
        // Remove any characters that could break the header value
        const safeFilename = attachment.filename.replace(/[^a-zA-Z0-9._\- ]/g, "_");
        // 6. Stream the file with proper security headers
        res.setHeader("Content-Type", attachment.mimeType);
        res.setHeader("Content-Disposition", `attachment; filename="${safeFilename}"; filename*=UTF-8''${encodeURIComponent(safeFilename)}`);
        res.setHeader("X-Content-Type-Options", "nosniff");
        res.setHeader("Cache-Control", "no-store"); // Don't cache authenticated downloads
        console.log(`[Attachment] Download: userId=${user.id}, role=${user.role}, ` +
            `ticketId=${ticketId}, attachmentId=${attachmentId}, filename=${safeFilename}`);
        const stream = fs.createReadStream(filePath);
        stream.on("error", (streamErr) => {
            console.error(`[Attachment] Stream error for ${filePath}:`, streamErr);
            if (!res.headersSent) {
                res.status(500).json({ success: false, error: { message: "Failed to stream file" } });
            }
        });
        stream.pipe(res);
    }
    catch (err) {
        next(err);
    }
}
