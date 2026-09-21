import { useMemo, useState } from "react";

import { useProjects } from "@/store/projectStore";

import ProjectsHeader from "@/components/projects/ProjectsHeader";
import ProjectsToolbar from "@/components/projects/ProjectsToolbar";
import ProjectsTable from "@/components/projects/ProjectsTable";
import CreateProjectModal from "@/components/projects/CreateProjectModal";
import ConfirmDialog from "@/components/ui/ConfirmDialog";

export default function Projects() {
  const {
    projects,
    loading,
    error,
    deleteProject,
  } = useProjects();

  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingProject, setEditingProject] = useState(null);
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("All");
  const [projectToDelete, setProjectToDelete] = useState(null);
  const [deleteLoading, setDeleteLoading] = useState(false);

  const filteredProjects = useMemo(() => {
    const query = search.toLowerCase().trim();

    return projects.filter((project) => {
      const matchesSearch =
        !query ||
        project.name?.toLowerCase().includes(query) ||
        project.project_code?.toLowerCase().includes(query) ||
        project.location?.toLowerCase().includes(query);

      const normalizedStatus =
        project.status?.toLowerCase() || "";

      const matchesStatus =
        statusFilter === "All" ||
        normalizedStatus === statusFilter.toLowerCase();

      return matchesSearch && matchesStatus;
    });
  }, [projects, search, statusFilter]);

  async function handleDelete() {
    if (!projectToDelete) return;

    try {
      setDeleteLoading(true);

      await deleteProject(projectToDelete);
      setProjectToDelete(null);
    } catch (err) {
      console.error("Delete project failed:", err);
      alert(err.message || "Unable to delete project.");
    } finally {
      setDeleteLoading(false);
    }
  }

  function handleEdit(project) {
    setEditingProject(project);
    setIsModalOpen(true);
  }

  function handleCloseModal() {
    setEditingProject(null);
    setIsModalOpen(false);
  }

  return (
    <>
      <div className="space-y-6">
        <ProjectsHeader
          onNewProject={() => {
            setEditingProject(null);
            setIsModalOpen(true);
          }}
        />

        <ProjectsToolbar
          search={search}
          setSearch={setSearch}
          statusFilter={statusFilter}
          setStatusFilter={setStatusFilter}
        />

        {error && (
          <div className="rounded-2xl border border-red-200 bg-red-50 px-5 py-4 text-sm text-red-700">
            {error}
          </div>
        )}

        {loading ? (
          <div className="rounded-3xl border border-slate-200 bg-white px-6 py-16 text-center shadow-sm">
            <div className="mx-auto mb-4 h-8 w-8 animate-spin rounded-full border-4 border-slate-200 border-t-green-600" />

            <p className="font-medium text-slate-700">
              Loading projects...
            </p>

            <p className="mt-1 text-sm text-slate-500">
              Retrieving your projects from SiteVoxa.
            </p>
          </div>
        ) : (
          <ProjectsTable
            projects={filteredProjects}
            onDelete={setProjectToDelete}
            onEdit={handleEdit}
          />
        )}
      </div>

      <CreateProjectModal
        open={isModalOpen}
        onClose={handleCloseModal}
        editingProject={editingProject}
      />

      <ConfirmDialog
        open={projectToDelete !== null}
        title="Delete Project"
        message="Are you sure you want to delete this project? This action cannot be undone."
        onCancel={() => setProjectToDelete(null)}
        onConfirm={handleDelete}
        loading={deleteLoading}
      />
    </>
  );
}