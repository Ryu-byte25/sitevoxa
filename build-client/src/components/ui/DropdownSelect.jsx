import {
  Check,
  ChevronDown,
} from "lucide-react";

import {
  Children,
  isValidElement,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";

/**
 * SiteVoxa DropdownSelect
 *
 * Drop-in replacement for native <select> elements.
 *
 * Keeps the familiar:
 *
 * event.target.value
 * event.target.name
 *
 * API so existing forms normally require no handler changes.
 */
export default function DropdownSelect({
  value = "",
  defaultValue,
  onChange,
  onBlur,
  onFocus,
  name,
  id,
  disabled = false,
  required = false,
  className = "",
  children,
  "aria-label": ariaLabel,
  placeholder = "Select...",
}) {
  const [open, setOpen] =
    useState(false);

  const containerRef =
    useRef(null);

  const triggerRef =
    useRef(null);

  /*
  |--------------------------------------------------------------------------
  | OPTIONS
  |--------------------------------------------------------------------------
  */

  const options = useMemo(() => {
    return Children.toArray(children)
      .filter(
        (child) =>
          isValidElement(child) &&
          child.type === "option"
      )
      .map((child) => ({
        value:
          child.props.value ??
          child.props.children,

        label:
          child.props.children,

        disabled:
          Boolean(
            child.props.disabled
          ),
      }));
  }, [children]);

  /*
  |--------------------------------------------------------------------------
  | CURRENT VALUE
  |--------------------------------------------------------------------------
  */

  const currentValue =
    value !== undefined &&
    value !== null
      ? value
      : defaultValue ?? "";

  const selected =
    options.find(
      (option) =>
        String(option.value) ===
        String(currentValue)
    );

  /*
  |--------------------------------------------------------------------------
  | CLOSE ON OUTSIDE CLICK / ESCAPE
  |--------------------------------------------------------------------------
  */

  useEffect(() => {
    const handleOutside = (
      event
    ) => {
      if (
        !containerRef.current?.contains(
          event.target
        )
      ) {
        setOpen(false);
      }
    };

    const handleEscape = (
      event
    ) => {
      if (
        event.key ===
        "Escape"
      ) {
        setOpen(false);

        triggerRef.current?.focus();
      }
    };

    document.addEventListener(
      "mousedown",
      handleOutside
    );

    document.addEventListener(
      "keydown",
      handleEscape
    );

    return () => {
      document.removeEventListener(
        "mousedown",
        handleOutside
      );

      document.removeEventListener(
        "keydown",
        handleEscape
      );
    };
  }, []);

  /*
  |--------------------------------------------------------------------------
  | EMIT SELECT-LIKE EVENT
  |--------------------------------------------------------------------------
  */

  const emit = (
    nextValue
  ) => {
    onChange?.({
      target: {
        name,
        id,
        value: nextValue,
        required,
      },

      currentTarget: {
        name,
        id,
        value: nextValue,
      },
    });

    setOpen(false);

    requestAnimationFrame(() => {
      triggerRef.current?.focus();
    });
  };

  /*
  |--------------------------------------------------------------------------
  | BLUR
  |--------------------------------------------------------------------------
  |
  | Only fire the consumer's onBlur when focus actually leaves the whole
  | dropdown component.
  |
  |--------------------------------------------------------------------------
  */

  const handleBlur = (
    event
  ) => {
    const nextTarget =
      event.relatedTarget;

    if (
      nextTarget &&
      containerRef.current?.contains(
        nextTarget
      )
    ) {
      return;
    }

    onBlur?.(event);
  };

  /*
  |--------------------------------------------------------------------------
  | RENDER
  |--------------------------------------------------------------------------
  */

  return (
    <div
      ref={containerRef}
      className="relative w-full"
    >
      <button
        ref={triggerRef}
        id={id}
        type="button"
        disabled={disabled}
        aria-label={ariaLabel}
        aria-haspopup="listbox"
        aria-expanded={open}
        onFocus={onFocus}
        onBlur={handleBlur}
        onClick={() =>
          setOpen(
            (current) =>
              !current
          )
        }
        className={`
          flex min-h-11 w-full
          items-center justify-between
          gap-3
          rounded-xl
          border
          border-slate-200/80
          bg-white/75
          px-3.5 py-2.5
          text-left
          text-sm
          font-medium
          text-slate-700
          shadow-sm
          backdrop-blur-xl
          transition-all
          duration-200

          hover:border-green-500/30
          hover:bg-white

          focus:border-green-500
          focus:outline-none
          focus:ring-2
          focus:ring-green-500/20

          disabled:cursor-not-allowed
          disabled:opacity-50

          dark:border-white/10
          dark:bg-slate-900/75
          dark:text-slate-200
          dark:hover:bg-slate-900
          dark:focus:border-emerald-500
          dark:focus:ring-emerald-500/20

          ${
            open
              ? "border-green-500 ring-2 ring-green-500/10 dark:border-emerald-500"
              : ""
          }

          ${className}
        `}
      >
        <span
          className={`
            min-w-0 flex-1
            truncate

            ${
              selected
                ? ""
                : "text-slate-400 dark:text-slate-500"
            }
          `}
        >
          {selected?.label ??
            placeholder}
        </span>

        <ChevronDown
          size={17}
          className={`
            shrink-0
            text-slate-400
            transition-transform
            duration-200

            dark:text-slate-500

            ${
              open
                ? "rotate-180"
                : ""
            }
          `}
        />
      </button>

      {/* Preserve normal form submission behaviour */}

      <input
        type="hidden"
        name={name}
        value={
          currentValue ?? ""
        }
        readOnly
      />

      {/* Dropdown menu */}

      {open &&
        !disabled && (
          <div
            role="listbox"
            aria-label={
              ariaLabel
            }
            className="
              absolute
              left-0
              right-0
              z-[100]
              mt-2
              max-h-64
              overflow-y-auto
              overscroll-contain
              rounded-xl
              border
              border-slate-200/80
              bg-white/95
              p-1.5
              shadow-2xl
              backdrop-blur-2xl

              dark:border-white/10
              dark:bg-slate-900/95
              dark:shadow-black/40
            "
          >
            {options.length ===
            0 ? (
              <div
                className="
                  px-3
                  py-2.5
                  text-sm
                  text-slate-500

                  dark:text-slate-400
                "
              >
                No options
                available
              </div>
            ) : (
              options.map(
                (option) => {
                  const
                    selectedOption =
                      String(
                        option.value
                      ) ===
                      String(
                        currentValue
                      );

                  return (
                    <button
                      key={String(
                        option.value
                      )}
                      type="button"
                      role="option"
                      aria-selected={
                        selectedOption
                      }
                      disabled={
                        option.disabled
                      }
                      onMouseDown={(
                        event
                      ) =>
                        event.preventDefault()
                      }
                      onClick={() => {
                        if (
                          !option.disabled
                        ) {
                          emit(
                            option.value
                          );
                        }
                      }}
                      className={`
                        flex
                        min-h-10
                        w-full
                        items-center
                        justify-between
                        gap-3
                        rounded-lg
                        px-3
                        py-2
                        text-left
                        text-sm
                        font-medium
                        transition-colors

                        ${
                          option.disabled
                            ? "cursor-not-allowed opacity-40"
                            : "cursor-pointer"
                        }

                        ${
                          selectedOption
                            ? `
                              bg-green-50
                              text-green-700

                              dark:bg-emerald-950/50
                              dark:text-emerald-400
                            `
                            : `
                              text-slate-700
                              hover:bg-slate-50

                              dark:text-slate-200
                              dark:hover:bg-slate-800
                            `
                        }
                      `}
                    >
                      <span
                        className="
                          min-w-0
                          flex-1
                          truncate
                        "
                      >
                        {
                          option.label
                        }
                      </span>

                      {selectedOption && (
                        <Check
                          size={
                            16
                          }
                          className="
                            ml-3
                            shrink-0
                            text-green-600

                            dark:text-emerald-400
                          "
                        />
                      )}
                    </button>
                  );
                }
              )
            )}
          </div>
        )}
    </div>
  );
}