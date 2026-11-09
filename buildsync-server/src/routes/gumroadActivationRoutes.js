import express from "express";
import { consumeGumroadActivation, getGumroadActivation } from "../services/gumroadActivationService.js";
import { generateAccessToken } from "../utils/jwt.js";

const router = express.Router();

function errorStatus(message) {
  if (/TOKEN_(NOT_FOUND|USED|EXPIRED)|INVALID_ACTIVATION_TOKEN/.test(message)) return 400;
  if (message === "ACTIVATION_EMAIL_ALREADY_REGISTERED") return 409;
  return 422;
}

router.get("/", async (req, res) => {
  try {
    const activation = await getGumroadActivation(String(req.query.token || ""));
    return res.json({ success: true, data: {
      email: activation.email, companyName: activation.company_name,
      companyEmail: activation.company_email, expiresAt: activation.expires_at,
    }});
  } catch (error) {
    return res.status(errorStatus(error.message)).json({
      success: false, code: error.message,
      message: "This SiteVoxa activation link is invalid or has expired.",
    });
  }
});

router.post("/", async (req, res) => {
  try {
    const { token, firstName, lastName, phone, password, companyName, companyEmail, companyPhone } = req.body || {};
    if (!token || !firstName || !lastName || !password || String(password).length < 8) {
      return res.status(400).json({ success: false,
        message: "First name, last name, activation token and a password of at least 8 characters are required." });
    }

    const result = await consumeGumroadActivation({
      token, firstName, lastName, phone, password, companyName, companyEmail, companyPhone,
    });
    const role = String(result.role?.name || "").trim().toLowerCase();
    const accessToken = generateAccessToken({
      userId: result.user.id, companyId: result.company.id, roleId: result.role.id, role,
    });

    return res.status(201).json({
      success: true, message: "Your SiteVoxa account is ready.",
      data: { ...result, token: accessToken },
    });
  } catch (error) {
    console.error("Gumroad activation error:", error);
    return res.status(errorStatus(error.message)).json({
      success: false, code: error.message,
      message: error.message === "ACTIVATION_EMAIL_ALREADY_REGISTERED"
        ? "This purchase email already has a SiteVoxa account. Sign in with that account instead."
        : "Unable to activate this SiteVoxa workspace.",
    });
  }
});

export default router;
