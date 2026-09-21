
import {
  Pencil,
  Trash2,
  FolderKanban,
} from "lucide-react";
import { useNavigate } from "react-router-dom";

import StatusBadge from "./StatusBadge";

function getProgress(value) {
  const number = Number(value);

  if (!Number.isFinite(number)) {
    return 0;
  }

  return Math.max(0, Math.min(100, number));
}

function getClientName(project) {
  return (
    project.clientName ||
    project.client_name ||
    project.client ||
    "—"
  );
}

function getManagerName(project) {
  return (
    project.managerName ||
    project.manager_name ||
    project.manager ||
    "—"
  );
}

function getDueDate(project) {
  return (
    project.expectedEndDate ||
    project.expected_end_date ||
    project.endDate ||
    project.due ||
    "—"
  );
}

function formatDate(value) {
  if (!value || value === "—") {
    return "—";
  }

  const date = new Date(value);

  if (Number.isNaN(date.getTime())) {
    return String(value).slice(0, 10);
  }

  return date.toLocaleDateString("en-NG", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
}

function formatBudget(value) {
  const budget = Number(value);

  if (!Number.isFinite(budget)) {
    return "₦0";
  }

  return `₦${budget.toLocaleString("en-NG", {
    maximumFractionDigits: 0,
  })}`;
}

export default function ProjectRow({
  project,
  onDelete,
  onEdit,
}) {
  const navigate = useNavigate();

  const progress = getProgress(project?.progress);
  const clientName = getClientName(project);
  const managerName = getManagerName(project);
  const dueDate = getDueDate(project);

  function openProject() {
    if (!project?.id) {
      return;
    }

    navigate(`/projects/${project.id}`);
  }

  function handleEdit(event) {
    event.stopPropagation();
    onEdit(project);
  }

  function handleDelete(event) {
    event.stopPropagation();
    onDelete(project.id);
  }

  return (
    <tr
      onClick={openProject}
      className="cursor-pointer border-b border-slate-100 transition-all duration-200 hover:bg-slate-50"
    >
      {/* PROJECT */}
      <td className="px-6 py-5">
        <div className="flex items-center gap-4">
          <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-green-100">
            <FolderKanban
              size={20}
              className="text-green-700"
            />
          </div>

          <div className="min-w-0">
            <h3 className="truncate font-semibold text-slate-900">
              {project.name || "Unnamed Project"}
            </h3>

            <p className="mt-1 text-sm text-slate-500">
              {project.projectCode ||
                project.project_code ||
                "Construction Project"}
            </p>
          </div>
        </div>
      </td>

      {/* CLIENT */}
      <td className="px-6 py-5 text-slate-600">
        {clientName}
      </td>

      {/* MANAGER */}
      <td className="px-6 py-5 text-slate-600">
        {managerName}
      </td>

      {/* PROGRESS */}
      <td className="px-6 py-5">
        <div className="w-36">
          <div className="mb-2 flex items-center justify-between text-xs">
            <span className="font-medium text-slate-500">
              Progress
            </span>

            <span className="font-semibold text-slate-700">
              {progress}%
            </span>
          </div>

          <div
            className="h-2.5 w-full overflow-hidden rounded-full bg-slate-200"
            aria-label={`Project progress: ${progress}%`}
          >
            <div
              className="h-full rounded-full bg-green-600 transition-all duration-700 ease-out"
              style={{
                width: `${progress}%`,
              }}
            />
          </div>
        </div>
      </td>

      {/* BUDGET */}
      <td className="px-6 py-5 font-medium text-slate-700">
        {formatBudget(project?.budget)}
      </td>

      {/* STATUS */}
      <td className="px-6 py-5">
        <StatusBadge status={project?.status} />
      </td>

      {/* DUE DATE */}
      <td className="px-6 py-5 text-slate-600">
        {formatDate(dueDate)}
      </td>

      {/* ACTIONS */}
      <td className="px-6 py-5">
        <div className="flex justify-center gap-2">
          <button
            type="button"
            onClick={handleEdit}
            aria-label={`Edit ${project.name || "project"}`}
            className="rounded-xl p-2 text-blue-600 transition hover:bg-blue-50"
          >
            <Pencil size={18} />
          </button>

          <button
            type="button"
            onClick={handleDelete}
            aria-label={`Delete ${project.name || "project"}`}
            className="rounded-xl p-2 text-red-600 transition hover:bg-red-50"
          >
            <Trash2 size={18} />
          </button>
        </div>
      </td>
    </tr>
  );
}
