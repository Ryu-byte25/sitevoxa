import {
  ChevronDown,
  LogOut,
  Settings,
  User,
} from "lucide-react";

import { useEffect, useRef, useState } from "react";

import { useNavigate } from "react-router-dom";

export default function UserMenu({
  firstName = "Emmanuel",
  lastName = "Burkhardt",
  role = "Administrator",
  avatarUrl = "",
  onLogout,
}) {
  const navigate = useNavigate();

  const [isOpen, setIsOpen] =
    useState(false);

  const menuRef = useRef(null);

  const fullName =
    [firstName, lastName]
      .filter(Boolean)
      .join(" ") ||
    "User";

  const initials =
    [firstName, lastName]
      .filter(Boolean)
      .map((name) =>
        name.charAt(0).toUpperCase()
      )
      .join("")
      .slice(0, 2) || "U";

  /*
  |--------------------------------------------------------------------------
  | Close when clicking outside
  |--------------------------------------------------------------------------
  */

  useEffect(() => {
    function handleClickOutside(event) {
      if (
        menuRef.current &&
        !menuRef.current.contains(
          event.target
        )
      ) {
        setIsOpen(false);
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
  | Profile
  |--------------------------------------------------------------------------
  */

  function handleProfile() {
    setIsOpen(false);
    navigate("/profile");
  }

  /*
  |--------------------------------------------------------------------------
  | Settings
  |--------------------------------------------------------------------------
  */

  function handleSettings() {
    setIsOpen(false);
    navigate("/settings");
  }

  /*
  |--------------------------------------------------------------------------
  | Logout
  |--------------------------------------------------------------------------
  */

  async function handleLogout() {
    setIsOpen(false);

    if (onLogout) {
      await onLogout();
      return;
    }

    /*
    |--------------------------------------------------------------------------
    | Fallback logout
    |--------------------------------------------------------------------------
    */

    localStorage.removeItem("token");
    localStorage.removeItem("accessToken");

    navigate("/login", {
      replace: true,
    });
  }

  return (
    <div
      ref={menuRef}
      className="relative"
    >
      {/* USER BUTTON */}

      <button
        type="button"
        onClick={() =>
          setIsOpen(
            (current) => !current
          )
        }
        className={`flex items-center gap-3 rounded-xl border px-3 py-2 transition-all duration-200 ${
          isOpen
            ? "border-green-200 bg-green-50"
            : "border-slate-200 bg-white hover:bg-slate-50"
        }`}
        aria-expanded={isOpen}
        aria-haspopup="menu"
      >
        {/* Avatar */}

        {avatarUrl ? (
          <img
            src={avatarUrl}
            alt={fullName}
            className="h-11 w-11 rounded-full object-cover"
          />
        ) : (
          <div className="flex h-11 w-11 items-center justify-center rounded-full bg-green-600 text-sm font-semibold text-white">
            {initials}
          </div>
        )}

        {/* User Info */}

        <div className="hidden text-left md:block">
          <p className="max-w-[150px] truncate text-sm font-semibold text-slate-900">
            {fullName}
          </p>

          <p className="max-w-[150px] truncate text-xs text-slate-500">
            {role}
          </p>
        </div>

        <ChevronDown
          size={18}
          className={`text-slate-500 transition-transform duration-200 ${
            isOpen
              ? "rotate-180"
              : ""
          }`}
        />
      </button>

      {/* DROPDOWN */}

      {isOpen && (
        <div
          className="absolute right-0 top-[calc(100%+10px)] z-50 w-64 overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-xl"
          role="menu"
        >
          {/* Profile Header */}

          <div className="border-b border-slate-100 bg-slate-50 px-4 py-4">
            <div className="flex items-center gap-3">
              {avatarUrl ? (
                <img
                  src={avatarUrl}
                  alt={fullName}
                  className="h-12 w-12 rounded-full object-cover"
                />
              ) : (
                <div className="flex h-12 w-12 items-center justify-center rounded-full bg-green-600 font-semibold text-white">
                  {initials}
                </div>
              )}

              <div className="min-w-0">
                <p className="truncate text-sm font-bold text-slate-900">
                  {fullName}
                </p>

                <p className="truncate text-xs text-slate-500">
                  {role}
                </p>
              </div>
            </div>
          </div>

          {/* MENU */}

          <div className="p-2">
            <button
              type="button"
              onClick={handleProfile}
              className="flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium text-slate-700 transition hover:bg-slate-50 hover:text-green-700"
              role="menuitem"
            >
              <User
                size={17}
                className="text-slate-500"
              />

              Profile
            </button>

            <button
              type="button"
              onClick={handleSettings}
              className="flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium text-slate-700 transition hover:bg-slate-50 hover:text-green-700"
              role="menuitem"
            >
              <Settings
                size={17}
                className="text-slate-500"
              />

              Settings
            </button>
          </div>

          {/* LOGOUT */}

          <div className="border-t border-slate-100 p-2">
            <button
              type="button"
              onClick={handleLogout}
              className="flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-semibold text-red-600 transition hover:bg-red-50"
              role="menuitem"
            >
              <LogOut size={17} />

              Log out
            </button>
          </div>
        </div>
      )}
    </div>
  );
}