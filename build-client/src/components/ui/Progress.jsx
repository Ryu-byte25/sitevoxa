export default function Progress({
  value = 0,
  className = "",
  indicatorClassName = "bg-green-600",
  showLabel = false,
}) {
  const safeValue = Math.max(0, Math.min(100, Number(value) || 0));

  return (
    <div className={className}>
      {showLabel && (
        <div className="mb-2 flex justify-between text-xs font-semibold text-slate-500">
          <span>Progress</span>
          <span>{safeValue}%</span>
        </div>
      )}

      <div
        className="h-2.5 w-full overflow-hidden rounded-full bg-slate-100 dark:bg-slate-800"
        role="progressbar"
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={safeValue}
      >
        <div
          className={`h-full rounded-full transition-[width] duration-500 ${indicatorClassName}`}
          style={{ width: `${safeValue}%` }}
        />
      </div>
    </div>
  );
}