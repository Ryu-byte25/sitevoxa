import {
  changePassword,
  getSettings,
  updateCompany,
  updateNotifications,
  updatePreferences,
  updateProfile,
} from "../services/settingsService.js";

function handleError(res, error, fallback) {
  console.error("Settings API error:", error);
  return res.status(error?.statusCode || 500).json({
    success: false,
    message: error?.message || fallback,
  });
}

export async function getSettingsController(req, res) {
  try {
    const data = await getSettings({ userId: req.user.id, companyId: req.user.companyId });
    return res.status(200).json({ success: true, data });
  } catch (error) {
    return handleError(res, error, "Unable to load account settings.");
  }
}

export async function updateProfileController(req, res) {
  try {
    const data = await updateProfile({
      userId: req.user.id,
      companyId: req.user.companyId,
      ...req.body,
    });
    return res.status(200).json({ success: true, message: "Profile updated successfully.", data });
  } catch (error) {
    return handleError(res, error, "Unable to update profile.");
  }
}

export async function updateCompanyController(req, res) {
  try {
    const data = await updateCompany({
      userId: req.user.id,
      companyId: req.user.companyId,
      ...req.body,
    });
    return res.status(200).json({ success: true, message: "Company settings updated successfully.", data });
  } catch (error) {
    return handleError(res, error, "Unable to update company settings.");
  }
}

export async function updateNotificationsController(req, res) {
  try {
    const notifications = await updateNotifications({ userId: req.user.id, notifications: req.body?.notifications });
    return res.status(200).json({ success: true, message: "Notification preferences updated successfully.", data: { notifications } });
  } catch (error) {
    return handleError(res, error, "Unable to update notification preferences.");
  }
}

export async function updatePreferencesController(req, res) {
  try {
    const preferences = await updatePreferences({ userId: req.user.id, ...req.body });
    return res.status(200).json({ success: true, message: "Preferences updated successfully.", data: { preferences } });
  } catch (error) {
    return handleError(res, error, "Unable to update preferences.");
  }
}

export async function changePasswordController(req, res) {
  try {
    await changePassword({ userId: req.user.id, ...req.body });
    return res.status(200).json({ success: true, message: "Password updated successfully." });
  } catch (error) {
    return handleError(res, error, "Unable to update password.");
  }
}
