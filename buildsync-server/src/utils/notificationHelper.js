
import { createNotification } from "../services/notificationService.js";

/*
|--------------------------------------------------------------------------
| Create notification safely
|--------------------------------------------------------------------------
|
| Notifications should NEVER cause the main CRUD operation to fail.
|
| Example:
|
| await notify({
|   companyId,
|   recipientId,
|   projectId,
|   notificationType: "project_update",
|   title: "Project created",
|   message: `"ABC Project" was created.`,
|   metadata: {
|     action: "created",
|     projectId,
|   },
| });
|
|--------------------------------------------------------------------------
*/

export async function notify({
  companyId,
  recipientId,
  projectId = null,
  activityId = null,
  notificationType,
  title,
  message,
  metadata = {},
}) {
  if (!companyId) {
    console.error(
      "Notification skipped: companyId is missing."
    );

    return null;
  }

  if (!recipientId) {
    console.error(
      "Notification skipped: recipientId is missing."
    );

    return null;
  }

  if (!notificationType) {
    console.error(
      "Notification skipped: notificationType is missing."
    );

    return null;
  }

  if (!title) {
    console.error(
      "Notification skipped: title is missing."
    );

    return null;
  }

  if (!message) {
    console.error(
      "Notification skipped: message is missing."
    );

    return null;
  }

  try {
    return await createNotification({
      companyId,
      recipientId,
      projectId,
      activityId,
      notificationType,
      title,
      message,
      metadata,
    });
  } catch (error) {
    /*
    |--------------------------------------------------------------------------
    | Notification failure must not break CRUD operations
    |--------------------------------------------------------------------------
    */

    console.error(
      "Notification creation failed:",
      error
    );

    return null;
  }
}
