import { Plus } from "lucide-react";
import Button from "@/components/ui/Button";
import PageHeader from "@/components/layout/PageHeader";

export default function DashboardHeader({
  onNewProject,
}) {
  return (
    <PageHeader
      title="Good Morning, Emmanuel 👋"
      subtitle="Welcome back to SiteVoxa. Here's what's happening across your construction projects today."
      action={
        <Button
          leftIcon={<Plus size={18} />}
          size="lg"
          onClick={onNewProject}
        >
          New Project
        </Button>
      }
    />
  );
}