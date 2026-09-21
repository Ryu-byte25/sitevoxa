import {
  BellOff,
  CheckCheck,
  Loader2,
  RefreshCw,
  Settings,
} from "lucide-react";

import { useNavigate } from "react-router-dom";

import NotificationItem from "./NotificationItem";

import { useNotifications } from "@/store/notificationStore";

export default function NotificationDropdown({
  onClose,
}) {
  const navigate = useNavigate();

  const {
    notifications,
    unreadCount,
    loading,
    refreshing,
    error,
    markAsRead,
    markAllAsRead,
    removeNotification,
    refreshNotifications,
  } = useNotifications();

  /*
  |--------------------------------------------------------------------------
  | View all notifications
  |--------------------------------------------------------------------------
  */

  function handleViewAll() {
    onClose?.();
    navigate("/notifications");
  }

  /*
  |--------------------------------------------------------------------------
  | Notification click
  |--------------------------------------------------------------------------
  */

  async function handleNotificationClick(
    notification
  ) {
    if (!notification) {
      return;
    }

    try {
      if (!notification.is_read) {
        await markAsRead(
          notification.id
        );
      }
    } catch (error) {
      console.error(
        "Failed to mark notification as read:",
        error
      );
    }

    /*
    |--------------------------------------------------------------------------
    | If the notification belongs to a project,
    | take the user to that project.
    |--------------------------------------------------------------------------
    */

    if (notification.project_id) {
      onClose?.();

      navigate(
        `/projects/${notification.project_id}`
      );

      return;
    }

    /*
    |--------------------------------------------------------------------------
    | Otherwise close the dropdown.
    |--------------------------------------------------------------------------
    */

    onClose?.();
  }

  /*
  |--------------------------------------------------------------------------
  | Mark all as read
  |--------------------------------------------------------------------------
  */

  async function handleMarkAllAsRead() {
    if (unreadCount === 0) {
      return;
    }

    try {
      await markAllAsRead();
    } catch (error) {
      console.error(
        "Failed to mark all notifications as read:",
        error
      );
    }
  }

  /*
  |--------------------------------------------------------------------------
  | Delete notification
  |--------------------------------------------------------------------------
  */

  async function handleDelete(
    notificationId
  ) {
    try {
      await removeNotification(
        notificationId
      );
    } catch (error) {
      console.error(
        "Failed to delete notification:",
        error
      );
    }
  }

  /*
  |--------------------------------------------------------------------------
  | Refresh
  |--------------------------------------------------------------------------
  */

  async function handleRefresh() {
    try {
      await refreshNotifications();
    } catch (error) {
      console.error(
        "Failed to refresh notifications:",
        error
      );
    }
  }

  return (
    <div className="absolute right-0 top-full z-50 mt-3 w-[390px] max-w-[calc(100vw-2rem)] overflow-hidden rounded-3xl border border-slate-200 bg-white shadow-2xl shadow-slate-900/10">
      {/* ---------------------------------------------------------------- */}
      {/* Header */}
      {/* ---------------------------------------------------------------- */}

      <div className="border-b border-slate-100 bg-white px-5 py-4">
        <div className="flex items-start justify-between gap-4">
          <div>
            <div className="flex items-center gap-2">
              <h2 className="text-base font-bold text-slate-900">
                Notifications
              </h2>

              {unreadCount > 0 && (
                <span className="inline-flex min-w-5 items-center justify-center rounded-full bg-green-600 px-1.5 py-0.5 text-[10px] font-bold text-white">
                  {unreadCount > 99
                    ? "99+"
                    : unreadCount}
                </span>
              )}
            </div>

            <p className="mt-1 text-xs text-slate-500">
              Stay updated on your SiteVoxa workspace.
            </p>
          </div>

          <button
            type="button"
            onClick={handleRefresh}
            disabled={refreshing}
            aria-label="Refresh notifications"
            className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl text-slate-400 transition hover:bg-slate-100 hover:text-slate-700 disabled:cursor-not-allowed disabled:opacity-50"
          >
            {refreshing ? (
              <Loader2
                size={16}
                className="animate-spin"
              />
            ) : (
              <RefreshCw size={16} />
            )}
          </button>
        </div>

        {/* Header actions */}

        <div className="mt-4 flex items-center justify-between">
          <button
            type="button"
            onClick={handleMarkAllAsRead}
            disabled={
              unreadCount === 0
            }
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-green-600 transition hover:text-green-700 disabled:cursor-not-allowed disabled:text-slate-300"
          >
            <CheckCheck size={14} />

            Mark all as read
          </button>

          <button
            type="button"
            onClick={() => {
              onClose?.();
              navigate("/settings");
            }}
            className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-400 transition hover:text-slate-700"
          >
            <Settings size={14} />

            Settings
          </button>
        </div>
      </div>

      {/* ---------------------------------------------------------------- */}
      {/* Loading */}
      {/* ---------------------------------------------------------------- */}

      {loading && (
        <div className="flex min-h-[220px] items-center justify-center px-6">
          <div className="text-center">
            <div className="mx-auto flex h-10 w-10 items-center justify-center rounded-2xl bg-green-50">
              <Loader2
                size={20}
                className="animate-spin text-green-600"
              />
            </div>

            <p className="mt-3 text-sm font-semibold text-slate-700">
              Loading notifications...
            </p>

            <p className="mt-1 text-xs text-slate-400">
              Checking for your latest updates.
            </p>
          </div>
        </div>
      )}

      {/* ---------------------------------------------------------------- */}
      {/* Error */}
      {/* ---------------------------------------------------------------- */}

      {!loading && error && (
        <div className="px-5 py-10 text-center">
          <div className="mx-auto flex h-10 w-10 items-center justify-center rounded-2xl bg-red-50">
            <BellOff
              size={19}
              className="text-red-500"
            />
          </div>

          <p className="mt-3 text-sm font-semibold text-slate-800">
            Unable to load notifications
          </p>

          <p className="mt-1 text-xs leading-5 text-slate-500">
            {error}
          </p>

          <button
            type="button"
            onClick={handleRefresh}
            className="mt-4 rounded-xl bg-green-600 px-4 py-2 text-xs font-semibold text-white transition hover:bg-green-700"
          >
            Try Again
          </button>
        </div>
      )}

      {/* ---------------------------------------------------------------- */}
      {/* Empty */}
      {/* ---------------------------------------------------------------- */}

      {!loading &&
        !error &&
        notifications.length === 0 && (
          <div className="px-6 py-12 text-center">
            <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-slate-50">
              <BellOff
                size={21}
                className="text-slate-400"
              />
            </div>

            <h3 className="mt-4 text-sm font-bold text-slate-800">
              You're all caught up
            </h3>

            <p className="mx-auto mt-1 max-w-[260px] text-xs leading-5 text-slate-400">
              New project updates, tasks, documents and other important activity will appear here.
            </p>
          </div>
        )}

      {/* ---------------------------------------------------------------- */}
      {/* Notification list */}
      {/* ---------------------------------------------------------------- */}

      {!loading &&
        !error &&
        notifications.length > 0 && (
          <div className="max-h-[430px] overflow-y-auto">
            {notifications
              .slice(0, 8)
              .map((notification) => (
                <NotificationItem
                  key={notification.id}
                  notification={
                    notification
                  }
                  compact
                  onRead={markAsRead}
                  onDelete={
                    handleDelete
                  }
                  onClick={
                    handleNotificationClick
                  }
                />
              ))}
          </div>
        )}

      {/* ---------------------------------------------------------------- */}
      {/* Footer */}
      {/* ---------------------------------------------------------------- */}

      {!loading &&
        !error &&
        notifications.length > 0 && (
          <div className="border-t border-slate-100 bg-slate-50/70 p-3">
            <button
              type="button"
              onClick={handleViewAll}
              className="w-full rounded-xl bg-white px-4 py-2.5 text-center text-xs font-bold text-slate-700 shadow-sm ring-1 ring-slate-200 transition hover:bg-green-50 hover:text-green-700 hover:ring-green-200"
            >
              View all notifications
            </button>
          </div>
        )}
    </div>
  );
}