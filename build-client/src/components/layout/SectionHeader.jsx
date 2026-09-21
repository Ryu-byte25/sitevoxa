export default function SectionHeader({
  title,
  subtitle,
}) {
  return (
    <div className="mb-6">
      <h2 className="text-xl font-semibold text-slate-900">
        {title}
      </h2>

      <p className="mt-1 text-sm text-slate-500">
        {subtitle}
      </p>
    </div>
  );
}