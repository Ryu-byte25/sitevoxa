import {
  createNotification,
  getNotifications,
  getUnreadNotificationCount,
  getNotificationById,
  markNotificationAsRead,
  markAllNotificationsAsRead,
  deleteNotification,
} from "../services/notificationService.js";

export async function createNotificationController(req, res) {
  try {
    const {
      recipientId,
      projectId,
      activityId,
      notificationType,
      title,
      message,
      metadata,
    } = req.body;

    if (
      !recipientId ||
      !notificationType ||
      !title ||
      !message
    ) {
      return res.status(400).json({
        success: false,
        message:
          "recipientId, notificationType, title and message are required.",
      });
    }

    const notification = await createNotification({
      companyId: req.user.companyId,
      recipientId,
      projectId,
      activityId,
      notificationType,
      title,
      message,
      metadata,
    });

    return res.status(201).json({
      success: true,
      message: "Notification created successfully.",
      data: notification,
    });
  } catch (error) {
    console.error(
      "Create notification error:",
      error
    );

    return res.status(500).json({
      success: false,
      message:
        "Unable to create notification.",
    });
  }
}

export async function getNotificationsController(
  req,
  res
) {
  try {
    const limit = Math.min(
      Math.max(
        Number(req.query.limit) || 20,
        1
      ),
      100
    );

    const offset = Math.max(
      Number(req.query.offset) || 0,
      0
    );

    const unreadOnly =
      req.query.unreadOnly === "true";

    const notifications =
      await getNotifications(
        req.user.companyId,
        req.user.id,
        {
          limit,
          offset,
          unreadOnly,
        }
      );

    return res.status(200).json({
      success: true,
      data: notifications,
    });
  } catch (error) {
    console.error(
      "Get notifications error:",
      error
    );

    return res.status(500).json({
      success: false,
      message:
        "Unable to retrieve notifications.",
    });
  }
}

export async function getUnreadNotificationCountController(
  req,
  res
) {
  try {
    const unreadCount =
      await getUnreadNotificationCount(
        req.user.companyId,
        req.user.id
      );

    return res.status(200).json({
      success: true,
      data: {
        unread_count: unreadCount,
      },
    });
  } catch (error) {
    console.error(
      "Get unread notification count error:",
      error
    );

    return res.status(500).json({
      success: false,
      message:
        "Unable to retrieve unread notification count.",
    });
  }
}

export async function getNotificationByIdController(
  req,
  res
) {
  try {
    const { notificationId } = req.params;

    const notification =
      await getNotificationById(
        notificationId,
        req.user.companyId,
        req.user.id
      );

    return res.status(200).json({
      success: true,
      data: notification,
    });
  } catch (error) {
    console.error(
      "Get notification error:",
      error
    );

    return res.status(error.statusCode || 500).json({
      success: false,
      message:
        error.message ||
        "Unable to retrieve notification.",
    });
  }
}

export async function markNotificationAsReadController(
  req,
  res
) {
  try {
    const { notificationId } = req.params;

    const notification =
      await markNotificationAsRead(
        notificationId,
        req.user.companyId,
        req.user.id
      );

    return res.status(200).json({
      success: true,
      message:
        "Notification marked as read.",
      data: notification,
    });
  } catch (error) {
    console.error(
      "Mark notification as read error:",
      error
    );

    return res.status(error.statusCode || 500).json({
      success: false,
      message:
        error.message ||
        "Unable to mark notification as read.",
    });
  }
}

export async function markAllNotificationsAsReadController(
  req,
  res
) {
  try {
    const result =
      await markAllNotificationsAsRead(
        req.user.companyId,
        req.user.id
      );

    return res.status(200).json({
      success: true,
      message:
        "All notifications marked as read.",
      data: result,
    });
  } catch (error) {
    console.error(
      "Mark all notifications as read error:",
      error
    );

    return res.status(500).json({
      success: false,
      message:
        "Unable to mark all notifications as read.",
    });
  }
}

export async function deleteNotificationController(
  req,
  res
) {
  try {
    const { notificationId } = req.params;

    const notification =
      await deleteNotification(
        notificationId,
        req.user.companyId,
        req.user.id
      );

    return res.status(200).json({
      success: true,
      message:
        "Notification deleted successfully.",
      data: notification,
    });
  } catch (error) {
    console.error(
      "Delete notification error:",
      error
    );

    return res.status(error.statusCode || 500).json({
      success: false,
      message:
        error.message ||
        "Unable to delete notification.",
    });
  }
}