export default function StatusBadge({ status }) {
  const statusConfig = {
    planning: {
      label: "Planning",
      className: "bg-blue-50 text-blue-700",
    },

    active: {
      label: "In Progress",
      className: "bg-green-50 text-green-700",
    },

    on_hold: {
      label: "Delayed",
      className: "bg-orange-50 text-orange-700",
    },

    completed: {
      label: "Completed",
      className: "bg-purple-50 text-purple-700",
    },

    cancelled: {
      label: "Cancelled",
      className: "bg-red-50 text-red-700",
    },
  };

  const config =
    statusConfig[status] || {
      label: status || "Unknown",
      className: "bg-slate-100 text-slate-600",
    };

  return (
    <span
      className={`inline-flex rounded-full px-3 py-1 text-xs font-semibold ${config.className}`}
    >
      {config.label}
    </span>
  );
}