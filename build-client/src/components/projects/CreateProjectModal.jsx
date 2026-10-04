import { X } from "lucide-react";
import ProjectForm from "./ProjectForm";

export default function CreateProjectModal({ open, onClose, editingProject, onProjectUpdated }) {
  if (!open) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center bg-slate-950/55 backdrop-blur-sm sm:items-center sm:p-4 lg:p-6">
      <div className="flex max-h-[96dvh] w-full flex-col overflow-hidden rounded-t-[1.75rem] border border-slate-200/80 bg-white shadow-2xl dark:border-slate-800 dark:bg-slate-950 sm:max-h-[92dvh] sm:max-w-5xl sm:rounded-[1.75rem]">
        <div className="flex shrink-0 items-start justify-between gap-4 border-b border-slate-200 bg-white px-5 py-5 dark:border-slate-800 dark:bg-slate-950 sm:px-7 sm:py-6 lg:px-8">
          <div className="min-w-0">
            <p className="mb-1 text-xs font-bold uppercase tracking-[0.18em] text-emerald-600 dark:text-emerald-400">
              Projects
            </p>
            <h2 className="truncate text-xl font-bold tracking-tight text-slate-950 dark:text-white sm:text-2xl">
              {editingProject ? "Edit Project" : "Create New Project"}
            </h2>
            <p className="mt-1.5 max-w-2xl text-sm leading-6 text-slate-500 dark:text-slate-400">
              {editingProject
                ? "Update the project details, assignments and schedule."
                : "Set up the project details, client, manager, budget and schedule."}
            </p>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close project form"
            className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-slate-200 bg-white text-slate-500 shadow-sm transition hover:bg-slate-50 hover:text-slate-900 focus:outline-none focus:ring-4 focus:ring-emerald-500/10 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-400 dark:hover:bg-slate-800 dark:hover:text-white"
          >
            <X size={19} />
          </button>
        </div>

        <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain px-4 py-5 sm:px-7 sm:py-7 lg:px-8">
          <ProjectForm onCancel={onClose} editingProject={editingProject} onProjectUpdated={onProjectUpdated} />
        </div>
      </div>
    </div>
  );
}
