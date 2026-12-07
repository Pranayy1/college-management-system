const bcrypt = require("bcrypt");
const db = require("../config/db");

const PASSWORD_EXPIRY_DAYS = 180;
const PASSWORD_EXPIRY_MS = PASSWORD_EXPIRY_DAYS * 24 * 60 * 60 * 1000;
const MIN_PASSWORD_LENGTH = 8;

const ALLOWED_PASSWORD_CHANGE_PATHS = new Set([
  "/api/auth/change-password",
  "/api/auth/password-status",
  "/api/auth/logout"
]);

/**
 * Evaluates whether a student account must change its password based on
 * `password_changed_at` (NULL on first login/reset, or >= 180 days old).
 */
function getStudentPasswordStatus(studentRow, nowMs = Date.now()) {
  if (!studentRow || studentRow.password_changed_at == null) {
    return { mustChangePassword: true, reason: "FIRST_LOGIN" };
  }

  const changedAtMs = new Date(studentRow.password_changed_at).getTime();
  if (Number.isNaN(changedAtMs)) {
    return { mustChangePassword: true, reason: "FIRST_LOGIN" };
  }

  if (nowMs - changedAtMs >= PASSWORD_EXPIRY_MS) {
    return { mustChangePassword: true, reason: "EXPIRED" };
  }

  return { mustChangePassword: false, reason: null };
}

/**
 * Verifies a plaintext password against either a bcrypt hash or legacy plaintext.
 */
async function verifyPassword(plainPassword, storedPassword) {
  if (
    typeof plainPassword !== "string" ||
    typeof storedPassword !== "string" ||
    !storedPassword
  ) {
    return false;
  }

  if (storedPassword.startsWith("$2")) {
    return bcrypt.compare(plainPassword, storedPassword);
  }

  return plainPassword === storedPassword;
}

/**
 * Validates a student's new password against length, composition, and reuse rules.
 */
async function validateNewPassword(
  newPassword,
  { currentPassword, storedPasswordHash } = {}
) {
  if (typeof newPassword !== "string" || newPassword.length < MIN_PASSWORD_LENGTH) {
    return {
      valid: false,
      message: `Password must be at least ${MIN_PASSWORD_LENGTH} characters long`
    };
  }

  if (!/[A-Za-z]/.test(newPassword) || !/[0-9]/.test(newPassword)) {
    return {
      valid: false,
      message: "Password must include at least one letter and one number"
    };
  }

  if (typeof currentPassword === "string" && newPassword === currentPassword) {
    return {
      valid: false,
      message: "New password must be different from your current password"
    };
  }

  if (storedPasswordHash && (await verifyPassword(newPassword, storedPasswordHash))) {
    return {
      valid: false,
      message: "New password must be different from your current password"
    };
  }

  return { valid: true };
}

function normalizeRequestPath(req) {
  const raw = String(req?.originalUrl || req?.url || "").split("?")[0];
  return raw.length > 1 ? raw.replace(/\/+$/, "") : raw;
}

/**
 * Enforces the student-only forced password change gate on protected API routes.
 * Google OAuth student sessions and non-student roles bypass this check.
 */
async function checkStudentPasswordGate(decoded, req) {
  if (String(decoded?.role || "").toLowerCase() !== "student") {
    return { blocked: false };
  }

  if (decoded?.authProvider === "google") {
    return { blocked: false };
  }

  if (ALLOWED_PASSWORD_CHANGE_PATHS.has(normalizeRequestPath(req))) {
    return { blocked: false };
  }

  const email = decoded?.emailid || decoded?.email;
  if (!email) {
    return { blocked: false };
  }

  const { rows } = await db.query(
    "SELECT password_changed_at FROM students WHERE LOWER(emailid) = LOWER($1) LIMIT 1",
    [email]
  );

  if (rows.length === 0) {
    return { blocked: false };
  }

  const status = getStudentPasswordStatus(rows[0]);
  if (status.mustChangePassword) {
    return { blocked: true, reason: status.reason };
  }

  return { blocked: false };
}

module.exports = {
  PASSWORD_EXPIRY_DAYS,
  PASSWORD_EXPIRY_MS,
  MIN_PASSWORD_LENGTH,
  ALLOWED_PASSWORD_CHANGE_PATHS,
  getStudentPasswordStatus,
  verifyPassword,
  validateNewPassword,
  checkStudentPasswordGate
};
