import {
  Bell,
  Check,
  CheckCheck,
  Clock3,
  FileText,
  FolderKanban,
  Info,
  RefreshCw,
  Trash2,
  UserPlus,
  Users,
  Wallet,
  X,
} from "lucide-react";

import {
  useMemo,
  useState,
} from "react";

import {
  useNotifications,
} from "@/store/notificationStore";

/*
|--------------------------------------------------------------------------
| FORMAT DATE
|--------------------------------------------------------------------------
*/

function formatDate(value) {
  if (!value) {
    return "—";
  }

  const date = new Date(value);

  if (Number.isNaN(date.getTime())) {
    return "—";
  }

  return date.toLocaleDateString(
    "en-NG",
    {
      day: "2-digit",
      month: "short",
      year: "numeric",
    }
  );
}

/*
|--------------------------------------------------------------------------
| FORMAT TIME
|--------------------------------------------------------------------------
*/

function formatTime(value) {
  if (!value) {
    return "";
  }

  const date = new Date(value);

  if (Number.isNaN(date.getTime())) {
    return "";
  }

  return date.toLocaleTimeString(
    "en-NG",
    {
      hour: "numeric",
      minute: "2-digit",
    }
  );
}

/*
|--------------------------------------------------------------------------
| NOTIFICATION ICON
|--------------------------------------------------------------------------
*/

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

/*
|--------------------------------------------------------------------------
| NOTIFICATION ICON STYLE
|--------------------------------------------------------------------------
*/

function getNotificationIconStyle(type) {
  switch (type) {
    case "task_assigned":
    case "task_updated":
      return "bg-blue-50 text-blue-600";

    case "task_completed":
      return "bg-emerald-50 text-emerald-600";

    case "task_overdue":
      return "bg-red-50 text-red-600";

    case "document_uploaded":
      return "bg-purple-50 text-purple-600";

    case "expense_created":
    case "expense_updated":
      return "bg-amber-50 text-amber-600";

    case "budget_warning":
      return "bg-orange-50 text-orange-600";

    case "member_added":
      return "bg-green-50 text-green-600";

    case "member_removed":
      return "bg-red-50 text-red-600";

    case "project_update":
      return "bg-indigo-50 text-indigo-600";

    case "calendar_event":
      return "bg-cyan-50 text-cyan-600";

    default:
      return "bg-slate-100 text-slate-600";
  }
}

/*
|--------------------------------------------------------------------------
| NOTIFICATION TYPE LABEL
|--------------------------------------------------------------------------
*/

function getNotificationTypeLabel(type) {
  const labels = {
    task_assigned:
      "Task Assigned",

    task_updated:
      "Task Updated",

    task_completed:
      "Task Completed",

    task_overdue:
      "Task Overdue",

    document_uploaded:
      "Document Uploaded",

    expense_created:
      "Expense Created",

    expense_updated:
      "Expense Updated",

    calendar_event:
      "Calendar Event",

    project_update:
      "Project Update",

    member_added:
      "Member Added",

    member_removed:
      "Member Removed",

    budget_warning:
      "Budget Warning",

    report_generated:
      "Report Generated",

    system:
      "System",
  };

  return (
    labels[type] ||
    "Notification"
  );
}

/*
|--------------------------------------------------------------------------
| NOTIFICATION CARD
|--------------------------------------------------------------------------
*/

function NotificationCard({
  notification,
  onRead,
  onDelete,
}) {
  const Icon =
    getNotificationIcon(
      notification.notification_type
    );

  const iconStyle =
    getNotificationIconStyle(
      notification.notification_type
    );

  const isUnread =
    !notification.is_read;

  return (
    <article
      className={`group relative rounded-3xl border bg-white p-5 shadow-sm transition-all duration-200 ${
        isUnread
          ? "border-green-200 bg-green-50/20"
          : "border-slate-200"
      }`}
    >
      {isUnread && (
        <div className="absolute left-0 top-6 h-10 w-1 rounded-r-full bg-green-600" />
      )}

      <div className="flex gap-4">
        {/* ICON */}

        <div
          className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl ${iconStyle}`}
        >
          <Icon size={19} />
        </div>

        {/* CONTENT */}

        <div className="min-w-0 flex-1">
          <div className="flex flex-col gap-2 sm:flex-row sm:items-start sm:justify-between">
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-2">
                <h3
                  className={`text-sm ${
                    isUnread
                      ? "font-bold text-slate-900"
                      : "font-semibold text-slate-800"
                  }`}
                >
                  {notification.title}
                </h3>

                {isUnread && (
                  <span className="rounded-full bg-green-100 px-2 py-0.5 text-[10px] font-bold uppercase tracking-wide text-green-700">
                    New
                  </span>
                )}
              </div>

              <p className="mt-1 text-xs font-medium text-slate-400">
                {getNotificationTypeLabel(
                  notification.notification_type
                )}
              </p>
            </div>

            <div className="shrink-0 text-left sm:text-right">
              <p className="text-xs font-medium text-slate-400">
                {formatDate(
                  notification.created_at
                )}
              </p>

              <p className="mt-0.5 text-[11px] text-slate-400">
                {formatTime(
                  notification.created_at
                )}
              </p>
            </div>
          </div>

          {/* MESSAGE */}

          <p className="mt-4 text-sm leading-6 text-slate-600">
            {notification.message}
          </p>

          {/* PROJECT */}

          {notification.project_name && (
            <div className="mt-4 inline-flex max-w-full items-center gap-2 rounded-xl bg-slate-50 px-3 py-2">
              <FolderKanban
                size={14}
                className="shrink-0 text-slate-400"
              />

              <span className="truncate text-xs font-semibold text-slate-600">
                {
                  notification.project_name
                }
              </span>

              {notification.project_code && (
                <>
                  <span className="text-slate-300">
                    •
                  </span>

                  <span className="shrink-0 font-mono text-[10px] text-slate-400">
                    {
                      notification.project_code
                    }
                  </span>
                </>
              )}
            </div>
          )}

          {/* ACTIONS */}

          <div className="mt-5 flex flex-wrap items-center gap-2">
            {isUnread && (
              <button
                type="button"
                onClick={() =>
                  onRead(
                    notification.id
                  )
                }
                className="inline-flex items-center gap-2 rounded-xl border border-green-200 bg-green-50 px-3 py-2 text-xs font-semibold text-green-700 transition hover:bg-green-100"
              >
                <Check size={14} />

                Mark as read
              </button>
            )}

            <button
              type="button"
              onClick={() =>
                onDelete(
                  notification.id
                )
              }
              className="inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-500 transition hover:border-red-200 hover:bg-red-50 hover:text-red-600"
            >
              <Trash2 size={14} />

              Delete
            </button>
          </div>
        </div>
      </div>
    </article>
  );
}

/*
|--------------------------------------------------------------------------
| NOTIFICATIONS PAGE
|--------------------------------------------------------------------------
*/

export default function Notifications() {
  const {
    notifications,
    unreadCount,

    loading,
    refreshing,
    error,

    refreshNotifications,

    markAsRead,
    markAllAsRead,

    removeNotification,
  } = useNotifications();

  const [filter, setFilter] =
    useState("all");

  /*
  |--------------------------------------------------------------------------
  | FILTER NOTIFICATIONS
  |--------------------------------------------------------------------------
  */

  const filteredNotifications =
    useMemo(() => {
      if (
        filter === "unread"
      ) {
        return notifications.filter(
          (notification) =>
            !notification.is_read
        );
      }

      return notifications;
    }, [
      notifications,
      filter,
    ]);

  /*
  |--------------------------------------------------------------------------
  | MARK ONE AS READ
  |--------------------------------------------------------------------------
  */

  async function handleMarkAsRead(
    notificationId
  ) {
    try {
      await markAsRead(
        notificationId
      );
    } catch (err) {
      console.error(
        "Failed to mark notification as read:",
        err
      );
    }
  }

  /*
  |--------------------------------------------------------------------------
  | MARK ALL AS READ
  |--------------------------------------------------------------------------
  */

  async function handleMarkAllAsRead() {
    if (unreadCount === 0) {
      return;
    }

    try {
      await markAllAsRead();
    } catch (err) {
      console.error(
        "Failed to mark all notifications as read:",
        err
      );
    }
  }

  /*
  |--------------------------------------------------------------------------
  | DELETE NOTIFICATION
  |--------------------------------------------------------------------------
  */

  async function handleDelete(
    notificationId
  ) {
    try {
      await removeNotification(
        notificationId
      );
    } catch (err) {
      console.error(
        "Failed to delete notification:",
        err
      );
    }
  }

  /*
  |--------------------------------------------------------------------------
  | REFRESH
  |--------------------------------------------------------------------------
  */

  async function handleRefresh() {
    if (refreshing) {
      return;
    }

    try {
      await refreshNotifications();
    } catch (err) {
      console.error(
        "Failed to refresh notifications:",
        err
      );
    }
  }

  return (
    <div className="space-y-6">
      {/* HEADER */}

      <section className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm sm:p-8">
        <div className="flex flex-col gap-6 lg:flex-row lg:items-center lg:justify-between">
          <div className="flex items-start gap-4">
            <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl bg-green-50">
              <Bell
                size={25}
                className="text-green-600"
              />
            </div>

            <div>
              <h1 className="text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">
                Notifications
              </h1>

              <p className="mt-2 text-sm text-slate-500">
                Stay up to date with activity across your SiteVoxa workspace.
              </p>
            </div>
          </div>

          {/* HEADER ACTIONS */}

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={
                handleRefresh
              }
              disabled={
                loading ||
                refreshing
              }
              className="inline-flex items-center gap-2 rounded-2xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-semibold text-slate-600 shadow-sm transition hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-60"
            >
              <RefreshCw
                size={16}
                className={
                  refreshing
                    ? "animate-spin"
                    : ""
                }
              />

              {refreshing
                ? "Refreshing..."
                : "Refresh"}
            </button>

            {unreadCount > 0 && (
              <button
                type="button"
                onClick={
                  handleMarkAllAsRead
                }
                className="inline-flex items-center gap-2 rounded-2xl bg-green-600 px-5 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-green-700"
              >
                <CheckCheck
                  size={17}
                />

                Mark all as read
              </button>
            )}
          </div>
        </div>
      </section>

      {/* SUMMARY */}

      <section className="grid gap-4 sm:grid-cols-2">
        <div className="rounded-3xl border border-slate-200 bg-white p-5 shadow-sm">
          <p className="text-sm font-medium text-slate-500">
            Total Notifications
          </p>

          <p className="mt-2 text-2xl font-bold text-slate-900">
            {
              notifications.length
            }
          </p>
        </div>

        <div className="rounded-3xl border border-green-200 bg-green-50/40 p-5 shadow-sm">
          <p className="text-sm font-medium text-green-700">
            Unread Notifications
          </p>

          <p className="mt-2 text-2xl font-bold text-green-700">
            {unreadCount}
          </p>
        </div>
      </section>

      {/* FILTERS */}

      <section className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex w-fit items-center rounded-2xl border border-slate-200 bg-white p-1 shadow-sm">
          <button
            type="button"
            onClick={() =>
              setFilter("all")
            }
            className={`rounded-xl px-4 py-2 text-sm font-semibold transition ${
              filter === "all"
                ? "bg-slate-900 text-white"
                : "text-slate-500 hover:bg-slate-50"
            }`}
          >
            All
          </button>

          <button
            type="button"
            onClick={() =>
              setFilter("unread")
            }
            className={`rounded-xl px-4 py-2 text-sm font-semibold transition ${
              filter === "unread"
                ? "bg-green-600 text-white"
                : "text-slate-500 hover:bg-slate-50"
            }`}
          >
            Unread
          </button>
        </div>

        {filter ===
          "unread" && (
          <span className="text-xs font-medium text-slate-400">
            Showing{" "}
            {
              filteredNotifications.length
            }{" "}
            unread notification
            {filteredNotifications.length ===
            1
              ? ""
              : "s"}
          </span>
        )}
      </section>

      {/* ERROR */}

      {error && (
        <div className="flex items-start gap-3 rounded-2xl border border-red-200 bg-red-50 p-4 text-sm text-red-700">
          <X
            size={18}
            className="mt-0.5 shrink-0"
          />

          <div className="min-w-0 flex-1">
            <p className="font-semibold">
              Unable to load
              notifications
            </p>

            <p className="mt-1">
              {error}
            </p>

            <button
              type="button"
              onClick={
                handleRefresh
              }
              disabled={
                refreshing
              }
              className="mt-3 inline-flex items-center gap-2 rounded-xl border border-red-200 bg-white px-3 py-2 text-xs font-semibold text-red-700 transition hover:bg-red-100 disabled:opacity-60"
            >
              <RefreshCw
                size={14}
                className={
                  refreshing
                    ? "animate-spin"
                    : ""
                }
              />

              Try again
            </button>
          </div>
        </div>
      )}

      {/* LOADING */}

      {loading && (
        <div className="rounded-3xl border border-slate-200 bg-white px-6 py-16 text-center shadow-sm">
          <div className="mx-auto mb-4 h-9 w-9 animate-spin rounded-full border-4 border-slate-200 border-t-green-600" />

          <p className="font-semibold text-slate-800">
            Loading notifications...
          </p>

          <p className="mt-1 text-sm text-slate-500">
            Retrieving your latest
            SiteVoxa activity.
          </p>
        </div>
      )}

      {/* EMPTY */}

      {!loading &&
        !error &&
        filteredNotifications.length ===
          0 && (
          <div className="rounded-3xl border border-slate-200 bg-white px-6 py-20 text-center shadow-sm">
            <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-slate-50">
              <Bell
                size={24}
                className="text-slate-300"
              />
            </div>

            <h2 className="mt-5 font-bold text-slate-800">
              {filter ===
              "unread"
                ? "You're all caught up"
                : "No notifications yet"}
            </h2>

            <p className="mx-auto mt-2 max-w-md text-sm leading-6 text-slate-500">
              {filter ===
              "unread"
                ? "You have no unread notifications right now."
                : "Notifications about tasks, projects, documents and other activity will appear here."}
            </p>
          </div>
        )}

      {/* NOTIFICATIONS */}

      {!loading &&
        filteredNotifications.length >
          0 && (
          <section className="space-y-4">
            {filteredNotifications.map(
              (notification) => (
                <NotificationCard
                  key={
                    notification.id
                  }
                  notification={
                    notification
                  }
                  onRead={
                    handleMarkAsRead
                  }
                  onDelete={
                    handleDelete
                  }
                />
              )
            )}
          </section>
        )}
    </div>
  );
}