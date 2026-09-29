import crypto from "crypto";
import bcrypt from "bcryptjs";
import pool from "../config/database.js";
import { sendPasswordResetEmail } from "../services/emailService.js";

const RESET_MINUTES = 30;
const tokenHash = (value) => crypto.createHash("sha256").update(String(value)).digest("hex");

export async function forgotPassword(req, res) {
  const email = String(req.body?.email || "").trim().toLowerCase();
  if (!email) return res.status(400).json({ success: false, message: "Email is required." });

  try {
    const { rows } = await pool.query(
      "SELECT id, first_name, email FROM users WHERE LOWER(email)=LOWER($1) AND is_active=TRUE LIMIT 1",
      [email]
    );

    if (rows[0]) {
      const user = rows[0];
      const token = crypto.randomBytes(32).toString("hex");
      const expiresAt = new Date(Date.now() + RESET_MINUTES * 60 * 1000);
      await pool.query("UPDATE password_reset_tokens SET used_at=NOW() WHERE user_id=$1 AND used_at IS NULL", [user.id]);
      await pool.query(
        "INSERT INTO password_reset_tokens (user_id, token_hash, expires_at) VALUES ($1,$2,$3)",
        [user.id, tokenHash(token), expiresAt]
      );
      const frontend = String(process.env.FRONTEND_URL || process.env.CLIENT_URL || "http://localhost:5173").replace(/\/$/, "");
      await sendPasswordResetEmail({
        recipientEmail: user.email,
        recipientName: user.first_name,
        resetUrl: `${frontend}/reset-password?token=${encodeURIComponent(token)}`,
        expiresInMinutes: RESET_MINUTES,
      });
    }

    return res.json({ success: true, message: "If an account exists for that email, a password reset link has been sent." });
  } catch (error) {
    console.error("Forgot password error:", error);
    return res.status(500).json({ success: false, message: "Unable to process the password reset request right now." });
  }
}

export async function resetPassword(req, res) {
  const token = String(req.body?.token || "").trim();
  const password = String(req.body?.password || "");
  if (!token || password.length < 8) return res.status(400).json({ success: false, message: "A valid reset link and password of at least 8 characters are required." });

  const client = await pool.connect();
  try {
    await client.query("BEGIN");
    const { rows } = await client.query(
      "SELECT id,user_id FROM password_reset_tokens WHERE token_hash=$1 AND used_at IS NULL AND expires_at>NOW() LIMIT 1 FOR UPDATE",
      [tokenHash(token)]
    );
    if (!rows[0]) {
      await client.query("ROLLBACK");
      return res.status(400).json({ success: false, message: "This password reset link is invalid or has expired." });
    }
    const passwordHash = await bcrypt.hash(password, 12);
    await client.query("UPDATE users SET password_hash=$1 WHERE id=$2", [passwordHash, rows[0].user_id]);
    await client.query("UPDATE password_reset_tokens SET used_at=NOW() WHERE user_id=$1 AND used_at IS NULL", [rows[0].user_id]);
    await client.query("COMMIT");
    return res.json({ success: true, message: "Your password has been reset successfully." });
  } catch (error) {
    await client.query("ROLLBACK").catch(() => {});
    console.error("Reset password error:", error);
    return res.status(500).json({ success: false, message: "Unable to reset the password right now." });
  } finally {
    client.release();
  }
}