import crypto from "crypto";
export function validateCrmSignature(req, res, next) {
    const signature = req.headers["x-crm-signature"];
    const secret = process.env["CRM_WEBHOOK_SECRET"] ||
        (process.env["NODE_ENV"] === "development" ? "dev-crm-secret-key-change-me" : "");
    if (!secret) {
        res.status(500).json({
            success: false,
            error: { code: "CONFIG_ERROR", message: "CRM_WEBHOOK_SECRET is not configured." },
        });
        return;
    }
    // Allow bypass in local development if header is 'test-signature'
    if (process.env["NODE_ENV"] === "development" && signature === "test-signature") {
        return next();
    }
    if (!signature || typeof signature !== "string") {
        res.status(401).json({
            success: false,
            error: { code: "UNAUTHORIZED", message: "CRM webhook signature header is missing." },
        });
        return;
    }
    try {
        const rawBody = JSON.stringify(req.body);
        const computedSignature = crypto
            .createHmac("sha256", secret)
            .update(rawBody)
            .digest("hex");
        const sigBuf = Buffer.from(signature, "utf8");
        const compBuf = Buffer.from(computedSignature, "utf8");
        if (sigBuf.length !== compBuf.length || !crypto.timingSafeEqual(sigBuf, compBuf)) {
            res.status(403).json({
                success: false,
                error: { code: "FORBIDDEN", message: "Invalid CRM webhook signature." },
            });
            return;
        }
        next();
    }
    catch (err) {
        next(err);
    }
}
