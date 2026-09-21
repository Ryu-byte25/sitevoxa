import {
  FolderKanban,
  CheckSquare,
  ChartNoAxesColumnIncreasing,
  Wallet,
} from "lucide-react";

import StatCard from "./StatCard";
import { useProjects } from "@/store/projectStore";

import { getDashboardMetrics } from "@/utils/dashboardMetrics";

import {
  formatCurrency,
  formatNumber,
} from "@/utils/formatNumber";

export default function StatsGrid() {
  const { projects } = useProjects();

  const metrics = getDashboardMetrics(projects);

  const stats = [
    {
      id: 1,
      title: "Active Projects",
      value: formatNumber(metrics.activeProjects),
      change: null,
      icon: FolderKanban,
      color: "green",
    },
    {
      id: 2,
      title: "Open Tasks",
      /*
       * We will connect this to the real
       * task count once the dashboard task
       * endpoint/store is wired in.
       */
      value: "—",
      change: null,
      icon: CheckSquare,
      color: "blue",
    },
    {
      id: 3,
      title: "Average Progress",
      value: `${metrics.averageProgress}%`,
      change: null,
      icon: ChartNoAxesColumnIncreasing,
      color: "amber",
    },
    {
      id: 4,
      title: "Total Budget",
      value: formatCurrency(metrics.totalBudget),
      change: null,
      icon: Wallet,
      color: "purple",
    },
  ];

  return (
    <section className="grid grid-cols-1 gap-6 sm:grid-cols-2 xl:grid-cols-4">
      {stats.map((stat) => (
        <StatCard
          key={stat.id}
          title={stat.title}
          value={stat.value}
          change={stat.change}
          icon={stat.icon}
          color={stat.color}
        />
      ))}
    </section>
  );
}