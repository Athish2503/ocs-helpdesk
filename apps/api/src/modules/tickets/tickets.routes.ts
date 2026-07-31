import { Router } from "express";
import {
  createTicketHandler,
  listTicketsHandler,
  getTicketByIdHandler,
  addTicketMessageHandler,
  updateTicketHandler,
  uploadTicketAttachmentHandler,
  downloadTicketAttachmentHandler,
} from "./tickets.controller.js";
import { requireAuth } from "../../middleware/auth.middleware.js";
import { ticketAttachmentUpload } from "../../middleware/uploadMiddleware.js";

const router = Router();

// Apply requireAuth middleware globally to all ticket routes
router.use(requireAuth);

router.post("/", createTicketHandler);
router.get("/", listTicketsHandler);
router.get("/:id", getTicketByIdHandler);
router.post("/:id/messages", addTicketMessageHandler);
router.patch("/:id", updateTicketHandler);

// ── Attachment routes ────────────────────────────────────────────────────────
// POST: Upload a new attachment (uses broad MIME type support for ticket docs)
router.post("/:id/attachments", ticketAttachmentUpload.single("file"), uploadTicketAttachmentHandler);

// GET: Authenticated, authorized download — no raw static file serving for attachments
router.get("/:id/attachments/:attachmentId", downloadTicketAttachmentHandler);

export default router;
