import {
  Bell,
  Check,
  ChevronDown,
  Loader2,
  LogOut,
  MessageSquare,
  RefreshCw,
  Search,
  CloudOff,
  Wifi,
  Menu,
  Moon,
  Sun,
} from "lucide-react";

import {
  useEffect,
  useRef,
  useState,
} from "react";

import { useNavigate } from "react-router-dom";
import { useTheme } from "@/context/ThemeContext";

import { useNotifications } from "@/store/notificationStore";
import { useAuth } from "@/context/AuthContext";
import { useOffline } from "@/context/OfflineContext";

function formatNotificationTime(value) {
  if (!value) {
    return "";
  }

  const date = new Date(value);

  if (Number.isNaN(date.getTime())) {
    return "";
  }

  const now = new Date();
  const difference =
    now.getTime() - date.getTime();

  const seconds = Math.floor(
    difference / 1000
  );

  if (seconds < 60) {
    return "Just now";
  }

  const minutes = Math.floor(
    seconds / 60
  );

  if (minutes < 60) {
    return `${minutes}m ago`;
  }

  const hours = Math.floor(
    minutes / 60
  );

  if (hours < 24) {
    return `${hours}h ago`;
  }

  const days = Math.floor(
    hours / 24
  );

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

function getNotificationInitial(
  notification
) {
  const title =
    notification?.title ||
    "Notification";

  return title
    .trim()
    .charAt(0)
    .toUpperCase();
}

function getNotificationIconClass(
  notification
) {
  const type =
    notification?.notification_type;

  switch (type) {
    case "task_completed":
      return "bg-green-100 text-green-700 dark:bg-green-950/50 dark:text-green-400";

    case "task_assigned":
    case "task_updated":
      return "bg-blue-100 text-blue-700 dark:bg-blue-950/50 dark:text-blue-400";

    case "task_overdue":
      return "bg-red-100 text-red-700 dark:bg-red-950/50 dark:text-red-400";

    case "document_uploaded":
      return "bg-purple-100 text-purple-700 dark:bg-purple-950/50 dark:text-purple-400";

    case "expense_created":
    case "expense_updated":
    case "budget_warning":
      return "bg-amber-100 text-amber-700 dark:bg-amber-950/50 dark:text-amber-400";

    case "member_added":
      return "bg-emerald-100 text-emerald-700 dark:bg-emerald-950/50 dark:text-emerald-400";

    case "member_removed":
      return "bg-rose-100 text-rose-700 dark:bg-rose-950/50 dark:text-rose-400";

    case "calendar_event":
      return "bg-indigo-100 text-indigo-700 dark:bg-indigo-950/50 dark:text-indigo-400";

    case "project_update":
      return "bg-green-100 text-green-700 dark:bg-green-950/50 dark:text-green-400";

    case "report_generated":
      return "bg-muted text-muted-foreground";

    default:
      return "bg-muted text-muted-foreground";
  }
}

function NotificationItem({
  notification,
  onRead,
}) {
  const isUnread =
    !notification.is_read;

  return (
    <button
      type="button"
      onClick={() =>
        isUnread &&
        onRead(notification.id)
      }
      className={`group flex w-full gap-3 border-b border-border px-5 py-4 text-left transition hover:bg-accent ${
        isUnread
          ? "bg-green-50/40 dark:bg-green-950/20"
          : "bg-card"
      }`}
    >
      <div
        className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl text-sm font-bold ${getNotificationIconClass(
          notification
        )}`}
      >
        {getNotificationInitial(
          notification
        )}
      </div>

      <div className="min-w-0 flex-1">
        <div className="flex items-start justify-between gap-3">
          <p
            className={`truncate text-sm ${
              isUnread
                ? "font-bold text-foreground"
                : "font-semibold text-muted-foreground"
            }`}
          >
            {notification.title}
          </p>

          {isUnread && (
            <span className="mt-1 h-2 w-2 shrink-0 rounded-full bg-green-600" />
          )}
        </div>

        <p className="mt-1 line-clamp-2 text-xs leading-5 text-muted-foreground">
          {notification.message}
        </p>

        <div className="mt-2 flex items-center gap-2 text-[11px] text-muted-foreground/70">
          <span>
            {formatNotificationTime(
              notification.created_at
            )}
          </span>

          {notification.project_name && (
            <>
              <span>•</span>

              <span className="truncate">
                {notification.project_name}
              </span>
            </>
          )}
        </div>
      </div>
    </button>
  );
}

export default function Topbar({ onMenuClick = () => {} }) {
  const {
    notifications,
    unreadCount,
    loading,
    refreshing,
    error,
    refreshNotifications,
    markAsRead,
    markAllAsRead,
  } = useNotifications();

  const {
    user,
    roleName,
    logout,
  } = useAuth();

  const navigate = useNavigate();
  const { online, pendingChanges, syncing } = useOffline();
  const { resolvedTheme, setTheme } = useTheme();

  const [
    isNotificationOpen,
    setIsNotificationOpen,
  ] = useState(false);

  const [
    isUserMenuOpen,
    setIsUserMenuOpen,
  ] = useState(false);

  const notificationRef =
    useRef(null);

  const userMenuRef =
    useRef(null);

  /*
  |--------------------------------------------------------------------------
  | USER DISPLAY
  |--------------------------------------------------------------------------
  */

  const firstName =
    user?.first_name?.trim() || "";

  const lastName =
    user?.last_name?.trim() || "";

  const fullName =
    `${firstName} ${lastName}`.trim() ||
    "SiteVoxa User";

  const initials =
    `${firstName.charAt(0)}${lastName.charAt(0)}`
      .trim()
      .toUpperCase() || "BS";

  const displayRole =
    roleName
      ? roleName
          .replace(/_/g, " ")
          .replace(/\b\w/g, (letter) =>
            letter.toUpperCase()
          )
      : "User";

  /*
  |--------------------------------------------------------------------------
  | CLOSE DROPDOWNS WHEN CLICKING OUTSIDE
  |--------------------------------------------------------------------------
  */

  useEffect(() => {
    function handleClickOutside(event) {
      if (
        notificationRef.current &&
        !notificationRef.current.contains(
          event.target
        )
      ) {
        setIsNotificationOpen(false);
      }

      if (
        userMenuRef.current &&
        !userMenuRef.current.contains(
          event.target
        )
      ) {
        setIsUserMenuOpen(false);
      }
    }

    document.addEventListener(
      "mousedown",
      handleClickOutside
    );

    return () => {
      document.removeEventListener(
        "mousedown",
        handleClickOutside
      );
    };
  }, []);

  /*
  |--------------------------------------------------------------------------
  | NOTIFICATIONS
  |--------------------------------------------------------------------------
  */

  function handleNotificationToggle() {
    setIsNotificationOpen(
      (current) => !current
    );

    setIsUserMenuOpen(false);
  }

  async function handleNotificationRead(
    notificationId
  ) {
    try {
      await markAsRead(notificationId);
    } catch (err) {
      console.error(
        "Unable to mark notification as read:",
        err
      );
    }
  }

  async function handleMarkAllAsRead() {
    if (unreadCount === 0) {
      return;
    }

    try {
      await markAllAsRead();
    } catch (err) {
      console.error(
        "Unable to mark all notifications as read:",
        err
      );
    }
  }

  async function handleRefresh() {
    try {
      await refreshNotifications();
    } catch (err) {
      console.error(
        "Unable to refresh notifications:",
        err
      );
    }
  }

  /*
  |--------------------------------------------------------------------------
  | USER MENU
  |--------------------------------------------------------------------------
  */

  function handleUserMenuToggle() {
    setIsUserMenuOpen(
      (current) => !current
    );

    setIsNotificationOpen(false);
  }

  function handleLogout() {
    logout();

    setIsUserMenuOpen(false);

    navigate("/login", {
      replace: true,
    });
  }

  return (
    <header className="relative z-20 flex min-h-16 items-center justify-between gap-2 border-b border-border/70 bg-background/90 px-3 py-2 text-foreground backdrop-blur-xl transition-colors duration-200 sm:min-h-[72px] sm:px-5 md:px-8">
      <div className="flex min-w-0 flex-1 items-center gap-2 sm:gap-3">
        <button
          type="button"
          onClick={onMenuClick}
          className="rounded-xl border border-border bg-background p-2.5 text-muted-foreground transition hover:bg-accent hover:text-foreground md:hidden"
          aria-label="Open navigation"
        >
          <Menu size={20} />
        </button>

        {/* =====================================================
            SEARCH
        ===================================================== */}

        <div className="relative hidden w-full max-w-md sm:block">
          <Search
            size={18}
            className="absolute left-4 top-1/2 -translate-y-1/2 text-muted-foreground"
          />

          <input
            type="text"
            placeholder="Search projects, workers, documents..."
            className="w-full rounded-xl border border-input/80 bg-muted/60 py-3 pl-11 pr-4 text-sm text-foreground outline-none transition-all duration-200 placeholder:text-muted-foreground hover:border-slate-300 hover:bg-background focus:border-green-500/50 focus:bg-background focus:ring-4 focus:ring-green-500/5 dark:hover:border-white/10"
          />
        </div>
      </div>

      {/* =====================================================
          RIGHT SIDE
      ===================================================== */}

      <div className="ml-2 flex shrink-0 items-center gap-1.5 sm:ml-6 sm:gap-3">
        <button
          type="button"
          onClick={() => navigate("/sync")}
          className={`hidden items-center gap-2 rounded-xl border px-3 py-2 text-xs font-bold transition sm:flex ${online ? "border-emerald-500/20 bg-emerald-500/5 text-emerald-600 hover:bg-emerald-500/10" : "border-amber-500/20 bg-amber-500/5 text-amber-600 hover:bg-amber-500/10"}`}
          title={online ? "Open Sync Center" : "Offline mode"}
        >
          {online ? <Wifi size={14} /> : <CloudOff size={14} />}
          <span>{online ? (syncing ? "Syncing…" : pendingChanges ? `${pendingChanges} pending` : "Online") : "Offline"}</span>
        </button>

        <button
          type="button"
          onClick={() => setTheme(resolvedTheme === "dark" ? "light" : "dark")}
          className="rounded-xl p-2.5 text-muted-foreground transition hover:bg-accent hover:text-foreground sm:p-3"
          aria-label={resolvedTheme === "dark" ? "Switch to light mode" : "Switch to dark mode"}
          title={resolvedTheme === "dark" ? "Light mode" : "Dark mode"}
        >
          {resolvedTheme === "dark" ? <Sun size={19} /> : <Moon size={19} />}
        </button>
        {/* ===================================================
            NOTIFICATIONS
        =================================================== */}

        <div
          ref={notificationRef}
          className="relative"
        >
          <button
            type="button"
            onClick={
              handleNotificationToggle
            }
            className={`relative rounded-xl p-3 transition ${
              isNotificationOpen
                ? "bg-green-100 text-green-700 dark:bg-green-950/50 dark:text-green-400"
                : "bg-muted text-muted-foreground hover:bg-accent hover:text-foreground"
            }`}
            aria-label="Notifications"
          >
            <Bell size={20} />

            {unreadCount > 0 && (
              <span className="absolute -right-1 -top-1 flex min-w-5 items-center justify-center rounded-full bg-red-600 px-1.5 py-0.5 text-[10px] font-bold text-white shadow-sm">
                {unreadCount > 99
                  ? "99+"
                  : unreadCount}
              </span>
            )}
          </button>

          {/* =================================================
              NOTIFICATION PANEL
          ================================================= */}

          {isNotificationOpen && (
            <div className="absolute right-0 top-14 z-50 w-[calc(100vw-1.5rem)] max-w-[390px] overflow-hidden rounded-2xl border border-border bg-popover text-popover-foreground shadow-2xl">
              {/* Panel Header */}

              <div className="flex items-center justify-between border-b border-border px-5 py-4">
                <div>
                  <div className="flex items-center gap-2">
                    <h2 className="text-base font-bold text-foreground">
                      Notifications
                    </h2>

                    {unreadCount > 0 && (
                      <span className="rounded-full bg-green-100 px-2 py-0.5 text-[10px] font-bold text-green-700 dark:bg-green-950/50 dark:text-green-400">
                        {unreadCount} unread
                      </span>
                    )}
                  </div>

                  <p className="mt-0.5 text-xs text-muted-foreground">
                    Stay up to date with your projects.
                  </p>
                </div>

                <div className="flex items-center gap-1">
                  <button
                    type="button"
                    onClick={
                      handleRefresh
                    }
                    disabled={refreshing}
                    className="rounded-lg p-2 text-muted-foreground transition hover:bg-accent hover:text-foreground disabled:cursor-not-allowed disabled:opacity-50"
                    title="Refresh notifications"
                  >
                    <RefreshCw
                      size={16}
                      className={
                        refreshing
                          ? "animate-spin"
                          : ""
                      }
                    />
                  </button>

                  {unreadCount > 0 && (
                    <button
                      type="button"
                      onClick={
                        handleMarkAllAsRead
                      }
                      className="rounded-lg p-2 text-muted-foreground transition hover:bg-green-50 hover:text-green-700 dark:hover:bg-green-950/30 dark:hover:text-green-400"
                      title="Mark all as read"
                    >
                      <Check size={17} />
                    </button>
                  )}
                </div>
              </div>

              {/* =================================================
                  ERROR
              ================================================= */}

              {error && (
                <div className="border-b border-red-200 bg-red-50 px-5 py-3 dark:border-red-900/50 dark:bg-red-950/30">
                  <p className="text-xs font-medium text-red-700 dark:text-red-400">
                    {error}
                  </p>
                </div>
              )}

              {/* =================================================
                  LOADING
              ================================================= */}

              {loading && (
                <div className="flex flex-col items-center justify-center px-5 py-12">
                  <Loader2
                    size={25}
                    className="animate-spin text-green-600"
                  />

                  <p className="mt-3 text-sm font-medium text-muted-foreground">
                    Loading notifications...
                  </p>
                </div>
              )}

              {/* =================================================
                  EMPTY
              ================================================= */}

              {!loading &&
                !error &&
                notifications.length ===
                  0 && (
                  <div className="flex flex-col items-center justify-center px-5 py-12 text-center">
                    <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-muted">
                      <Bell
                        size={21}
                        className="text-muted-foreground"
                      />
                    </div>

                    <p className="mt-4 text-sm font-semibold text-foreground">
                      No notifications
                    </p>

                    <p className="mt-1 max-w-[260px] text-xs leading-5 text-muted-foreground">
                      You're all caught up. New project activity will appear here.
                    </p>
                  </div>
                )}

              {/* =================================================
                  NOTIFICATIONS
              ================================================= */}

              {!loading &&
                notifications.length >
                  0 && (
                  <div className="max-h-[420px] overflow-y-auto">
                    {notifications.map(
                      (notification) => (
                        <NotificationItem
                          key={
                            notification.id
                          }
                          notification={
                            notification
                          }
                          onRead={
                            handleNotificationRead
                          }
                        />
                      )
                    )}
                  </div>
                )}

              {/* =================================================
                  FOOTER
              ================================================= */}

              {!loading &&
                notifications.length >
                  0 && (
                  <div className="border-t border-border bg-muted px-5 py-3">
                    <button
                      type="button"
                      onClick={() =>
                        setIsNotificationOpen(
                          false
                        )
                      }
                      className="w-full rounded-xl py-2 text-xs font-semibold text-muted-foreground transition hover:bg-background hover:text-green-700 dark:hover:text-green-400"
                    >
                      Close notifications
                    </button>
                  </div>
                )}
            </div>
          )}
        </div>

        {/* ===================================================
            MESSAGES
        =================================================== */}

        <button
          type="button"
          onClick={() =>
            navigate("/messages")
          }
          className="rounded-xl bg-muted p-3 text-muted-foreground transition hover:bg-accent hover:text-foreground"
          aria-label="Messages"
        >
          <MessageSquare size={20} />
        </button>

        {/* ===================================================
            USER
        =================================================== */}

        <div
          ref={userMenuRef}
          className="relative"
        >
          <button
            type="button"
            onClick={
              handleUserMenuToggle
            }
            className="flex items-center gap-3 rounded-xl border border-border bg-background px-3 py-2 text-foreground transition hover:bg-accent"
            aria-label="Open user menu"
          >
            {user?.avatar_url ? (
              <img
                src={user.avatar_url}
                alt={fullName}
                className="h-11 w-11 rounded-full object-cover"
              />
            ) : (
              <div className="flex h-11 w-11 items-center justify-center rounded-full bg-green-600 font-semibold text-white">
                {initials}
              </div>
            )}

            <div className="hidden text-left md:block">
              <p className="max-w-[160px] truncate text-sm font-semibold text-foreground">
                {fullName}
              </p>

              <p className="text-xs capitalize text-muted-foreground">
                {displayRole}
              </p>
            </div>

            <ChevronDown
              size={18}
              className={`text-muted-foreground transition-transform ${
                isUserMenuOpen
                  ? "rotate-180"
                  : ""
              }`}
            />
          </button>

          {/* =================================================
              USER MENU
          ================================================= */}

          {isUserMenuOpen && (
            <div className="absolute right-0 top-16 z-50 w-64 overflow-hidden rounded-2xl border border-border bg-popover text-popover-foreground shadow-2xl">
              <div className="border-b border-border px-4 py-4">
                <p className="truncate text-sm font-bold text-foreground">
                  {fullName}
                </p>

                <p className="mt-1 truncate text-xs text-muted-foreground">
                  {user?.email}
                </p>

                <span className="mt-2 inline-flex rounded-full bg-green-100 px-2.5 py-1 text-[11px] font-semibold capitalize text-green-700 dark:bg-green-950/50 dark:text-green-400">
                  {displayRole}
                </span>
              </div>

              <div className="p-2">
                <button
                  type="button"
                  onClick={() => {
                    setIsUserMenuOpen(false);
                    navigate("/settings");
                  }}
                  className="flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-left text-sm font-medium text-muted-foreground transition hover:bg-accent hover:text-foreground"
                >
                  <SettingsIcon />
                  Account settings
                </button>

                <button
                  type="button"
                  onClick={
                    handleLogout
                  }
                  className="flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-left text-sm font-semibold text-red-600 transition hover:bg-red-50 dark:text-red-400 dark:hover:bg-red-950/30"
                >
                  <LogOut size={17} />
                  Sign out
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </header>
  );
}

/*
|--------------------------------------------------------------------------
| Small settings icon
|--------------------------------------------------------------------------
*/

function SettingsIcon() {
  return (
    <svg
      width="17"
      height="17"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d="M12 15.5a3.5 3.5 0 1 0 0-7 3.5 3.5 0 0 0 0 7Z" />
      <path d="M19.4 15a1.8 1.8 0 0 0 .36 1.98l.06.06-1.41 1.41-.06-.06a1.8 1.8 0 0 0-1.98-.36 1.8 1.8 0 0 0-1.1 1.65V20h-2v-.32a1.8 1.8 0 0 0-1.1-1.65 1.8 1.8 0 0 0-1.98.36l-.06.06-1.41-1.41.06-.06A1.8 1.8 0 0 0 9.6 15a1.8 1.8 0 0 0-1.65-1.1H7v-2h.95A1.8 1.8 0 0 0 9.6 10.8a1.8 1.8 0 0 0-.36-1.98l-.06-.06 1.41-1.41.06.06a1.8 1.8 0 0 0 1.98.36A1.8 1.8 0 0 0 13.73 6.1V5h2v1.1a1.8 1.8 0 0 0 1.65 1.65 1.8 1.8 0 0 0 1.98-.36l.06-.06 1.41 1.41-.06.06A1.8 1.8 0 0 0 20.4 10.8a1.8 1.8 0 0 0 1.65 1.1H23v2h-.95A1.8 1.8 0 0 0 20.4 15Z" />
    </svg>
  );
}