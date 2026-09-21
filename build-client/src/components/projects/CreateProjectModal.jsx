import { X } from "lucide-react";
import ProjectForm from "./ProjectForm";

export default function CreateProjectModal({
  open,
  onClose,
  editingProject,
}) {
  if (!open) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 p-6 backdrop-blur-sm">
      <div className="flex h-[90vh] w-full max-w-5xl flex-col overflow-hidden rounded-3xl bg-white shadow-2xl">
        {/* Header */}
        <div className="sticky top-0 z-10 flex items-center justify-between border-b border-slate-200 bg-white px-8 py-6">
          <div>
            <h2 className="text-3xl font-bold text-slate-900">
              {editingProject ? "Edit Project" : "Create New Project"}
            </h2>

            <p className="mt-2 text-base text-slate-500">
              {editingProject
                ? "Update your project information."
                : "Create a new construction project."}
            </p>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="flex h-11 w-11 items-center justify-center rounded-xl transition hover:bg-slate-100"
          >
            <X size={22} />
          </button>
        </div>

        {/* Form */}
        <div className="flex-1 overflow-y-auto px-8 py-8">
          <ProjectForm
            onCancel={onClose}
            editingProject={editingProject}
          />
        </div>
      </div>
    </div>
  );
}