export default function EmptyState({
  title,
  description,
  action,
}) {
  return (
    <div className="rounded-3xl border-2 border-dashed border-slate-300 bg-white p-12 text-center">
      <h3 className="text-2xl font-semibold text-slate-900">
        {title}
      </h3>

      <p className="mx-auto mt-3 max-w-md text-slate-500">
        {description}
      </p>

      {action && (
        <div className="mt-8">
          {action}
        </div>
      )}
    </div>
  );
}