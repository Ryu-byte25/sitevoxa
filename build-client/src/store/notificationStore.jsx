import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from "react";

import {
  createNotification as createNotificationApi,
  deleteNotification as deleteNotificationApi,
  getNotifications,
  getUnreadNotificationCount,
  markAllNotificationsAsRead as markAllNotificationsAsReadApi,
  markNotificationAsRead as markNotificationAsReadApi,
} from "@/services/notificationService";

const NotificationContext =
  createContext(null);

/*
|--------------------------------------------------------------------------
| Notification Provider
|--------------------------------------------------------------------------
*/

export function NotificationProvider({
  children,
}) {
  const [notifications, setNotifications] =
    useState([]);

  const [unreadCount, setUnreadCount] =
    useState(0);

  const [loading, setLoading] =
    useState(true);

  const [refreshing, setRefreshing] =
    useState(false);

  const [error, setError] =
    useState("");

  /*
  |--------------------------------------------------------------------------
  | Load notifications
  |--------------------------------------------------------------------------
  */

  const loadNotifications =
    useCallback(
      async ({
        unreadOnly = false,
        showLoader = true,
      } = {}) => {
        try {
          if (showLoader) {
            setLoading(true);
          } else {
            setRefreshing(true);
          }

          setError("");

          const data =
            await getNotifications({
              limit: 50,
              offset: 0,
              unreadOnly,
            });

          setNotifications(
            Array.isArray(data)
              ? data
              : []
          );
        } catch (err) {
          console.error(
            "Failed to load notifications:",
            err
          );

          setError(
            err?.response?.data?.message ||
              err?.message ||
              "Unable to load notifications."
          );
        } finally {
          setLoading(false);
          setRefreshing(false);
        }
      },
      []
    );

  /*
  |--------------------------------------------------------------------------
  | Load unread count
  |--------------------------------------------------------------------------
  */

  const loadUnreadCount =
    useCallback(async () => {
      try {
        const count =
          await getUnreadNotificationCount();

        setUnreadCount(
          Number.isFinite(count)
            ? Math.max(0, count)
            : 0
        );
      } catch (err) {
        console.error(
          "Failed to load unread notification count:",
          err
        );
      }
    }, []);

  /*
  |--------------------------------------------------------------------------
  | Initial load
  |--------------------------------------------------------------------------
  */

  useEffect(() => {
    loadNotifications();
    loadUnreadCount();
  }, [
    loadNotifications,
    loadUnreadCount,
  ]);

  /*
  |--------------------------------------------------------------------------
  | Refresh notifications
  |--------------------------------------------------------------------------
  */

  const refreshNotifications =
    useCallback(async () => {
      await Promise.all([
        loadNotifications({
          showLoader: false,
        }),
        loadUnreadCount(),
      ]);
    }, [
      loadNotifications,
      loadUnreadCount,
    ]);

  /*
  |--------------------------------------------------------------------------
  | Mark one notification as read
  |--------------------------------------------------------------------------
  */

  const markAsRead = useCallback(
    async (notificationId) => {
      if (!notificationId) {
        return null;
      }

      try {
        const updatedNotification =
          await markNotificationAsReadApi(
            notificationId
          );

        /*
        |--------------------------------------------------------------------------
        | Update local notification immediately
        |--------------------------------------------------------------------------
        */

        setNotifications(
          (currentNotifications) =>
            currentNotifications.map(
              (notification) => {
                if (
                  String(notification.id) !==
                  String(notificationId)
                ) {
                  return notification;
                }

                return {
                  ...notification,
                  ...(updatedNotification ||
                    {}),
                  is_read: true,
                  read_at:
                    updatedNotification?.read_at ||
                    notification.read_at ||
                    new Date().toISOString(),
                };
              }
            )
        );

        /*
        |--------------------------------------------------------------------------
        | Keep unread count synchronized
        |--------------------------------------------------------------------------
        */

        setUnreadCount(
          (currentCount) =>
            Math.max(
              0,
              currentCount - 1
            )
        );

        return updatedNotification;
      } catch (err) {
        console.error(
          "Failed to mark notification as read:",
          err
        );

        throw err;
      }
    },
    []
  );

  /*
  |--------------------------------------------------------------------------
  | Mark all notifications as read
  |--------------------------------------------------------------------------
  */

  const markAllAsRead =
    useCallback(async () => {
      try {
        await markAllNotificationsAsReadApi();

        setNotifications(
          (currentNotifications) =>
            currentNotifications.map(
              (notification) => ({
                ...notification,
                is_read: true,
                read_at:
                  notification.read_at ||
                  new Date().toISOString(),
              })
            )
        );

        setUnreadCount(0);
      } catch (err) {
        console.error(
          "Failed to mark all notifications as read:",
          err
        );

        throw err;
      }
    }, []);

  /*
  |--------------------------------------------------------------------------
  | Delete notification
  |--------------------------------------------------------------------------
  */

  const removeNotification =
    useCallback(async (notificationId) => {
      if (!notificationId) {
        return;
      }

      try {
        await deleteNotificationApi(
          notificationId
        );

        setNotifications(
          (currentNotifications) =>
            currentNotifications.filter(
              (notification) =>
                String(notification.id) !==
                String(notificationId)
            )
        );

        /*
        |--------------------------------------------------------------------------
        | If the deleted notification was unread,
        | decrease the unread count.
        |--------------------------------------------------------------------------
        */

        setUnreadCount(
          (currentCount) => {
            const notification =
              notifications.find(
                (item) =>
                  String(item.id) ===
                  String(notificationId)
              );

            if (
              notification &&
              !notification.is_read
            ) {
              return Math.max(
                0,
                currentCount - 1
              );
            }

            return currentCount;
          }
        );
      } catch (err) {
        console.error(
          "Failed to delete notification:",
          err
        );

        throw err;
      }
    }, [notifications]);

  /*
  |--------------------------------------------------------------------------
  | Create notification
  |--------------------------------------------------------------------------
  */

  const addNotification =
    useCallback(
      async (notificationData) => {
        try {
          const notification =
            await createNotificationApi(
              notificationData
            );

          if (notification) {
            setNotifications(
              (currentNotifications) => [
                notification,
                ...currentNotifications,
              ]
            );

            if (
              !notification.is_read
            ) {
              setUnreadCount(
                (currentCount) =>
                  currentCount + 1
              );
            }
          }

          return notification;
        } catch (err) {
          console.error(
            "Failed to create notification:",
            err
          );

          throw err;
        }
      },
      []
    );

  /*
  |--------------------------------------------------------------------------
  | Clear error
  |--------------------------------------------------------------------------
  */

  const clearError =
    useCallback(() => {
      setError("");
    }, []);

  /*
  |--------------------------------------------------------------------------
  | Derived values
  |--------------------------------------------------------------------------
  */

  const hasNotifications =
    notifications.length > 0;

  const hasUnreadNotifications =
    unreadCount > 0;

  /*
  |--------------------------------------------------------------------------
  | Context value
  |--------------------------------------------------------------------------
  */

  const value = useMemo(
    () => ({
      notifications,
      unreadCount,

      loading,
      refreshing,
      error,

      hasNotifications,
      hasUnreadNotifications,

      loadNotifications,
      loadUnreadCount,
      refreshNotifications,

      markAsRead,
      markAllAsRead,

      removeNotification,

      addNotification,

      clearError,
    }),
    [
      notifications,
      unreadCount,
      loading,
      refreshing,
      error,

      hasNotifications,
      hasUnreadNotifications,

      loadNotifications,
      loadUnreadCount,
      refreshNotifications,

      markAsRead,
      markAllAsRead,

      removeNotification,

      addNotification,

      clearError,
    ]
  );

  return (
    <NotificationContext.Provider
      value={value}
    >
      {children}
    </NotificationContext.Provider>
  );
}

/*
|--------------------------------------------------------------------------
| useNotifications
|--------------------------------------------------------------------------
*/

export function useNotifications() {
  const context =
    useContext(NotificationContext);

  if (!context) {
    throw new Error(
      "useNotifications must be used inside a NotificationProvider."
    );
  }

  return context;
}