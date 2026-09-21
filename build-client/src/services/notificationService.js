import api from "@/services/api";

/*
|--------------------------------------------------------------------------
| Notification Service
|--------------------------------------------------------------------------
|
| Backend routes:
|
| GET    /notifications
| POST   /notifications
| GET    /notifications/unread-count
| PATCH  /notifications/read-all
| GET    /notifications/:notificationId
| PATCH  /notifications/:notificationId/read
| DELETE /notifications/:notificationId
|
|--------------------------------------------------------------------------
*/

function getResponseData(response) {
  return response?.data?.data ?? response?.data;
}

/*
|--------------------------------------------------------------------------
| Get Notifications
|--------------------------------------------------------------------------
*/

export async function getNotifications({
  limit = 20,
  offset = 0,
  unreadOnly = false,
} = {}) {
  const response = await api.get("/notifications", {
    params: {
      limit,
      offset,
      unreadOnly,
    },
  });

  const data = getResponseData(response);

  return Array.isArray(data) ? data : [];
}

/*
|--------------------------------------------------------------------------
| Get Unread Notification Count
|--------------------------------------------------------------------------
*/

export async function getUnreadNotificationCount() {
  const response = await api.get(
    "/notifications/unread-count"
  );

  const data = getResponseData(response);

  return Number(data?.unread_count ?? 0);
}

/*
|--------------------------------------------------------------------------
| Get Single Notification
|--------------------------------------------------------------------------
*/

export async function getNotification(
  notificationId
) {
  if (!notificationId) {
    throw new Error(
      "Notification ID is required."
    );
  }

  const response = await api.get(
    `/notifications/${notificationId}`
  );

  return getResponseData(response);
}

/*
|--------------------------------------------------------------------------
| Create Notification
|--------------------------------------------------------------------------
*/

export async function createNotification(
  notificationData
) {
  if (!notificationData) {
    throw new Error(
      "Notification data is required."
    );
  }

  const response = await api.post(
    "/notifications",
    notificationData
  );

  return getResponseData(response);
}

/*
|--------------------------------------------------------------------------
| Mark Notification As Read
|--------------------------------------------------------------------------
*/

export async function markNotificationAsRead(
  notificationId
) {
  if (!notificationId) {
    throw new Error(
      "Notification ID is required."
    );
  }

  const response = await api.patch(
    `/notifications/${notificationId}/read`
  );

  return getResponseData(response);
}

/*
|--------------------------------------------------------------------------
| Mark All Notifications As Read
|--------------------------------------------------------------------------
*/

export async function markAllNotificationsAsRead() {
  const response = await api.patch(
    "/notifications/read-all"
  );

  return getResponseData(response);
}

/*
|--------------------------------------------------------------------------
| Delete Notification
|--------------------------------------------------------------------------
*/

export async function deleteNotification(
  notificationId
) {
  if (!notificationId) {
    throw new Error(
      "Notification ID is required."
    );
  }

  const response = await api.delete(
    `/notifications/${notificationId}`
  );

  return getResponseData(response);
}