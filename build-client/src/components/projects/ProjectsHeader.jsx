import Button from "@/components/ui/Button";
import { Plus } from "lucide-react";

export default function ProjectsHeader({
  onNewProject,
}) {
  return (
    <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
      <div>
        <h1 className="text-3xl font-bold text-slate-900">
          Projects
        </h1>

        <p className="mt-1 text-slate-500">
          Manage all construction projects from one place.
        </p>
      </div>

      <Button
        variant="primary"
        leftIcon={<Plus size={18} />}
        onClick={onNewProject}
      >
        New Project
      </Button>
    </div>
  );
}