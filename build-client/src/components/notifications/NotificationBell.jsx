import {
  Bell,
  CheckCheck,
} from "lucide-react";

import {
  useEffect,
  useRef,
  useState,
} from "react";

import NotificationDropdown from "./NotificationDropdown";

import {
  useNotifications,
} from "@/store/notificationStore";

export default function NotificationBell() {
  const [isOpen, setIsOpen] =
    useState(false);

  const containerRef =
    useRef(null);

  const {
    unreadCount,
    loadUnreadCount,
  } = useNotifications();

  /*
  |--------------------------------------------------------------------------
  | Refresh unread count periodically
  |--------------------------------------------------------------------------
  */

  useEffect(() => {
    const interval = setInterval(() => {
      loadUnreadCount();
    }, 30000);

    return () => {
      clearInterval(interval);
    };
  }, [loadUnreadCount]);

  /*
  |--------------------------------------------------------------------------
  | Close when clicking outside
  |--------------------------------------------------------------------------
  */

  useEffect(() => {
    function handleOutsideClick(event) {
      if (
        containerRef.current &&
        !containerRef.current.contains(
          event.target
        )
      ) {
        setIsOpen(false);
      }
    }

    if (isOpen) {
      document.addEventListener(
        "mousedown",
        handleOutsideClick
      );
    }

    return () => {
      document.removeEventListener(
        "mousedown",
        handleOutsideClick
      );
    };
  }, [isOpen]);

  /*
  |--------------------------------------------------------------------------
  | Close dropdown with Escape
  |--------------------------------------------------------------------------
  */

  useEffect(() => {
    function handleEscape(event) {
      if (event.key === "Escape") {
        setIsOpen(false);
      }
    }

    if (isOpen) {
      document.addEventListener(
        "keydown",
        handleEscape
      );
    }

    return () => {
      document.removeEventListener(
        "keydown",
        handleEscape
      );
    };
  }, [isOpen]);

  function toggleNotifications() {
    setIsOpen(
      (current) => !current
    );
  }

  return (
    <div
      ref={containerRef}
      className="relative"
    >
      {/* Notification Button */}

      <button
        type="button"
        onClick={toggleNotifications}
        aria-label={
          unreadCount > 0
            ? `${unreadCount} unread notifications`
            : "Notifications"
        }
        aria-expanded={isOpen}
        aria-haspopup="true"
        className={[
          "relative flex h-10 w-10 items-center justify-center rounded-xl",
          "border border-slate-200 bg-white text-slate-500",
          "shadow-sm transition-all duration-200",
          "hover:-translate-y-0.5 hover:border-green-200",
          "hover:bg-green-50 hover:text-green-600 hover:shadow-md",
          isOpen
            ? "border-green-200 bg-green-50 text-green-600"
            : "",
        ].join(" ")}
      >
        <Bell
          size={19}
          strokeWidth={2}
        />

        {/* Unread Badge */}

        {unreadCount > 0 && (
          <span
            className="absolute -right-1 -top-1 flex min-h-[18px] min-w-[18px] items-center justify-center rounded-full border-2 border-white bg-green-600 px-1 text-[9px] font-bold leading-none text-white shadow-sm"
          >
            {unreadCount > 99
              ? "99+"
              : unreadCount}
          </span>
        )}

        {/* Subtle unread pulse */}

        {unreadCount > 0 && (
          <span
            className="absolute -right-1 -top-1 h-[18px] w-[18px] animate-ping rounded-full bg-green-500 opacity-20"
            aria-hidden="true"
          />
        )}
      </button>

      {/* Dropdown */}

      {isOpen && (
        <NotificationDropdown
          onClose={() =>
            setIsOpen(false)
          }
        />
      )}
    </div>
  );
}