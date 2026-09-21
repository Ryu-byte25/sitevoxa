import "dotenv/config";
import jwt from "jsonwebtoken";


/* =========================================================
   CONFIGURATION
========================================================= */

const JWT_SECRET =
  process.env.JWT_SECRET;

const JWT_EXPIRES_IN =
  process.env.JWT_EXPIRES_IN || "7d";


if (!JWT_SECRET) {
  throw new Error(
    "JWT_SECRET is not configured in the environment."
  );
}


/* =========================================================
   GENERATE ACCESS TOKEN
========================================================= */

export function generateAccessToken({
  userId,
  companyId,
  roleId = null,
  role = null,
} = {}) {
  if (!userId) {
    throw new Error(
      "Cannot generate access token without userId."
    );
  }

  if (!companyId) {
    throw new Error(
      "Cannot generate access token without companyId."
    );
  }

  const normalizedRole =
    role
      ? String(role)
          .trim()
          .toLowerCase()
      : null;

  return jwt.sign(
    {
      userId,
      companyId,
      roleId,
      role: normalizedRole,
    },

    JWT_SECRET,

    {
      expiresIn: JWT_EXPIRES_IN,
    }
  );
}


/* =========================================================
   VERIFY ACCESS TOKEN
========================================================= */

export function verifyAccessToken(token) {
  if (!token) {
    throw new Error(
      "Authentication token is required."
    );
  }

  return jwt.verify(
    token,
    JWT_SECRET
  );
}