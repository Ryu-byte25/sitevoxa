
import {
  FolderKanban,
  Wallet,
  Gauge,
  CircleCheckBig,
} from "lucide-react";

import KPICard from "./KPICard";
import { useProjects } from "@/store/projectStore";
import { getDashboardMetrics } from "@/utils/dashboardMetrics";
import {
  formatCurrency,
  formatNumber,
} from "@/utils/formatNumber";

export default function KPIStrip() {
  const { projects } = useProjects();

  const metrics = getDashboardMetrics(projects);

  const completionRate =
    metrics.totalProjects === 0
      ? 0
      : Math.round(
          (metrics.completedProjects /
            metrics.totalProjects) *
            100
        );

  const cards = [
    {
      title: "Active Projects",
      value: formatNumber(metrics.totalProjects),
      subtitle: "Currently managed",
      icon: FolderKanban,
      color: "green",
      trend: "up",
    },
    {
      title: "Total Budget",
      value: formatCurrency(metrics.totalBudget),
      subtitle: "Across all projects",
      icon: Wallet,
      color: "purple",
      trend: "up",
    },
    {
      title: "Average Progress",
      value: `${metrics.averageProgress}%`,
      subtitle:
        metrics.averageProgress >= 70
          ? "On schedule"
          : "Needs attention",
      icon: Gauge,
      color:
        metrics.averageProgress >= 70
          ? "green"
          : "amber",
      trend: "up",
    },
    {
      title: "Completion Rate",
      value: `${completionRate}%`,
      subtitle:
        completionRate >= 50
          ? "Excellent pace"
          : "Room to improve",
      icon: CircleCheckBig,
      color:
        completionRate >= 50
          ? "blue"
          : "amber",
      trend:
        completionRate >= 50
          ? "up"
          : "down",
    },
  ];

  return (
    <section className="grid gap-6 md:grid-cols-2 xl:grid-cols-4">
      {cards.map((card) => (
        <KPICard
          key={card.title}
          {...card}
        />
      ))}
    </section>
  );
}
