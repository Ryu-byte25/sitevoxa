import { Bell } from "lucide-react";

export default function PageHeader({
  title,
  subtitle,
  action,
}) {
  return (
    <div className="flex flex-col gap-6 lg:flex-row lg:items-center lg:justify-between">
      <div>
        <h1 className="text-3xl font-bold text-foreground">
          {title}
        </h1>

        <p className="mt-2 text-muted-foreground">
          {subtitle}
        </p>
      </div>

      <div className="flex items-center gap-4">
        <button className="relative flex h-12 w-12 items-center justify-center rounded-2xl border border-border bg-card shadow-sm transition hover:bg-accent">
          <Bell size={20} />

          <span className="absolute right-3 top-3 h-2 w-2 rounded-full bg-red-500"></span>
        </button>

        {action}
      </div>
    </div>
  );
}