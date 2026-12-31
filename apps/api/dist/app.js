import express from "express";
import cors from "cors";
import authRouter from "./modules/auth/auth.routes.js";
import categoriesRouter from "./modules/categories/categories.routes.js";
import ticketsRouter from "./modules/tickets/tickets.routes.js";
import usersRouter from "./modules/users/users.routes.js";
import teamsRouter from "./modules/teams/teams.routes.js";
import kbRouter from "./modules/kb/kb.routes.js";
import syncRouter from "./modules/sync/sync.routes.js";
import integrationsRouter from "./modules/integrations/integrations.routes.js";
import slaRouter from "./modules/sla/sla.router.js";
import { errorHandler } from "./middleware/error.middleware.js";
import { setupSwagger } from "./config/swagger.js";
const app = express();
// Trust reverse proxy (Nginx) for accurate req.ip & req.secure
app.set("trust proxy", 1);
app.disable("x-powered-by");
// ---------------------------------------------------------------------------
// Global middleware
// ---------------------------------------------------------------------------
const allowedOrigins = new Set([
    process.env["FRONTEND_URL"],
    ...(process.env["ALLOWED_ORIGINS"]?.split(",").map((o) => o.trim()) || []),
    ...(process.env["NODE_ENV"] !== "production"
        ? ["http://localhost:3000", "http://localhost:3001", "http://127.0.0.1:3000", "http://127.0.0.1:3001"]
        : []),
].filter((v) => Boolean(v)));
app.use(cors({
    origin: (origin, callback) => {
        // Allow non-browser / server-to-server requests without Origin header
        if (!origin)
            return callback(null, true);
        if (allowedOrigins.has(origin) || allowedOrigins.has("*")) {
            return callback(null, true);
        }
        return callback(new Error("CORS policy: Origin not allowed"));
    },
    credentials: true,
    methods: ["GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"],
    allowedHeaders: ["Content-Type", "Authorization", "X-Signature", "X-Timestamp", "X-CRM-Signature"],
}));
// Global security headers
app.use((req, res, next) => {
    res.setHeader("X-Content-Type-Options", "nosniff");
    res.setHeader("X-Frame-Options", "DENY");
    res.setHeader("Referrer-Policy", "strict-origin-when-cross-origin");
    if (req.secure) {
        res.setHeader("Strict-Transport-Security", "max-age=31536000; includeSubDomains");
    }
    next();
});
app.use(express.json({ limit: "2mb" }));
app.use(express.urlencoded({ extended: true, limit: "2mb" }));
// KB article images are public (they appear in the public-facing knowledge base).
// Ticket attachments must ONLY be served through the authenticated API endpoint.
// DO NOT add a blanket "/uploads" static route — it would expose ticket files without auth.
app.use("/uploads/kb", express.static("uploads/kb"));
// Swagger documentation (disabled in production unless explicitly enabled)
if (process.env["NODE_ENV"] !== "production" || process.env["ENABLE_SWAGGER"] === "true") {
    setupSwagger(app);
}
// ---------------------------------------------------------------------------
// Health check
// ---------------------------------------------------------------------------
app.get("/health", (_, res) => {
    res.json({ success: true, message: "API running" });
});
// ---------------------------------------------------------------------------
// API routes
// ---------------------------------------------------------------------------
app.use("/api/auth", authRouter);
app.use("/api/sync", syncRouter);
app.use("/api/integrations", integrationsRouter);
app.use("/api/categories", categoriesRouter);
app.use("/api/tickets", ticketsRouter);
app.use("/api/users", usersRouter);
app.use("/api/teams", teamsRouter);
app.use("/api/kb", kbRouter);
app.use("/api/sla", slaRouter);
// ---------------------------------------------------------------------------
// 404 handler — must be after all routes
// ---------------------------------------------------------------------------
app.use((_req, res) => {
    res.status(404).json({
        success: false,
        error: { code: "NOT_FOUND", message: "Route not found" },
    });
});
// ---------------------------------------------------------------------------
// Centralised error handler — must be last
// ---------------------------------------------------------------------------
app.use(errorHandler);
export default app;
