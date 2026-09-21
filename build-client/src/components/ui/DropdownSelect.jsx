import { ChevronDown, Check } from "lucide-react";
import { Children, isValidElement, useEffect, useMemo, useRef, useState } from "react";

/**
 * Drop-in replacement for native <select> elements.
 * It keeps the familiar event API (event.target.value/name) so existing
 * forms and state handlers do not need to be rewritten just to get the
 * SiteVoxa dropdown treatment.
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
  const [open, setOpen] = useState(false);
  const ref = useRef(null);

  const options = useMemo(() => {
    return Children.toArray(children)
      .filter((child) => isValidElement(child) && child.type === "option")
      .map((child) => ({
        value: child.props.value ?? child.props.children,
        label: child.props.children,
        disabled: Boolean(child.props.disabled),
      }));
  }, [children]);

  const currentValue = value !== undefined && value !== null
    ? value
    : defaultValue ?? "";

  const selected = options.find(
    (option) => String(option.value) === String(currentValue)
  );

  useEffect(() => {
    const handleOutside = (event) => {
      if (!ref.current?.contains(event.target)) setOpen(false);
    };
    const handleEscape = (event) => {
      if (event.key === "Escape") setOpen(false);
    };
    document.addEventListener("mousedown", handleOutside);
    document.addEventListener("keydown", handleEscape);
    return () => {
      document.removeEventListener("mousedown", handleOutside);
      document.removeEventListener("keydown", handleEscape);
    };
  }, []);

  const emit = (nextValue) => {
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
  };

  return (
    <div ref={ref} className="relative w-full">
      <button
        id={id}
        type="button"
        disabled={disabled}
        aria-label={ariaLabel}
        aria-haspopup="listbox"
        aria-expanded={open}
        onFocus={onFocus}
        onBlur={onBlur}
        onClick={() => setOpen((current) => !current)}
        className={`flex min-h-11 w-full items-center justify-between gap-3 rounded-xl border border-slate-200/80 bg-white/75 px-3.5 py-2.5 text-left text-sm font-medium text-slate-700 shadow-sm backdrop-blur-xl transition-all duration-200 hover:border-green-500/30 hover:bg-white focus:outline-none focus:ring-2 focus:ring-green-500/20 dark:border-white/10 dark:bg-slate-900/75 dark:text-slate-200 dark:hover:bg-slate-900 disabled:cursor-not-allowed disabled:opacity-50 ${open ? "border-green-500 dark:border-emerald-500" : ""} ${className}`}
      >
        <span className={`truncate ${selected ? "" : "text-slate-400 dark:text-slate-500"}`}>
          {selected?.label ?? placeholder}
        </span>
        <ChevronDown size={17} className={`shrink-0 text-slate-400 transition-transform dark:text-slate-500 ${open ? "rotate-180" : ""}`} />
      </button>

      <input
        type="hidden"
        name={name}
        value={currentValue ?? ""}
        required={required}
        readOnly
      />

      {open && !disabled && (
        <div
          role="listbox"
          className="absolute left-0 right-0 z-[70] mt-2 max-h-64 overflow-y-auto rounded-xl border border-slate-200/80 bg-white/90 p-1.5 shadow-2xl backdrop-blur-2xl dark:border-white/10 dark:bg-slate-900/95 dark:shadow-black/40"
        >
          {options.length === 0 ? (
            <div className="px-3 py-2.5 text-sm text-muted-foreground">No options available</div>
          ) : options.map((option) => {
            const selectedOption = String(option.value) === String(currentValue);
            return (
              <button
                key={String(option.value)}
                type="button"
                role="option"
                aria-selected={selectedOption}
                disabled={option.disabled}
                onMouseDown={(event) => event.preventDefault()}
                onClick={() => !option.disabled && emit(option.value)}
                className={`flex min-h-10 w-full items-center justify-between rounded-lg px-3 py-2 text-left text-sm font-medium transition-colors ${option.disabled ? "cursor-not-allowed opacity-40" : "cursor-pointer"} ${selectedOption ? "bg-green-50 text-green-700 dark:bg-emerald-950/50 dark:text-emerald-400" : "text-slate-700 hover:bg-slate-50 dark:text-slate-200 dark:hover:bg-slate-800"}`}
              >
                <span className="truncate">{option.label}</span>
                {selectedOption && <Check size={16} className="ml-3 shrink-0 text-green-600 dark:text-emerald-400" />}
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
}
