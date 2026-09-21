import DropdownSelect from "@/components/ui/DropdownSelect";
export default function FormSelect({
  label,
  options = [],
  value,
  onChange,
  name,
  required = false,
}) {
  return (
    <div className="space-y-2">
      <label className="flex items-center gap-1 text-sm font-semibold text-slate-700">
        {label}

        {required && (
          <span className="text-red-500">*</span>
        )}
      </label>

      <DropdownSelect
        name={name}
        value={value}
        onChange={onChange}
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
          hover:border-slate-400
          focus:border-green-500
          focus:ring-4
          focus:ring-green-100
          focus:outline-none
        "
      >
        {options.map((option) => (
          <option
            key={option.value}
            value={option.value}
          >
            {option.label}
          </option>
        ))}
      </DropdownSelect>
    </div>
  );
}