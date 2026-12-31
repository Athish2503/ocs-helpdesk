import { Router } from "express";
import {
  registerHandler,
  loginHandler,
  refreshHandler,
  meHandler,
  logoutHandler,
  requestMagicLinkHandler,
  magicLoginHandler,
  requestEmailOtpHandler,
  verifyEmailOtpHandler,
  forgotPasswordHandler,
  resetPasswordHandler,
  setupPasswordHandler,
  verifyInvitationTokenHandler,
} from "./auth.controller.js";
import { requireAuth } from "../../middleware/auth.middleware.js";
import { createRateLimiter } from "../../middleware/rateLimit.middleware.js";

const router = Router();

// Strict rate limiters to prevent brute-force & email bombing
const authVerifyLimiter = createRateLimiter({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: 15,
  keyPrefix: "auth-verify",
  message: "Too many authentication attempts. Please try again in 15 minutes.",
});

const authEmailRequestLimiter = createRateLimiter({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: 5,
  keyPrefix: "auth-email",
  message: "Too many verification requests. Please wait before requesting another.",
});

const authRefreshLimiter = createRateLimiter({
  windowMs: 15 * 60 * 1000,
  max: 60,
  keyPrefix: "auth-refresh",
});

// Public routes
router.post("/register", authVerifyLimiter, registerHandler);
router.post("/login", authVerifyLimiter, loginHandler);
router.post("/refresh", authRefreshLimiter, refreshHandler);
router.post("/logout", logoutHandler);
router.post("/magic-link", authEmailRequestLimiter, requestMagicLinkHandler);
router.post("/magic-login", authVerifyLimiter, magicLoginHandler);
router.post("/otp/request", authEmailRequestLimiter, requestEmailOtpHandler);
router.post("/otp/verify", authVerifyLimiter, verifyEmailOtpHandler);
router.post("/forgot-password", authEmailRequestLimiter, forgotPasswordHandler);
router.post("/reset-password", authVerifyLimiter, resetPasswordHandler);
router.get("/invitation/verify-token", authVerifyLimiter, verifyInvitationTokenHandler);
router.post("/invitation/setup-password", authVerifyLimiter, setupPasswordHandler);


// Protected routes (requires a valid access token)
router.get("/me", requireAuth, meHandler);

export default router;
