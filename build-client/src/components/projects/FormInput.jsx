export default function FormInput({
  label,
  type = "text",
  placeholder = "",
  value,
  onChange,
  name,
  required = false,
  min,
  max,
  step,
  disabled = false,
  readOnly = false,
}) {
  return (
    <div className="min-w-0 space-y-2">
      <label className="flex items-center gap-1 text-sm font-semibold text-slate-700 dark:text-slate-200">
        {label}
        {required && <span className="text-red-500">*</span>}
      </label>

      <input
        type={type}
        name={name}
        value={value}
        onChange={onChange}
        placeholder={placeholder}
        required={required}
        min={min}
        max={max}
        step={step}
        disabled={disabled}
        readOnly={readOnly}
        className="h-11 w-full min-w-0 rounded-xl border border-slate-300 bg-white px-3.5 text-sm text-slate-900 shadow-sm outline-none transition placeholder:text-slate-400 hover:border-slate-400 focus:border-emerald-500 focus:ring-4 focus:ring-emerald-500/10 disabled:cursor-not-allowed disabled:bg-slate-100 disabled:text-slate-500 sm:h-12 sm:px-4 dark:border-slate-700 dark:bg-slate-900 dark:text-white dark:placeholder:text-slate-500 dark:hover:border-slate-600 dark:focus:border-emerald-500 dark:disabled:bg-slate-800"
      />
    </div>
  );
}
