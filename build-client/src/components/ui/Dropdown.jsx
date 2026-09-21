import { ChevronDown, Check } from "lucide-react";
import { useEffect, useRef, useState } from "react";

export default function Dropdown({
  value,
  onChange,
  options = [],
  placeholder = "Select...",
  disabled = false,
  className = "",
}) {
  const [open, setOpen] = useState(false);
  const dropdownRef = useRef(null);

  const selectedOption = options.find(
    (option) => String(option.value) === String(value)
  );

  useEffect(() => {
    function handleClickOutside(event) {
      if (
        dropdownRef.current &&
        !dropdownRef.current.contains(event.target)
      ) {
        setOpen(false);
      }
    }

    function handleEscape(event) {
      if (event.key === "Escape") {
        setOpen(false);
      }
    }

    document.addEventListener(
      "mousedown",
      handleClickOutside
    );

    document.addEventListener(
      "keydown",
      handleEscape
    );

    return () => {
      document.removeEventListener(
        "mousedown",
        handleClickOutside
      );

      document.removeEventListener(
        "keydown",
        handleEscape
      );
    };
  }, []);

  function handleSelect(option) {
    if (option.disabled) {
      return;
    }

    onChange?.(option.value);
    setOpen(false);
  }

  return (
    <div
      ref={dropdownRef}
      className={`relative w-full ${className}`}
    >
      <button
        type="button"
        disabled={disabled}
        onClick={() => setOpen((current) => !current)}
        className={[
          "flex min-h-11 w-full items-center justify-between gap-3",
          "rounded-xl border px-3.5 py-2.5",
          "text-left text-sm font-medium",
          "transition-all duration-200",
          "focus:outline-none focus:ring-2",
          "focus:ring-green-500/20",
          "border-slate-200 bg-white text-slate-700",
          "hover:border-slate-300 hover:bg-slate-50",
          "dark:border-slate-700 dark:bg-slate-900",
          "dark:text-slate-200 dark:hover:border-slate-600",
          "dark:hover:bg-slate-800",
          "disabled:cursor-not-allowed",
          "disabled:opacity-50",
          open
            ? "border-green-500 dark:border-emerald-500"
            : "",
        ].join(" ")}
        aria-haspopup="listbox"
        aria-expanded={open}
      >
        <span
          className={
            selectedOption
              ? "truncate"
              : "truncate text-slate-400 dark:text-slate-500"
          }
        >
          {selectedOption?.label || placeholder}
        </span>

        <ChevronDown
          size={17}
          className={[
            "shrink-0 transition-transform duration-200",
            open ? "rotate-180" : "",
            "text-slate-400 dark:text-slate-500",
          ].join(" ")}
        />
      </button>

      {open && !disabled && (
        <div
          className="
            absolute left-0 right-0 z-50 mt-2
            overflow-hidden rounded-xl
            border border-slate-200/80
            bg-white/90
            p-1.5
            shadow-2xl
            backdrop-blur-2xl
            dark:border-white/10
            dark:bg-slate-900/90
            dark:shadow-black/40
          "
          role="listbox"
        >
          {options.length === 0 ? (
            <div className="px-3 py-2.5 text-sm text-slate-500 dark:text-slate-400">
              No options available
            </div>
          ) : (
            options.map((option) => {
              const isSelected =
                String(option.value) === String(value);

              return (
                <button
                  key={String(option.value)}
                  type="button"
                  disabled={option.disabled}
                  onClick={() => handleSelect(option)}
                  className={[
                    "flex w-full items-center justify-between",
                    "rounded-lg px-3 py-2.5",
                    "text-left text-sm font-medium",
                    "transition-colors",
                    option.disabled
                      ? "cursor-not-allowed opacity-40"
                      : "cursor-pointer",
                    isSelected
                      ? "bg-green-50 text-green-700 dark:bg-emerald-950/50 dark:text-emerald-400"
                      : "text-slate-700 hover:bg-slate-50 dark:text-slate-200 dark:hover:bg-slate-800",
                  ].join(" ")}
                  role="option"
                  aria-selected={isSelected}
                >
                  <span className="truncate">
                    {option.label}
                  </span>

                  {isSelected && (
                    <Check
                      size={16}
                      className="ml-3 shrink-0 text-green-600 dark:text-emerald-400"
                    />
                  )}
                </button>
              );
            })
          )}
        </div>
      )}
    </div>
  );
}