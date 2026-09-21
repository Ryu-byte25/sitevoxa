import { Loader2 } from "lucide-react";

const variants = {
  primary:
    "bg-green-600 hover:bg-green-700 text-white shadow-sm",
  secondary:
    "bg-slate-800 hover:bg-slate-700 text-white",
  outline:
    "border border-slate-300 bg-white hover:bg-slate-100 text-slate-900",
  ghost:
    "hover:bg-slate-100 text-slate-700",
  danger:
    "bg-red-600 hover:bg-red-700 text-white",
  success:
    "bg-emerald-600 hover:bg-emerald-700 text-white",
};

const sizes = {
  sm: "h-9 px-3 text-sm",
  md: "h-11 px-5 text-sm",
  lg: "h-12 px-6 text-base",
};

export default function Button({
  children,
  variant = "primary",
  size = "md",
  loading = false,
  disabled = false,
  leftIcon,
  rightIcon,
  fullWidth = false,
  className = "",
  type = "button",
  ...props
}) {
  return (
    <button
      type={type}
      disabled={disabled || loading}
      className={`
        inline-flex items-center justify-center gap-2
        rounded-xl font-medium
        transition-all duration-200
        focus:outline-none focus:ring-2 focus:ring-green-500
        disabled:opacity-50 disabled:cursor-not-allowed
        ${variants[variant]}
        ${sizes[size]}
        ${fullWidth ? "w-full" : ""}
        ${className}
      `}
      {...props}
    >
      {loading ? (
        <Loader2 className="h-4 w-4 animate-spin" />
      ) : (
        leftIcon
      )}

      {children}

      {!loading && rightIcon}
    </button>
  );
}