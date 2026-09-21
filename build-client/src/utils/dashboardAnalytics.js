export function getDashboardAnalytics(projects) {
  const totalProjects = projects.length;

  const completed = projects.filter(
    (p) => p.progress >= 100
  ).length;

  const planning = projects.filter(
    (p) => p.status === "Planning"
  ).length;

  const active = projects.filter(
    (p) =>
      p.status === "On Track" ||
      p.status === "In Progress"
  ).length;

  const delayed = projects.filter(
    (p) =>
      p.status === "Delayed" ||
      p.status === "At Risk"
  ).length;

  const averageProgress =
    totalProjects === 0
      ? 0
      : Math.round(
          projects.reduce(
            (sum, project) => sum + project.progress,
            0
          ) / totalProjects
        );

  return {
    totalProjects,
    completed,
    planning,
    active,
    delayed,
    averageProgress,
  };
}