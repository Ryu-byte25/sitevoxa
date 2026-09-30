import { forwardRef } from "react";

const Input = forwardRef(function Input({ label, hint, error, className = "", containerClassName = "", ...props }, ref) {
  return (
    <label className={`block min-w-0 ${containerClassName}`}>
      {label && <span className="mb-2 block text-sm font-semibold text-foreground">{label}</span>}
      <input
        ref={ref}
        {...props}
        className={`sitevoxa-input ${error ? "sitevoxa-input-error" : ""} ${className}`}
      />
      {(error || hint) && <span className={`mt-1.5 block text-xs ${error ? "text-red-600" : "text-muted-foreground"}`}>{error || hint}</span>}
    </label>
  );
});

export default Input;
