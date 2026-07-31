import multer from "multer";
import path from "path";
import fs from "fs";
// @ts-ignore
import sharp from "sharp";
/**
 * Base directory for all uploads. Configurable via env for production
 * (e.g., a mounted Docker volume path or network storage mount point).
 */
export const UPLOADS_BASE_DIR = process.env["UPLOADS_BASE_DIR"] || "./uploads";
// Upload configuration
export const UPLOAD_CONFIG = {
    KB_IMAGES: {
        destination: path.join(UPLOADS_BASE_DIR, "kb/images"),
        maxFileSize: 5 * 1024 * 1024, // 5MB
        allowedMimeTypes: ["image/jpeg", "image/png", "image/gif", "image/webp"],
        allowedExtensions: [".jpg", ".jpeg", ".png", ".gif", ".webp"],
    },
    TICKET_ATTACHMENTS: {
        destination: path.join(UPLOADS_BASE_DIR, "ticket-attachments"),
        maxFileSize: 20 * 1024 * 1024, // 20MB — tickets may include PDFs, docs, etc.
        allowedMimeTypes: [
            // Images
            "image/jpeg",
            "image/png",
            "image/gif",
            "image/webp",
            "image/svg+xml",
            // Documents
            "application/pdf",
            "application/msword",
            "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
            "application/vnd.ms-excel",
            "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
            "text/plain",
            "text/csv",
            // Archives
            "application/zip",
            "application/x-zip-compressed",
            "application/x-rar-compressed",
        ],
        allowedExtensions: [
            ".jpg", ".jpeg", ".png", ".gif", ".webp", ".svg",
            ".pdf",
            ".doc", ".docx",
            ".xls", ".xlsx",
            ".txt", ".csv",
            ".zip", ".rar",
        ],
    },
};
// Ensure upload directory exists
const ensureUploadDir = (dir) => {
    if (!fs.existsSync(dir)) {
        fs.mkdirSync(dir, { recursive: true });
    }
};
// ─── KB Image upload (existing — unchanged) ─────────────────────────────────
const kbStorage = multer.diskStorage({
    destination: (req, file, cb) => {
        const uploadPath = UPLOAD_CONFIG.KB_IMAGES.destination;
        ensureUploadDir(uploadPath);
        cb(null, uploadPath);
    },
    filename: (req, file, cb) => {
        const uniqueSuffix = Date.now() + "-" + Math.round(Math.random() * 1e9);
        const ext = path.extname(file.originalname).toLowerCase();
        cb(null, `kb-${uniqueSuffix}${ext}`);
    },
});
const kbFileFilter = (req, file, cb) => {
    const allowedTypes = UPLOAD_CONFIG.KB_IMAGES.allowedMimeTypes;
    const ext = path.extname(file.originalname).toLowerCase();
    const allowedExts = UPLOAD_CONFIG.KB_IMAGES.allowedExtensions;
    if (allowedTypes.includes(file.mimetype) && allowedExts.includes(ext)) {
        cb(null, true);
    }
    else {
        const err = new Error(`Invalid file type. Only ${allowedExts.join(", ")} files are allowed.`);
        err.statusCode = 400;
        cb(err, false);
    }
};
export const uploadKBImage = multer({
    storage: kbStorage,
    fileFilter: kbFileFilter,
    limits: { fileSize: UPLOAD_CONFIG.KB_IMAGES.maxFileSize },
});
// ─── Ticket Attachment upload ────────────────────────────────────────────────
const ticketAttachmentStorage = multer.diskStorage({
    destination: (req, file, cb) => {
        const uploadPath = UPLOAD_CONFIG.TICKET_ATTACHMENTS.destination;
        ensureUploadDir(uploadPath);
        cb(null, uploadPath);
    },
    filename: (req, file, cb) => {
        // Sanitize original name — strip path separators and limit length
        const originalName = path.basename(file.originalname)
            .replace(/[^a-zA-Z0-9._-]/g, "_")
            .slice(0, 100);
        const uniqueSuffix = Date.now() + "-" + Math.round(Math.random() * 1e9);
        const ext = path.extname(originalName).toLowerCase();
        const base = path.basename(originalName, ext);
        cb(null, `ticket-${uniqueSuffix}-${base}${ext}`);
    },
});
const ticketAttachmentFileFilter = (req, file, cb) => {
    const allowedTypes = UPLOAD_CONFIG.TICKET_ATTACHMENTS.allowedMimeTypes;
    const ext = path.extname(file.originalname).toLowerCase();
    const allowedExts = UPLOAD_CONFIG.TICKET_ATTACHMENTS.allowedExtensions;
    if (allowedTypes.includes(file.mimetype) && allowedExts.includes(ext)) {
        cb(null, true);
    }
    else {
        const err = new Error(`Invalid file type. Allowed: ${allowedExts.join(", ")}`);
        err.statusCode = 400;
        cb(err, false);
    }
};
export const ticketAttachmentUpload = multer({
    storage: ticketAttachmentStorage,
    fileFilter: ticketAttachmentFileFilter,
    limits: { fileSize: UPLOAD_CONFIG.TICKET_ATTACHMENTS.maxFileSize },
});
// ─── Shared utilities ────────────────────────────────────────────────────────
/**
 * Get image dimensions using sharp (images only).
 */
export async function getImageDimensions(filePath) {
    try {
        const metadata = await sharp(filePath).metadata();
        return { width: metadata.width || null, height: metadata.height || null };
    }
    catch (error) {
        console.error("Error getting image dimensions:", error);
        return { width: null, height: null };
    }
}
/**
 * Delete an uploaded file from the filesystem.
 */
export function deleteUploadedFile(filePath) {
    try {
        if (fs.existsSync(filePath)) {
            fs.unlinkSync(filePath);
            return true;
        }
        return false;
    }
    catch (error) {
        console.error("Error deleting file:", error);
        return false;
    }
}
