export function getDashboardMetrics(projects = []) {
  const metrics = {
    totalProjects: 0,
    totalBudget: 0,

    planningBudget: 0,
    activeBudget: 0,
    completedBudget: 0,
    delayedBudget: 0,

    planningProjects: 0,
    activeProjects: 0,
    completedProjects: 0,
    delayedProjects: 0,

    averageProgress: 0,
  };

  if (!Array.isArray(projects) || projects.length === 0) {
    return metrics;
  }

  let totalProgress = 0;

  projects.forEach((project) => {
    const budget = Number(
      String(project?.budget ?? "").replace(/[^\d.-]/g, "")
    );

    const amount = Number.isFinite(budget)
      ? budget
      : 0;

    const rawProgress = Number(
      project?.progress ?? 0
    );

    const progress = Math.max(
      0,
      Math.min(
        100,
        Number.isFinite(rawProgress)
          ? rawProgress
          : 0
      )
    );

    const status = String(
      project?.status ?? ""
    )
      .trim()
      .toLowerCase()
      .replace(/[\s-]+/g, "_");

    metrics.totalProjects += 1;
    metrics.totalBudget += amount;

    totalProgress += progress;

    /*
     * Progress takes priority over status.
     *
     * A project at 100% is completed even if
     * the database status has not been updated yet.
     */
    if (
      progress >= 100 ||
      status === "completed"
    ) {
      metrics.completedProjects += 1;
      metrics.completedBudget += amount;
      return;
    }

    /*
     * Delayed / at-risk projects.
     */
    if (
      status === "delayed" ||
      status === "at_risk"
    ) {
      metrics.delayedProjects += 1;
      metrics.delayedBudget += amount;
      return;
    }

    /*
     * Planning projects.
     */
    if (
      status === "planning"
    ) {
      metrics.planningProjects += 1;
      metrics.planningBudget += amount;
      return;
    }

    /*
     * Active projects.
     *
     * Handles:
     * active
     * in_progress
     * on_track
     */
    if (
      status === "active" ||
      status === "in_progress" ||
      status === "on_track"
    ) {
      metrics.activeProjects += 1;
      metrics.activeBudget += amount;
      return;
    }

    /*
     * Unknown statuses are treated as active
     * rather than disappearing from the dashboard.
     */
    metrics.activeProjects += 1;
    metrics.activeBudget += amount;
  });

  /*
   * Average progress across every project.
   *
   * Example:
   * 20% + 40% + 80% = 140
   * 140 / 3 = 46.67
   * Dashboard shows 47%.
   */
  metrics.averageProgress =
    metrics.totalProjects === 0
      ? 0
      : Math.round(
          totalProgress /
            metrics.totalProjects
        );

  return metrics;
}