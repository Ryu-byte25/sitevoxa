import {
  Bell,
  Check,
  CheckCheck,
  Clock3,
  FileText,
  FolderKanban,
  Info,
  UserPlus,
  Users,
  Wallet,
  X,
} from "lucide-react";

import { useNavigate } from "react-router-dom";

import { useNotifications } from "@/store/notificationStore";

function formatTime(value) {
  if (!value) {
    return "";
  }

  const date = new Date(value);

  if (Number.isNaN(date.getTime())) {
    return "";
  }

  return date.toLocaleDateString("en-NG", {
    day: "2-digit",
    month: "short",
  });
}

function getNotificationIcon(type) {
  switch (type) {
    case "task_assigned":
    case "task_updated":
    case "task_completed":
    case "task_overdue":
      return Check;

    case "document_uploaded":
      return FileText;

    case "expense_created":
    case "expense_updated":
    case "budget_warning":
      return Wallet;

    case "member_added":
      return UserPlus;

    case "member_removed":
      return Users;

    case "project_update":
      return FolderKanban;

    case "calendar_event":
      return Clock3;

    default:
      return Info;
  }
}

function getIconStyle(type) {
  switch (type) {
    case "task_completed":
      return "bg-emerald-50 text-emerald-600";

    case "task_overdue":
      return "bg-red-50 text-red-600";

    case "document_uploaded":
      return "bg-purple-50 text-purple-600";

    case "expense_created":
    case "expense_updated":
      return "bg-amber-50 text-amber-600";

    case "member_added":
      return "bg-green-50 text-green-600";

    case "member_removed":
      return "bg-red-50 text-red-600";

    case "project_update":
      return "bg-indigo-50 text-indigo-600";

    default:
      return "bg-blue-50 text-blue-600";
  }
}

function NotificationItem({
  notification,
  onRead,
  onDelete,
  onClose,
}) {
  const Icon = getNotificationIcon(
    notification.notification_type
  );

  const iconStyle = getIconStyle(
    notification.notification_type
  );

  const unread = !notification.is_read;

  function handleClick() {
    if (unread) {
      onRead(notification.id);
    }

    onClose();
  }

  return (
    <div
      className={`relative border-b border-slate-100 px-4 py-4 transition ${
        unread
          ? "bg-green-50/40"
          : "bg-white"
      }`}
    >
      <div className="flex gap-3">
        <button
          type="button"
          onClick={handleClick}
          className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl ${iconStyle}`}
        >
          <Icon size={17} />
        </button>

        <div className="min-w-0 flex-1">
          <button
            type="button"
            onClick={handleClick}
            className="block w-full text-left"
          >
            <div className="flex items-start justify-between gap-3">
              <p
                className={`line-clamp-1 text-sm ${
                  unread
                    ? "font-bold text-slate-900"
                    : "font-semibold text-slate-700"
                }`}
              >
                {notification.title}
              </p>

              <span className="shrink-0 text-[10px] text-slate-400">
                {formatTime(
                  notification.created_at
                )}
              </span>
            </div>

            <p className="mt-1 line-clamp-2 text-xs leading-5 text-slate-500">
              {notification.message}
            </p>

            {notification.project_name && (
              <div className="mt-2 flex items-center gap-1.5 text-[10px] font-medium text-slate-400">
                <FolderKanban size={11} />

                <span className="truncate">
                  {notification.project_name}
                </span>
              </div>
            )}
          </button>

          <div className="mt-2 flex items-center gap-2">
            {unread && (
              <button
                type="button"
                onClick={() =>
                  onRead(notification.id)
                }
                className="inline-flex items-center gap-1 rounded-lg px-2 py-1 text-[10px] font-semibold text-green-700 transition hover:bg-green-100"
              >
                <Check size={12} />

                Mark read
              </button>
            )}

            <button
              type="button"
              onClick={() =>
                onDelete(notification.id)
              }
              className="inline-flex items-center gap-1 rounded-lg px-2 py-1 text-[10px] font-semibold text-slate-400 transition hover:bg-red-50 hover:text-red-600"
            >
              <X size={12} />

              Remove
            </button>
          </div>
        </div>

        {unread && (
          <span className="mt-2 h-2 w-2 shrink-0 rounded-full bg-green-600" />
        )}
      </div>
    </div>
  );
}

export default function NotificationPanel({
  open,
  onClose,
}) {
  const navigate = useNavigate();

  /*
  |--------------------------------------------------------------------------
  | Notification Store
  |--------------------------------------------------------------------------
  */

  const {
    notifications = [],
    unreadCount = 0,
    loading,
    markAsRead,
    markAllAsRead,
    removeNotification,
  } = useNotifications();

  if (!open) {
    return null;
  }

  async function handleRead(
    notificationId
  ) {
    try {
      await markAsRead(notificationId);
    } catch (error) {
      console.error(
        "Failed to mark notification as read:",
        error
      );
    }
  }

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

  function handleViewAll() {
    onClose();
    navigate("/notifications");
  }

  return (
    <>
      {/* BACKDROP */}

      <button
        type="button"
        aria-label="Close notifications"
        onClick={onClose}
        className="fixed inset-0 z-40 cursor-default bg-transparent"
      />

      {/* PANEL */}

      <div className="absolute right-0 top-full z-50 mt-3 w-[calc(100vw-2rem)] max-w-[420px] overflow-hidden rounded-3xl border border-slate-200 bg-white shadow-2xl">
        {/* HEADER */}

        <div className="border-b border-slate-100 px-5 py-4">
          <div className="flex items-center justify-between gap-4">
            <div className="flex items-center gap-3">
              <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-green-50">
                <Bell
                  size={18}
                  className="text-green-600"
                />
              </div>

              <div>
                <h2 className="font-bold text-slate-900">
                  Notifications
                </h2>

                <p className="text-xs text-slate-400">
                  {unreadCount > 0
                    ? `${unreadCount} unread`
                    : "You're all caught up"}
                </p>
              </div>
            </div>

            {unreadCount > 0 && (
              <button
                type="button"
                onClick={
                  handleMarkAllAsRead
                }
                className="inline-flex items-center gap-1.5 rounded-xl px-3 py-2 text-xs font-semibold text-green-700 transition hover:bg-green-50"
              >
                <CheckCheck size={14} />

                Mark all
              </button>
            )}
          </div>
        </div>

        {/* CONTENT */}

        <div className="max-h-[500px] overflow-y-auto">
          {loading ? (
            <div className="px-6 py-14 text-center">
              <div className="mx-auto h-8 w-8 animate-spin rounded-full border-4 border-slate-200 border-t-green-600" />

              <p className="mt-3 text-sm font-medium text-slate-500">
                Loading notifications...
              </p>
            </div>
          ) : notifications.length === 0 ? (
            <div className="px-6 py-14 text-center">
              <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-slate-50">
                <Bell
                  size={21}
                  className="text-slate-300"
                />
              </div>

              <h3 className="mt-4 text-sm font-bold text-slate-800">
                No notifications
              </h3>

              <p className="mt-1 text-xs leading-5 text-slate-400">
                New activity across your workspace will appear here.
              </p>
            </div>
          ) : (
            notifications
              .slice(0, 8)
              .map((notification) => (
                <NotificationItem
                  key={notification.id}
                  notification={notification}
                  onRead={handleRead}
                  onDelete={
                    handleDelete
                  }
                  onClose={onClose}
                />
              ))
          )}
        </div>

        {/* FOOTER */}

        <div className="border-t border-slate-100 bg-slate-50/70 p-3">
          <button
            type="button"
            onClick={handleViewAll}
            className="flex w-full items-center justify-center rounded-xl bg-white px-4 py-2.5 text-sm font-semibold text-slate-700 shadow-sm transition hover:bg-green-50 hover:text-green-700"
          >
            View all notifications
          </button>
        </div>
      </div>
    </>
  );
}