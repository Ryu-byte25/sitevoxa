import {
  AlertCircle,
  Bell,
  CalendarDays,
  CheckCircle2,
  CircleDollarSign,
  FileText,
  FolderKanban,
  UserPlus,
  UserMinus,
  X,
} from "lucide-react";

function getNotificationIcon(type) {
  switch (type) {
    case "task_assigned":
      return {
        icon: CheckCircle2,
        className:
          "bg-blue-50 text-blue-600",
      };

    case "task_updated":
      return {
        icon: CheckCircle2,
        className:
          "bg-indigo-50 text-indigo-600",
      };

    case "task_completed":
      return {
        icon: CheckCircle2,
        className:
          "bg-green-50 text-green-600",
      };

    case "task_overdue":
      return {
        icon: AlertCircle,
        className:
          "bg-red-50 text-red-600",
      };

    case "document_uploaded":
      return {
        icon: FileText,
        className:
          "bg-purple-50 text-purple-600",
      };

    case "expense_created":
    case "expense_updated":
      return {
        icon: CircleDollarSign,
        className:
          "bg-amber-50 text-amber-600",
      };

    case "calendar_event":
      return {
        icon: CalendarDays,
        className:
          "bg-cyan-50 text-cyan-600",
      };

    case "project_update":
      return {
        icon: FolderKanban,
        className:
          "bg-green-50 text-green-600",
      };

    case "member_added":
      return {
        icon: UserPlus,
        className:
          "bg-emerald-50 text-emerald-600",
      };

    case "member_removed":
      return {
        icon: UserMinus,
        className:
          "bg-orange-50 text-orange-600",
      };

    case "budget_warning":
      return {
        icon: CircleDollarSign,
        className:
          "bg-red-50 text-red-600",
      };

    case "report_generated":
      return {
        icon: FileText,
        className:
          "bg-violet-50 text-violet-600",
      };

    case "system":
    default:
      return {
        icon: Bell,
        className:
          "bg-slate-100 text-slate-600",
      };
  }
}

/*
|--------------------------------------------------------------------------
| Format notification time
|--------------------------------------------------------------------------
*/

function formatNotificationTime(
  value
) {
  if (!value) {
    return "";
  }

  const date = new Date(value);

  if (Number.isNaN(date.getTime())) {
    return "";
  }

  const now = new Date();

  const difference =
    now.getTime() -
    date.getTime();

  const seconds =
    Math.floor(difference / 1000);

  if (seconds < 60) {
    return "Just now";
  }

  const minutes =
    Math.floor(seconds / 60);

  if (minutes < 60) {
    return `${minutes}m ago`;
  }

  const hours =
    Math.floor(minutes / 60);

  if (hours < 24) {
    return `${hours}h ago`;
  }

  const days =
    Math.floor(hours / 24);

  if (days < 7) {
    return `${days}d ago`;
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
| Notification Item
|--------------------------------------------------------------------------
*/

export default function NotificationItem({
  notification,
  onRead,
  onDelete,
  onClick,
  compact = false,
}) {
  if (!notification) {
    return null;
  }

  const {
    icon: Icon,
    className: iconClassName,
  } = getNotificationIcon(
    notification.notification_type
  );

  const isUnread =
    !notification.is_read;

  const time =
    formatNotificationTime(
      notification.created_at
    );

  function handleRead(event) {
    event.stopPropagation();

    if (!isUnread || !onRead) {
      return;
    }

    onRead(notification.id);
  }

  function handleDelete(event) {
    event.stopPropagation();

    if (!onDelete) {
      return;
    }

    onDelete(notification.id);
  }

  function handleClick() {
    if (onClick) {
      onClick(notification);
    }
  }

  return (
    <div
      role={onClick ? "button" : undefined}
      tabIndex={onClick ? 0 : undefined}
      onClick={handleClick}
      onKeyDown={(event) => {
        if (
          onClick &&
          (event.key === "Enter" ||
            event.key === " ")
        ) {
          event.preventDefault();
          onClick(notification);
        }
      }}
      className={[
        "group relative flex gap-3 border-b border-slate-100 transition-colors",
        compact
          ? "px-4 py-3"
          : "px-5 py-4",
        onClick
          ? "cursor-pointer hover:bg-slate-50"
          : "",
        isUnread
          ? "bg-green-50/40"
          : "bg-white",
      ].join(" ")}
    >
      {/* Unread indicator */}

      {isUnread && (
        <span
          className="absolute left-0 top-0 h-full w-1 bg-green-600"
          aria-hidden="true"
        />
      )}

      {/* Icon */}

      <div
        className={[
          "flex shrink-0 items-center justify-center rounded-xl",
          compact
            ? "h-9 w-9"
            : "h-10 w-10",
          iconClassName,
        ].join(" ")}
      >
        <Icon
          size={compact ? 17 : 18}
        />
      </div>

      {/* Content */}

      <div className="min-w-0 flex-1">
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0">
            <h4
              className={[
                "truncate text-sm",
                isUnread
                  ? "font-bold text-slate-900"
                  : "font-semibold text-slate-700",
              ].join(" ")}
            >
              {notification.title}
            </h4>

            {time && (
              <p className="mt-0.5 text-xs text-slate-400">
                {time}
              </p>
            )}
          </div>

          {/* Delete */}

          {onDelete && (
            <button
              type="button"
              onClick={handleDelete}
              aria-label="Delete notification"
              className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg text-slate-300 opacity-0 transition hover:bg-red-50 hover:text-red-500 group-hover:opacity-100"
            >
              <X size={15} />
            </button>
          )}
        </div>

        {/* Message */}

        <p
          className={[
            "mt-2 leading-5",
            compact
              ? "line-clamp-2 text-xs"
              : "text-sm",
            isUnread
              ? "text-slate-700"
              : "text-slate-500",
          ].join(" ")}
        >
          {notification.message}
        </p>

        {/* Project */}

        {notification.project_name && (
          <div className="mt-2 flex min-w-0 items-center gap-1.5">
            <FolderKanban
              size={13}
              className="shrink-0 text-slate-400"
            />

            <span className="truncate text-xs font-medium text-slate-400">
              {notification.project_name}

              {notification.project_code
                ? ` · ${notification.project_code}`
                : ""}
            </span>
          </div>
        )}

        {/* Actions */}

        {isUnread && onRead && (
          <button
            type="button"
            onClick={handleRead}
            className="mt-3 text-xs font-semibold text-green-600 transition hover:text-green-700 hover:underline"
          >
            Mark as read
          </button>
        )}
      </div>
    </div>
  );
}