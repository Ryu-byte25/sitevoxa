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
    <div className="space-y-2">
      <label className="flex items-center gap-1 text-sm font-semibold text-slate-700">
        {label}

        {required && (
          <span className="text-red-500">*</span>
        )}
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
        className="
          h-12
          w-full
          rounded-2xl
          border
          border-slate-300
          bg-white
          px-4
          text-slate-900
          shadow-sm
          transition-all
          duration-200
          placeholder:text-slate-400
          hover:border-slate-400
          focus:border-green-500
          focus:ring-4
          focus:ring-green-100
          focus:outline-none
          disabled:cursor-not-allowed
          disabled:bg-slate-100
          disabled:text-slate-500
        "
      />
    </div>
  );
}