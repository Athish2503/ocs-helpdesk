import crypto from "crypto";
import { prisma } from "../../config/prisma.js";
import { hashPassword, verifyPassword } from "../../utils/password.js";
import { signAccessToken, signRefreshToken, verifyRefreshToken, refreshTokenExpiresAt, } from "../../utils/jwt.js";
import { sendMagicLinkEmail, sendPasswordResetEmail, sendInvitationEmail, sendLoginOtpEmail } from "../../services/email.service.js";
// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------
import { DEFAULT_PERMISSIONS } from "../../middleware/role.middleware.js";
async function toPublicUser(user) {
    const rolePerm = await prisma.rolePermission.findUnique({
        where: { role: user.role },
    });
    const permissions = rolePerm?.permissions ?? DEFAULT_PERMISSIONS[user.role] ?? [];
    return {
        id: user.id,
        name: user.name,
        email: user.email,
        role: user.role,
        isActive: user.isActive,
        emailVerified: user.emailVerified,
        createdAt: user.createdAt,
        permissions,
    };
}
function buildTokens(user, overrideEmail) {
    const accessToken = signAccessToken({ sub: user.id, email: overrideEmail || user.email, role: user.role });
    const refreshToken = signRefreshToken(user.id);
    return { accessToken, refreshToken };
}
// ---------------------------------------------------------------------------
// Register
// ---------------------------------------------------------------------------
export async function register(input) {
    const error = new Error("Self-registration is disabled. Customer accounts must be created in the CRM and invited.");
    error.statusCode = 400;
    throw error;
}
// ---------------------------------------------------------------------------
// Login
// ---------------------------------------------------------------------------
export async function login(input) {
    // 1. Look up user by email or phone format
    const identifier = input.email.trim();
    const isEmail = identifier.includes("@");
    let user = null;
    let loggedInWithSecondaryEmail = false;
    let secondaryEmailValue = "";
    if (isEmail) {
        user = await prisma.user.findUnique({ where: { email: identifier.toLowerCase() } });
        if (!user) {
            // Find CRM Customer by secondary email (case-insensitive)
            const crmCustomer = await prisma.crmCustomer.findFirst({
                where: {
                    secondaryEmail: {
                        equals: identifier,
                        mode: "insensitive",
                    },
                },
                include: { user: true },
            });
            if (crmCustomer?.user) {
                user = crmCustomer.user;
                loggedInWithSecondaryEmail = true;
                secondaryEmailValue = identifier.toLowerCase();
            }
        }
    }
    else {
        // Search by user's direct phone number
        user = await prisma.user.findFirst({
            where: { phoneNumber: identifier }
        });
        // Fallback: search crm customer records
        if (!user) {
            const crmCustomer = await prisma.crmCustomer.findFirst({
                where: {
                    OR: [
                        { primaryPhone: identifier },
                        { secondaryPhone: identifier }
                    ]
                },
                include: { user: true }
            });
            if (crmCustomer?.user) {
                user = crmCustomer.user;
            }
        }
    }
    // Use a generic message to prevent user enumeration attacks
    const invalidCredentials = new Error("Invalid email/phone or password");
    invalidCredentials.statusCode = 401;
    if (!user)
        throw invalidCredentials;
    // 2. Verify password
    if (!user.passwordHash) {
        const err = new Error("This account is not set up. Please use your setup password link or contact an administrator.");
        err.statusCode = 401;
        throw err;
    }
    const passwordValid = await verifyPassword(input.password, user.passwordHash);
    if (!passwordValid)
        throw invalidCredentials;
    // 3. Ensure email is verified (only for non-customers)
    if (!user.emailVerified && user.role !== "CUSTOMER") {
        const err = new Error("Please verify your email address before logging in. Check your inbox for the verification link.");
        err.statusCode = 403;
        throw err;
    }
    // 4. Ensure account is active
    if (!user.isActive) {
        const err = new Error("Your account has been deactivated. Please contact support.");
        err.statusCode = 403;
        throw err;
    }
    // Update lastLoginAt
    await prisma.user.update({
        where: { id: user.id },
        data: { lastLoginAt: new Date() }
    });
    // 5. Issue tokens
    const { accessToken, refreshToken } = buildTokens(user, loggedInWithSecondaryEmail ? secondaryEmailValue : undefined);
    // 6. Persist refresh token
    await prisma.refreshToken.create({
        data: {
            token: refreshToken,
            userId: user.id,
            expiresAt: refreshTokenExpiresAt(),
        },
    });
    return {
        user: await toPublicUser(user),
        tokens: { accessToken, refreshToken },
    };
}
// ---------------------------------------------------------------------------
// Refresh
// ---------------------------------------------------------------------------
export async function refresh(token) {
    // 1. Verify the JWT signature & expiry
    let payload;
    try {
        payload = verifyRefreshToken(token);
    }
    catch {
        const err = new Error("Invalid or expired refresh token");
        err.statusCode = 401;
        throw err;
    }
    // 2. Check the token exists in the DB (rotation check)
    const stored = await prisma.refreshToken.findUnique({ where: { token } });
    if (!stored || stored.expiresAt < new Date()) {
        const err = new Error("Refresh token not found or has expired");
        err.statusCode = 401;
        throw err;
    }
    // 3. Fetch the user
    const user = await prisma.user.findUnique({ where: { id: payload.sub } });
    if (!user || !user.isActive) {
        const err = new Error("User not found or account deactivated");
        err.statusCode = 401;
        throw err;
    }
    // 4. Issue a fresh access token (refresh token is NOT rotated here — single rotation strategy)
    const accessToken = signAccessToken({ sub: user.id, email: user.email, role: user.role });
    return { accessToken };
}
// ---------------------------------------------------------------------------
// Me
// ---------------------------------------------------------------------------
export async function getMe(userId) {
    const user = await prisma.user.findUnique({ where: { id: userId } });
    if (!user) {
        const err = new Error("User not found");
        err.statusCode = 404;
        throw err;
    }
    return await toPublicUser(user);
}
// ---------------------------------------------------------------------------
// Logout
// ---------------------------------------------------------------------------
export async function logout(token) {
    // Delete the specific refresh token. Silently ignore if already gone.
    await prisma.refreshToken.deleteMany({ where: { token } });
}
// ---------------------------------------------------------------------------
// Logout all sessions
// ---------------------------------------------------------------------------
export async function logoutAll(userId) {
    await prisma.refreshToken.deleteMany({ where: { userId } });
}
// ---------------------------------------------------------------------------
// Magic Link Actions
// ---------------------------------------------------------------------------
export async function requestMagicLink(input) {
    // 1. Check if it's register vs login
    let existingUser = await prisma.user.findUnique({ where: { email: input.email.toLowerCase() } });
    if (!existingUser) {
        const crmCustomer = await prisma.crmCustomer.findFirst({
            where: { secondaryEmail: { equals: input.email, mode: "insensitive" } },
            include: { user: true }
        });
        if (crmCustomer?.user) {
            existingUser = crmCustomer.user;
        }
    }
    if (!existingUser) {
        const error = new Error("Account does not exist. Public self-registration is disabled.");
        error.statusCode = 400;
        throw error;
    }
    if (existingUser && input.name) {
        const error = new Error("An account with this email already exists. Please sign in instead.");
        error.statusCode = 400;
        throw error;
    }
    // 2. Generate secure token
    const token = crypto.randomBytes(32).toString("hex");
    const expiresAt = new Date(Date.now() + 15 * 60 * 1000); // 15 minutes
    // 3. Persist the magic token
    await prisma.magicToken.create({
        data: {
            token,
            email: input.email,
            name: input.name || null,
            expiresAt,
        },
    });
    // 4. Compose frontend callback url
    const frontendUrl = process.env["FRONTEND_URL"] || "http://localhost:3000";
    const magicLink = `${frontendUrl}/auth/callback?token=${token}`;
    // 5. Send email
    await sendMagicLinkEmail(input.email, magicLink, input.name || existingUser?.name);
    // In development, return the link in the response body for easier manual verification
    if (process.env["NODE_ENV"] === "development") {
        return {
            message: "Magic link sent successfully (logged to console)",
            magicLink,
        };
    }
    return {
        message: "Magic link sent successfully. Please check your inbox.",
    };
}
export async function magicLogin(token) {
    // 1. Retrieve the token details
    const magicToken = await prisma.magicToken.findUnique({ where: { token } });
    if (!magicToken) {
        const err = new Error("Invalid or expired magic link token");
        err.statusCode = 401;
        throw err;
    }
    // 2. Check expiration
    if (magicToken.expiresAt < new Date()) {
        // Clean up expired token
        try {
            await prisma.magicToken.delete({ where: { id: magicToken.id } });
        }
        catch { }
        const err = new Error("This magic link has expired. Please request a new one.");
        err.statusCode = 401;
        throw err;
    }
    // Consume the token immediately (single-use constraint)
    await prisma.magicToken.delete({ where: { id: magicToken.id } });
    // 3. Find or create the user
    let user = await prisma.user.findUnique({ where: { email: magicToken.email.toLowerCase() } });
    let loggedInWithSecondaryEmail = false;
    let secondaryEmailValue = "";
    if (!user) {
        const crmCustomer = await prisma.crmCustomer.findFirst({
            where: { secondaryEmail: { equals: magicToken.email, mode: "insensitive" } },
            include: { user: true }
        });
        if (crmCustomer?.user) {
            user = crmCustomer.user;
            loggedInWithSecondaryEmail = true;
            secondaryEmailValue = magicToken.email.toLowerCase();
        }
    }
    if (!user) {
        // Must be registration flow. Name should be present, otherwise fallback
        const name = magicToken.name || magicToken.email.split("@")[0] || "User";
        user = await prisma.user.create({
            data: {
                name,
                email: magicToken.email,
                passwordHash: null, // Passwordless
                role: "CUSTOMER",
                emailVerified: true,
            },
        });
    }
    else {
        // If user exists, ensure they are active
        if (!user.isActive) {
            const err = new Error("Your account has been deactivated. Please contact support.");
            err.statusCode = 403;
            throw err;
        }
        // Mark email as verified if it wasn't
        if (!user.emailVerified) {
            user = await prisma.user.update({
                where: { id: user.id },
                data: { emailVerified: true },
            });
        }
    }
    // 4. Issue tokens
    const { accessToken, refreshToken } = buildTokens(user, loggedInWithSecondaryEmail ? secondaryEmailValue : undefined);
    // 5. Persist refresh token
    await prisma.refreshToken.create({
        data: {
            token: refreshToken,
            userId: user.id,
            expiresAt: refreshTokenExpiresAt(),
        },
    });
    return {
        user: await toPublicUser(user),
        tokens: { accessToken, refreshToken },
    };
}
// ---------------------------------------------------------------------------
// Email OTP Login Actions
// ---------------------------------------------------------------------------
const EMAIL_OTP_MARKER = "EMAIL_OTP";
function hashOtpToken(email, otp) {
    return `otp:${crypto.createHash("sha256").update(`${email.toLowerCase()}:${otp}`).digest("hex")}`;
}
async function findUserByPrimaryOrSecondaryEmail(email) {
    const normalizedEmail = email.toLowerCase();
    let user = await prisma.user.findUnique({ where: { email: normalizedEmail } });
    let loggedInWithSecondaryEmail = false;
    let secondaryEmailValue = "";
    if (!user) {
        const crmCustomer = await prisma.crmCustomer.findFirst({
            where: { secondaryEmail: { equals: normalizedEmail, mode: "insensitive" } },
            include: { user: true },
        });
        if (crmCustomer?.user) {
            user = crmCustomer.user;
            loggedInWithSecondaryEmail = true;
            secondaryEmailValue = normalizedEmail;
        }
    }
    return { user, loggedInWithSecondaryEmail, secondaryEmailValue };
}
export async function requestEmailOtp(input) {
    const normalizedEmail = input.email.trim().toLowerCase();
    const { user } = await findUserByPrimaryOrSecondaryEmail(normalizedEmail);
    if (!user) {
        const err = new Error("No account found with this email address.");
        err.statusCode = 400;
        throw err;
    }
    if (!user.isActive) {
        const err = new Error("Your account has been deactivated. Please contact support.");
        err.statusCode = 403;
        throw err;
    }
    if (!user.passwordHash && !user.emailVerified) {
        const err = new Error("Your account is not activated yet. Please use your invitation link to set up your password first.");
        err.statusCode = 403;
        throw err;
    }
    const otp = crypto.randomInt(100000, 1000000).toString();
    const hashedToken = hashOtpToken(normalizedEmail, otp);
    const expiresAt = new Date(Date.now() + 10 * 60 * 1000); // 10 minutes
    // Replace any previously issued OTP for this email
    await prisma.magicToken.deleteMany({
        where: { email: normalizedEmail, name: EMAIL_OTP_MARKER },
    });
    await prisma.magicToken.create({
        data: {
            token: hashedToken,
            email: normalizedEmail,
            name: EMAIL_OTP_MARKER,
            expiresAt,
        },
    });
    await sendLoginOtpEmail(normalizedEmail, otp, user.name);
    if (process.env["NODE_ENV"] === "development") {
        return {
            message: "Verification code sent to your email.",
            otp,
        };
    }
    return {
        message: "Verification code sent to your email. Please check your inbox.",
    };
}
export async function verifyEmailOtp(input) {
    const normalizedEmail = input.email.trim().toLowerCase();
    const hashedToken = hashOtpToken(normalizedEmail, input.otp.trim());
    const otpRecord = await prisma.magicToken.findUnique({ where: { token: hashedToken } });
    if (!otpRecord || otpRecord.name !== EMAIL_OTP_MARKER || otpRecord.email !== normalizedEmail) {
        const err = new Error("Invalid or expired verification code.");
        err.statusCode = 401;
        throw err;
    }
    if (otpRecord.expiresAt < new Date()) {
        try {
            await prisma.magicToken.delete({ where: { id: otpRecord.id } });
        }
        catch { }
        const err = new Error("This verification code has expired. Please request a new one.");
        err.statusCode = 401;
        throw err;
    }
    // Single-use consumption
    await prisma.magicToken.delete({ where: { id: otpRecord.id } });
    const { user: foundUser, loggedInWithSecondaryEmail, secondaryEmailValue } = await findUserByPrimaryOrSecondaryEmail(normalizedEmail);
    if (!foundUser) {
        const err = new Error("Invalid or expired verification code.");
        err.statusCode = 401;
        throw err;
    }
    if (!foundUser.isActive) {
        const err = new Error("Your account has been deactivated. Please contact support.");
        err.statusCode = 403;
        throw err;
    }
    const user = await prisma.user.update({
        where: { id: foundUser.id },
        data: {
            lastLoginAt: new Date(),
            ...(foundUser.emailVerified ? {} : { emailVerified: true }),
        },
    });
    const { accessToken, refreshToken } = buildTokens(user, loggedInWithSecondaryEmail ? secondaryEmailValue : undefined);
    await prisma.refreshToken.create({
        data: {
            token: refreshToken,
            userId: user.id,
            expiresAt: refreshTokenExpiresAt(),
        },
    });
    return {
        user: await toPublicUser(user),
        tokens: { accessToken, refreshToken },
    };
}
export async function forgotPassword(input) {
    const normalizedEmail = input.email.trim().toLowerCase();
    // 1. Check if user exists
    const user = await prisma.user.findUnique({ where: { email: normalizedEmail } });
    // For security, return a success message even if the user doesn't exist
    // to prevent email enumeration.
    const successResponse = {
        message: "If an account exists with this email, a password reset link has been sent.",
    };
    if (!user) {
        return successResponse;
    }
    // 2. Generate secure token
    const token = crypto.randomBytes(32).toString("hex");
    const expiresAt = new Date(Date.now() + 60 * 60 * 1000); // 1 hour
    // 3. Persist the reset token (delete any existing ones first to prevent clutter)
    await prisma.passwordResetToken.deleteMany({ where: { email: normalizedEmail } });
    await prisma.passwordResetToken.create({
        data: {
            token,
            email: normalizedEmail,
            expiresAt,
        },
    });
    // 4. Compose reset link
    const frontendUrl = process.env["FRONTEND_URL"] || "http://localhost:3000";
    const resetLink = `${frontendUrl}/reset-password?token=${token}`;
    // 5. Send email
    await sendPasswordResetEmail(input.email, resetLink, user.name);
    // In development, return the link in the response body for easier manual verification
    if (process.env["NODE_ENV"] === "development") {
        return {
            message: "If an account exists with this email, a password reset link has been sent (logged to console).",
            resetLink,
        };
    }
    return successResponse;
}
export async function resetPassword(input) {
    // 1. Retrieve the token record
    const resetToken = await prisma.passwordResetToken.findUnique({
        where: { token: input.token },
    });
    if (!resetToken) {
        const err = new Error("Invalid or expired password reset token");
        err.statusCode = 400;
        throw err;
    }
    // 2. Check expiration
    if (resetToken.expiresAt < new Date()) {
        try {
            await prisma.passwordResetToken.delete({ where: { id: resetToken.id } });
        }
        catch { }
        const err = new Error("This password reset link has expired. Please request a new one.");
        err.statusCode = 400;
        throw err;
    }
    // 3. Find user
    const user = await prisma.user.findUnique({ where: { email: resetToken.email } });
    if (!user) {
        const err = new Error("User not found");
        err.statusCode = 404;
        throw err;
    }
    // 4. Hash new password & update user password + make sure email is verified
    const passwordHash = await hashPassword(input.password);
    await prisma.$transaction([
        prisma.user.update({
            where: { id: user.id },
            data: {
                passwordHash,
                emailVerified: true, // Resetting password counts as email verification if they weren't verified
            },
        }),
        // Consume the token (single use)
        prisma.passwordResetToken.delete({ where: { id: resetToken.id } }),
        // Revoke all sessions for security
        prisma.refreshToken.deleteMany({ where: { userId: user.id } }),
    ]);
    return { message: "Password reset successful. You can now log in with your new password." };
}
export async function sendInvitation(userId, currentUserId, generateTempPassword = false) {
    const user = await prisma.user.findUnique({
        where: { id: userId },
        include: { crmCustomer: true }
    });
    if (!user) {
        const error = new Error("User not found.");
        error.statusCode = 404;
        throw error;
    }
    if (!user.crmCustomerId) {
        const error = new Error("Only CRM-synced customers can be invited.");
        error.statusCode = 400;
        throw error;
    }
    const token = crypto.randomBytes(32).toString("hex");
    const expiresAt = new Date(Date.now() + 24 * 60 * 60 * 1000); // 24 hours
    let tempPassword = undefined;
    if (generateTempPassword) {
        tempPassword = crypto.randomBytes(6).toString("hex"); // e.g. "a1b2c3"
    }
    // Create Invitation record
    const invitation = await prisma.invitation.create({
        data: {
            crmCustomerId: user.crmCustomerId,
            email: user.email,
            temporaryPassword: tempPassword,
            setupToken: token,
            expiresAt,
            sentByAdminId: currentUserId
        }
    });
    // Compose invitation setup link
    const frontendUrl = process.env["FRONTEND_URL"] || "http://localhost:3000";
    const invitationLink = `${frontendUrl}/setup-password?token=${token}`;
    // Send Email
    await sendInvitationEmail(user.email, invitationLink, tempPassword, user.name);
    // Log in AuditLog
    await prisma.auditLog.create({
        data: {
            action: "INVITATION_SENT",
            entity: "User",
            entityId: user.id,
            actorId: currentUserId,
            payload: JSON.stringify({ invitationId: invitation.id, timestamp: new Date() })
        }
    });
    return invitation;
}
export async function resendInvitation(userId, currentUserId) {
    const user = await prisma.user.findUnique({
        where: { id: userId },
        include: { crmCustomer: true }
    });
    if (!user || !user.crmCustomerId) {
        const error = new Error("CRM-linked Customer user not found.");
        error.statusCode = 404;
        throw error;
    }
    // Find latest invitation
    const lastInvite = await prisma.invitation.findFirst({
        where: { crmCustomerId: user.crmCustomerId },
        orderBy: { createdAt: "desc" }
    });
    if (!lastInvite) {
        const error = new Error("No previous invitation exists to resend. Please create a new invitation.");
        error.statusCode = 400;
        throw error;
    }
    const token = crypto.randomBytes(32).toString("hex");
    const expiresAt = new Date(Date.now() + 24 * 60 * 60 * 1000); // 24 hours
    const invitation = await prisma.invitation.create({
        data: {
            crmCustomerId: user.crmCustomerId,
            email: user.email,
            temporaryPassword: lastInvite.temporaryPassword,
            setupToken: token,
            expiresAt,
            sentByAdminId: currentUserId
        }
    });
    const frontendUrl = process.env["FRONTEND_URL"] || "http://localhost:3000";
    const invitationLink = `${frontendUrl}/setup-password?token=${token}`;
    await sendInvitationEmail(user.email, invitationLink, lastInvite.temporaryPassword || undefined, user.name);
    await prisma.auditLog.create({
        data: {
            action: "INVITATION_RESENT",
            entity: "User",
            entityId: user.id,
            actorId: currentUserId,
            payload: JSON.stringify({ invitationId: invitation.id, timestamp: new Date() })
        }
    });
    return invitation;
}
export async function setupPassword(token, passwordString) {
    const invitation = await prisma.invitation.findUnique({
        where: { setupToken: token },
        include: { crmCustomer: true }
    });
    if (!invitation) {
        const error = new Error("Invalid invitation setup token.");
        error.statusCode = 400;
        throw error;
    }
    if (invitation.usedAt) {
        const error = new Error("This invitation setup link has already been used.");
        error.statusCode = 400;
        throw error;
    }
    if (new Date(invitation.expiresAt) < new Date()) {
        const error = new Error("This invitation setup link has expired. Please request a new one.");
        error.statusCode = 400;
        throw error;
    }
    const user = await prisma.user.findFirst({
        where: { crmCustomerId: invitation.crmCustomerId }
    });
    if (!user) {
        const error = new Error("No Helpdesk user record is linked to this CRM Customer.");
        error.statusCode = 404;
        throw error;
    }
    const passwordHash = await hashPassword(passwordString);
    await prisma.$transaction([
        prisma.invitation.update({
            where: { id: invitation.id, usedAt: null },
            data: { usedAt: new Date(), temporaryPassword: null },
        }),
        prisma.user.update({
            where: { id: user.id },
            data: {
                passwordHash,
                isActive: true,
                emailVerified: true,
            },
        }),
        prisma.refreshToken.deleteMany({ where: { userId: user.id } }),
        prisma.auditLog.create({
            data: {
                action: "PASSWORD_SETUP",
                entity: "User",
                entityId: user.id,
                payload: JSON.stringify({ invitationId: invitation.id, timestamp: new Date() }),
            },
        }),
    ]);
    return { email: invitation.email };
}
export async function verifyInvitationToken(token) {
    const invitation = await prisma.invitation.findUnique({
        where: { setupToken: token },
        include: { crmCustomer: true }
    });
    if (!invitation) {
        const error = new Error("Invalid invitation setup token.");
        error.statusCode = 400;
        throw error;
    }
    if (invitation.usedAt) {
        const error = new Error("This invitation setup link has already been used.");
        error.statusCode = 400;
        throw error;
    }
    if (new Date(invitation.expiresAt) < new Date()) {
        const error = new Error("This invitation setup link has expired. Please request a new one.");
        error.statusCode = 400;
        throw error;
    }
    return { email: invitation.email, success: true };
}
