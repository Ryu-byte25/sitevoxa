import { FolderPlus, UserPlus, FileUp, CheckSquare, BarChart3 } from "lucide-react";

const quickActions = [
  { id: 1, title: "New Project", icon: FolderPlus, path: "/projects" },
  { id: 2, title: "Add Worker", icon: UserPlus, path: "/workers" },
  { id: 3, title: "Upload Document", icon: FileUp, path: "/documents" },
  { id: 4, title: "Create Task", icon: CheckSquare, path: "/tasks" },
  { id: 5, title: "Generate Report", icon: BarChart3, path: "/reports" },
];

export default quickActions;
