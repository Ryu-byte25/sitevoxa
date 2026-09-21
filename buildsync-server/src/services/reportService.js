import pool from "../config/database.js";

const VALID_REPORT_TYPES = new Set([
  "project_summary",
  "financial",
  "task_progress",
  "team",
  "activity",
  "custom",
]);

const REPORT_TYPE_LABELS = {
  project_summary: "Project Summary",
  financial: "Financial Report",
  task_progress: "Task Progress",
  team: "Team Report",
  activity: "Activity Report",
  custom: "Custom Report",
};

function createHttpError(message, statusCode = 500) {
  const error = new Error(message);
  error.statusCode = statusCode;
  return error;
}

function normalizeNumber(value) {
  const number = Number(value);

  if (!Number.isFinite(number)) {
    return 0;
  }

  return number;
}

function roundNumber(value, decimals = 2) {
  const number = normalizeNumber(value);
  const factor = 10 ** decimals;

  return Math.round(number * factor) / factor;
}

function calculatePercentage(value, total) {
  const numerator = normalizeNumber(value);
  const denominator = normalizeNumber(total);

  if (denominator <= 0) {
    return 0;
  }

  return roundNumber((numerator / denominator) * 100);
}

function formatMoney(value) {
  return roundNumber(value, 2);
}

function normalizeProject(project) {
  if (!project) {
    return null;
  }

  return {
    id: project.id,
    companyId: project.company_id,
    name: project.name,
    projectCode: project.project_code,
    budget: formatMoney(project.budget),
    status: project.status,
    startDate: project.start_date,
    location: project.location,
    description: project.description,
  };
}

function normalizeSnapshot(snapshot) {
  if (!snapshot) {
    return null;
  }

  return {
    id: snapshot.id,
    companyId: snapshot.company_id,
    projectId: snapshot.project_id,
    generatedBy: snapshot.generated_by,
    reportType: snapshot.report_type,
    reportTypeLabel:
      REPORT_TYPE_LABELS[snapshot.report_type] ||
      snapshot.report_type,
    title: snapshot.title,
    reportData: snapshot.report_data,
    createdAt: snapshot.created_at,
    updatedAt: snapshot.updated_at,
  };
}

/**
 * Verify that a project belongs to the authenticated user's company.
 *
 * The projects table does not contain end_date or priority,
 * so neither column is selected here.
 */
async function verifyProject(projectId, companyId) {
  if (!projectId) {
    throw createHttpError(
      "Project ID is required.",
      400
    );
  }

  if (!companyId) {
    throw createHttpError(
      "Company ID is required.",
      400
    );
  }

  const result = await pool.query(
    `
    SELECT
      id,
      company_id,
      name,
      project_code,
      budget,
      status,
      start_date,
      location,
      description
    FROM projects
    WHERE id = $1
      AND company_id = $2
    LIMIT 1
    `,
    [projectId, companyId]
  );

  if (!result.rows[0]) {
    throw createHttpError(
      "Project not found.",
      404
    );
  }

  return result.rows[0];
}

/**
 * Company Overview Report
 */
export async function getCompanyOverviewReport(companyId) {
  if (!companyId) {
    throw createHttpError(
      "Company ID is required.",
      400
    );
  }

  const [
    projectResult,
    taskResult,
    financialResult,
    teamResult,
  ] = await Promise.all([
    /**
     * Project statistics
     */
    pool.query(
      `
      SELECT
        COUNT(*)::int AS total_projects,

        COUNT(*) FILTER (
          WHERE p.status = 'active'
        )::int AS active_projects,

        COUNT(*) FILTER (
          WHERE p.status = 'completed'
        )::int AS completed_projects,

        COUNT(*) FILTER (
          WHERE p.status = 'planning'
        )::int AS planning_projects

      FROM projects p

      WHERE p.company_id = $1
      `,
      [companyId]
    ),

    /**
     * Task statistics
     */
    pool.query(
      `
      SELECT
        COUNT(*)::int AS total_tasks,

        COUNT(*) FILTER (
          WHERE t.status = 'todo'
        )::int AS todo_tasks,

        COUNT(*) FILTER (
          WHERE t.status = 'in_progress'
        )::int AS in_progress_tasks,

        COUNT(*) FILTER (
          WHERE t.status = 'blocked'
        )::int AS blocked_tasks,

        COUNT(*) FILTER (
          WHERE t.status = 'completed'
        )::int AS completed_tasks,

        COUNT(*) FILTER (
          WHERE t.due_date < CURRENT_DATE
            AND t.status NOT IN (
              'completed',
              'cancelled'
            )
        )::int AS overdue_tasks,

        COALESCE(
          ROUND(AVG(t.progress), 2),
          0
        ) AS average_progress

      FROM tasks t

      INNER JOIN projects p
        ON p.id = t.project_id

      WHERE p.company_id = $1
      `,
      [companyId]
    ),

    /**
     * Company financial statistics
     */
    pool.query(
      `
      SELECT
        COALESCE(
          (
            SELECT SUM(
              COALESCE(p.budget, 0)
            )
            FROM projects p
            WHERE p.company_id = $1
          ),
          0
        ) AS total_budget,

        COALESCE(
          (
            SELECT SUM(
              COALESCE(e.amount, 0)
            )
            FROM expenses e

            INNER JOIN projects ep
              ON ep.id = e.project_id

            WHERE ep.company_id = $1
          ),
          0
        ) AS total_spent,

        (
          SELECT COUNT(*)::int
          FROM expenses e

          INNER JOIN projects ep
            ON ep.id = e.project_id

          WHERE ep.company_id = $1
        ) AS expense_count
      `,
      [companyId]
    ),

    /**
     * Company team statistics
     *
     * company_members does NOT have a status column.
     * A membership is represented by the existence
     * of a company_members row.
     */
    pool.query(
      `
      SELECT
        COUNT(DISTINCT cm.user_id)::int AS total_members

      FROM company_members cm

      WHERE cm.company_id = $1
      `,
      [companyId]
    ),
  ]);

  const projects = projectResult.rows[0] || {};
  const tasks = taskResult.rows[0] || {};
  const financial = financialResult.rows[0] || {};
  const team = teamResult.rows[0] || {};

  const totalBudget = normalizeNumber(
    financial.total_budget
  );

  const totalSpent = normalizeNumber(
    financial.total_spent
  );

  const remainingBudget = Math.max(
    totalBudget - totalSpent,
    0
  );

  return {
    generatedAt: new Date().toISOString(),

    projects: {
      total: normalizeNumber(
        projects.total_projects
      ),

      active: normalizeNumber(
        projects.active_projects
      ),

      completed: normalizeNumber(
        projects.completed_projects
      ),

      planning: normalizeNumber(
        projects.planning_projects
      ),
    },

    tasks: {
      total: normalizeNumber(
        tasks.total_tasks
      ),

      todo: normalizeNumber(
        tasks.todo_tasks
      ),

      inProgress: normalizeNumber(
        tasks.in_progress_tasks
      ),

      blocked: normalizeNumber(
        tasks.blocked_tasks
      ),

      completed: normalizeNumber(
        tasks.completed_tasks
      ),

      overdue: normalizeNumber(
        tasks.overdue_tasks
      ),

      averageProgress: roundNumber(
        tasks.average_progress
      ),
    },

    financial: {
      totalBudget: formatMoney(
        totalBudget
      ),

      totalSpent: formatMoney(
        totalSpent
      ),

      remainingBudget: formatMoney(
        remainingBudget
      ),

      expenseCount: normalizeNumber(
        financial.expense_count
      ),

      budgetUtilization:
        calculatePercentage(
          totalSpent,
          totalBudget
        ),
    },

    team: {
      totalMembers: normalizeNumber(
        team.total_members
      ),
    },
  };
}

/**
 * Project Summary Report
 */
export async function getProjectSummaryReport(
  projectId,
  companyId
) {
  const project = await verifyProject(
    projectId,
    companyId
  );

  const [
    taskResult,
    expenseResult,
    teamResult,
    eventResult,
  ] = await Promise.all([
    /**
     * Task summary
     */
    pool.query(
      `
      SELECT
        COUNT(*)::int AS total_tasks,

        COUNT(*) FILTER (
          WHERE t.status = 'todo'
        )::int AS todo_tasks,

        COUNT(*) FILTER (
          WHERE t.status = 'in_progress'
        )::int AS in_progress_tasks,

        COUNT(*) FILTER (
          WHERE t.status = 'blocked'
        )::int AS blocked_tasks,

        COUNT(*) FILTER (
          WHERE t.status = 'completed'
        )::int AS completed_tasks,

        COUNT(*) FILTER (
          WHERE t.due_date < CURRENT_DATE
            AND t.status NOT IN (
              'completed',
              'cancelled'
            )
        )::int AS overdue_tasks,

        COALESCE(
          ROUND(AVG(t.progress), 2),
          0
        ) AS average_progress

      FROM tasks t

      WHERE t.project_id = $1
      `,
      [projectId]
    ),

    /**
     * Expense summary
     */
    pool.query(
      `
      SELECT
        COUNT(*)::int AS expense_count,

        COALESCE(
          SUM(COALESCE(e.amount, 0)),
          0
        ) AS total_spent

      FROM expenses e

      WHERE e.project_id = $1
      `,
      [projectId]
    ),

    /**
     * Project team size
     */
    pool.query(
      `
      SELECT
        COUNT(*)::int AS team_members

      FROM project_members pm

      WHERE pm.project_id = $1
      `,
      [projectId]
    ),

    /**
     * Upcoming calendar events
     */
    pool.query(
      `
      SELECT
        COUNT(*)::int AS upcoming_events

      FROM calendar_events

      WHERE project_id = $1
        AND status = 'scheduled'
        AND start_at >= NOW()
      `,
      [projectId]
    ),
  ]);

  const tasks = taskResult.rows[0] || {};
  const expenses = expenseResult.rows[0] || {};
  const team = teamResult.rows[0] || {};
  const events = eventResult.rows[0] || {};

  const budget = normalizeNumber(
    project.budget
  );

  const spent = normalizeNumber(
    expenses.total_spent
  );

  const remaining = Math.max(
    budget - spent,
    0
  );

  return {
    generatedAt: new Date().toISOString(),

    project: normalizeProject(project),

    summary: {
      budget: formatMoney(budget),

      spent: formatMoney(spent),

      remaining: formatMoney(
        remaining
      ),

      budgetUtilization:
        calculatePercentage(
          spent,
          budget
        ),

      taskProgress: roundNumber(
        tasks.average_progress
      ),

      teamMembers: normalizeNumber(
        team.team_members
      ),

      upcomingEvents: normalizeNumber(
        events.upcoming_events
      ),
    },

    tasks: {
      total: normalizeNumber(
        tasks.total_tasks
      ),

      todo: normalizeNumber(
        tasks.todo_tasks
      ),

      inProgress: normalizeNumber(
        tasks.in_progress_tasks
      ),

      blocked: normalizeNumber(
        tasks.blocked_tasks
      ),

      completed: normalizeNumber(
        tasks.completed_tasks
      ),

      overdue: normalizeNumber(
        tasks.overdue_tasks
      ),

      averageProgress: roundNumber(
        tasks.average_progress
      ),
    },

    expenses: {
      count: normalizeNumber(
        expenses.expense_count
      ),

      total: formatMoney(spent),
    },
  };
}

/**
 * Financial Report
 */
export async function getFinancialReport(
  projectId,
  companyId
) {
  const project = await verifyProject(
    projectId,
    companyId
  );

  const [
    expenseSummaryResult,
    categoryResult,
    monthlyResult,
  ] = await Promise.all([
    /**
     * Overall expense statistics
     */
    pool.query(
      `
      SELECT
        COUNT(*)::int AS expense_count,

        COALESCE(
          SUM(COALESCE(e.amount, 0)),
          0
        ) AS total_spent,

        COALESCE(
          AVG(COALESCE(e.amount, 0)),
          0
        ) AS average_expense,

        COALESCE(
          MAX(COALESCE(e.amount, 0)),
          0
        ) AS largest_expense

      FROM expenses e

      WHERE e.project_id = $1
      `,
      [projectId]
    ),

    /**
     * Expenses grouped by category
     */
    pool.query(
      `
      SELECT
        COALESCE(
          e.category,
          'Uncategorized'
        ) AS category,

        COUNT(*)::int AS expense_count,

        COALESCE(
          SUM(COALESCE(e.amount, 0)),
          0
        ) AS total_amount

      FROM expenses e

      WHERE e.project_id = $1

      GROUP BY
        COALESCE(
          e.category,
          'Uncategorized'
        )

      ORDER BY total_amount DESC
      `,
      [projectId]
    ),

    /**
     * Expenses grouped by month
     */
    pool.query(
      `
      SELECT
        DATE_TRUNC(
          'month',
          e.expense_date
        ) AS month,

        COALESCE(
          SUM(COALESCE(e.amount, 0)),
          0
        ) AS total_amount,

        COUNT(*)::int AS expense_count

      FROM expenses e

      WHERE e.project_id = $1

      GROUP BY
        DATE_TRUNC(
          'month',
          e.expense_date
        )

      ORDER BY month ASC
      `,
      [projectId]
    ),
  ]);

  const summary =
    expenseSummaryResult.rows[0] || {};

  const budget = normalizeNumber(
    project.budget
  );

  const spent = normalizeNumber(
    summary.total_spent
  );

  const remaining = Math.max(
    budget - spent,
    0
  );

  return {
    generatedAt: new Date().toISOString(),

    project: normalizeProject(project),

    summary: {
      budget: formatMoney(budget),

      totalSpent: formatMoney(
        spent
      ),

      remainingBudget:
        formatMoney(remaining),

      budgetUtilization:
        calculatePercentage(
          spent,
          budget
        ),

      expenseCount:
        normalizeNumber(
          summary.expense_count
        ),

      averageExpense:
        formatMoney(
          summary.average_expense
        ),

      largestExpense:
        formatMoney(
          summary.largest_expense
        ),
    },

    categories:
      categoryResult.rows.map(
        (row) => ({
          category: row.category,

          expenseCount:
            normalizeNumber(
              row.expense_count
            ),

          totalAmount:
            formatMoney(
              row.total_amount
            ),

          percentage:
            calculatePercentage(
              row.total_amount,
              spent
            ),
        })
      ),

    monthly:
      monthlyResult.rows.map(
        (row) => ({
          month: row.month,

          expenseCount:
            normalizeNumber(
              row.expense_count
            ),

          totalAmount:
            formatMoney(
              row.total_amount
            ),
        })
      ),
  };
}

/**
 * Task Progress Report
 */
export async function getTaskProgressReport(
  projectId,
  companyId
) {
  const project = await verifyProject(
    projectId,
    companyId
  );

  const [
    statusResult,
    priorityResult,
    progressResult,
    overdueResult,
  ] = await Promise.all([
    /**
     * Task status distribution
     */
    pool.query(
      `
      SELECT
        COUNT(*)::int AS total,

        COUNT(*) FILTER (
          WHERE t.status = 'todo'
        )::int AS todo,

        COUNT(*) FILTER (
          WHERE t.status = 'in_progress'
        )::int AS in_progress,

        COUNT(*) FILTER (
          WHERE t.status = 'blocked'
        )::int AS blocked,

        COUNT(*) FILTER (
          WHERE t.status = 'completed'
        )::int AS completed,

        COUNT(*) FILTER (
          WHERE t.status = 'cancelled'
        )::int AS cancelled

      FROM tasks t

      WHERE t.project_id = $1
      `,
      [projectId]
    ),

    /**
     * Task priority distribution
     */
    pool.query(
      `
      SELECT
        t.priority,
        COUNT(*)::int AS count

      FROM tasks t

      WHERE t.project_id = $1

      GROUP BY t.priority

      ORDER BY count DESC
      `,
      [projectId]
    ),

    /**
     * Task progress statistics
     */
    pool.query(
      `
      SELECT
        COALESCE(
          ROUND(AVG(t.progress), 2),
          0
        ) AS average_progress,

        COALESCE(
          MIN(t.progress),
          0
        ) AS minimum_progress,

        COALESCE(
          MAX(t.progress),
          0
        ) AS maximum_progress

      FROM tasks t

      WHERE t.project_id = $1
      `,
      [projectId]
    ),

    /**
     * Overdue tasks
     */
    pool.query(
      `
      SELECT
        COUNT(*)::int AS overdue

      FROM tasks t

      WHERE t.project_id = $1
        AND t.due_date < CURRENT_DATE
        AND t.status NOT IN (
          'completed',
          'cancelled'
        )
      `,
      [projectId]
    ),
  ]);

  const status =
    statusResult.rows[0] || {};

  const progress =
    progressResult.rows[0] || {};

  const overdue =
    overdueResult.rows[0] || {};

  const totalTasks = normalizeNumber(
    status.total
  );

  return {
    generatedAt: new Date().toISOString(),

    project: normalizeProject(project),

    summary: {
      totalTasks,

      completedTasks:
        normalizeNumber(
          status.completed
        ),

      activeTasks:
        normalizeNumber(
          status.in_progress
        ) +
        normalizeNumber(
          status.todo
        ),

      blockedTasks:
        normalizeNumber(
          status.blocked
        ),

      cancelledTasks:
        normalizeNumber(
          status.cancelled
        ),

      overdueTasks:
        normalizeNumber(
          overdue.overdue
        ),

      completionRate:
        calculatePercentage(
          status.completed,
          totalTasks
        ),

      averageProgress:
        roundNumber(
          progress.average_progress
        ),
    },

    statuses: {
      todo:
        normalizeNumber(
          status.todo
        ),

      inProgress:
        normalizeNumber(
          status.in_progress
        ),

      blocked:
        normalizeNumber(
          status.blocked
        ),

      completed:
        normalizeNumber(
          status.completed
        ),

      cancelled:
        normalizeNumber(
          status.cancelled
        ),
    },

    priorities:
      priorityResult.rows.map(
        (row) => ({
          priority: row.priority,

          count:
            normalizeNumber(
              row.count
            ),

          percentage:
            calculatePercentage(
              row.count,
              totalTasks
            ),
        })
      ),

    progress: {
      average:
        roundNumber(
          progress.average_progress
        ),

      minimum:
        normalizeNumber(
          progress.minimum_progress
        ),

      maximum:
        normalizeNumber(
          progress.maximum_progress
        ),
    },
  };
}

/**
 * Team Report
 *
 * IMPORTANT:
 * project_members does NOT contain user_id.
 *
 * Relationship:
 *
 * project_members.company_member_id
 *        -> company_members.id
 *        -> company_members.user_id
 *        -> users.id
 */
export async function getTeamReport(
  projectId,
  companyId
) {
  const project = await verifyProject(
    projectId,
    companyId
  );

  const [
    membersResult,
    taskAssignmentResult,
  ] = await Promise.all([
    /**
     * Project members
     *
     * project_members.company_member_id
     * points to company_members.id.
     *
     * company_members.user_id
     * points to users.id.
     */
    pool.query(
      `
      SELECT
        pm.id AS project_member_id,

        cm.user_id,

        pm.role,

        u.first_name,
        u.last_name,
        u.email,
        u.avatar_url

      FROM project_members pm

      INNER JOIN company_members cm
        ON cm.id = pm.company_member_id

      INNER JOIN users u
        ON u.id = cm.user_id

      WHERE pm.project_id = $1
        AND cm.company_id = $2

      ORDER BY
        u.first_name ASC,
        u.last_name ASC
      `,
      [projectId, companyId]
    ),

    /**
     * Task statistics by assigned project member.
     *
     * tasks.assigned_project_member_id references
     * project_members.id directly.
     */
    pool.query(
      `
      SELECT
        t.assigned_project_member_id,

        COUNT(*)::int AS total_tasks,

        COUNT(*) FILTER (
          WHERE t.status = 'completed'
        )::int AS completed_tasks,

        COUNT(*) FILTER (
          WHERE t.status = 'in_progress'
        )::int AS in_progress_tasks,

        COUNT(*) FILTER (
          WHERE t.status = 'blocked'
        )::int AS blocked_tasks,

        COALESCE(
          ROUND(AVG(t.progress), 2),
          0
        ) AS average_progress

      FROM tasks t

      WHERE t.project_id = $1

      GROUP BY
        t.assigned_project_member_id
      `,
      [projectId]
    ),
  ]);

  const assignmentMap = new Map();

  for (
    const row of taskAssignmentResult.rows
  ) {
    if (
      !row.assigned_project_member_id
    ) {
      continue;
    }

    assignmentMap.set(
      row.assigned_project_member_id,
      row
    );
  }

  const members =
    membersResult.rows.map(
      (member) => {
        const taskStats =
          assignmentMap.get(
            member.project_member_id
          ) || {};

        const totalTasks =
          normalizeNumber(
            taskStats.total_tasks
          );

        const completedTasks =
          normalizeNumber(
            taskStats.completed_tasks
          );

        return {
          projectMemberId:
            member.project_member_id,

          userId:
            member.user_id,

          role:
            member.role,

          firstName:
            member.first_name,

          lastName:
            member.last_name,

          name: [
            member.first_name,
            member.last_name,
          ]
            .filter(Boolean)
            .join(" "),

          email:
            member.email,

          avatarUrl:
            member.avatar_url,

          tasks: {
            total:
              totalTasks,

            completed:
              completedTasks,

            inProgress:
              normalizeNumber(
                taskStats.in_progress_tasks
              ),

            blocked:
              normalizeNumber(
                taskStats.blocked_tasks
              ),

            averageProgress:
              roundNumber(
                taskStats.average_progress
              ),

            completionRate:
              calculatePercentage(
                completedTasks,
                totalTasks
              ),
          },
        };
      }
    );

  const assignedTaskCount =
    members.reduce(
      (total, member) =>
        total +
        member.tasks.total,
      0
    );

  const completedTaskCount =
    members.reduce(
      (total, member) =>
        total +
        member.tasks.completed,
      0
    );

  return {
    generatedAt:
      new Date().toISOString(),

    project:
      normalizeProject(project),

    summary: {
      totalMembers:
        members.length,

      assignedTasks:
        assignedTaskCount,

      completedAssignedTasks:
        completedTaskCount,

      overallCompletionRate:
        calculatePercentage(
          completedTaskCount,
          assignedTaskCount
        ),
    },

    members,
  };
}

/**
 * Save Report Snapshot
 */
export async function saveReportSnapshot({
  companyId,
  projectId = null,
  generatedBy,
  reportType,
  title,
  reportData,
}) {
  if (!companyId) {
    throw createHttpError(
      "Company ID is required.",
      400
    );
  }

  if (!generatedBy) {
    throw createHttpError(
      "Generated by user ID is required.",
      400
    );
  }

  if (!reportType) {
    throw createHttpError(
      "Report type is required.",
      400
    );
  }

  if (
    !VALID_REPORT_TYPES.has(
      reportType
    )
  ) {
    throw createHttpError(
      "Invalid report type.",
      400
    );
  }

  if (
    typeof title !== "string" ||
    !title.trim()
  ) {
    throw createHttpError(
      "Report title is required.",
      400
    );
  }

  if (
    reportData === null ||
    reportData === undefined
  ) {
    throw createHttpError(
      "Report data is required.",
      400
    );
  }

  if (projectId) {
    await verifyProject(
      projectId,
      companyId
    );
  }

  const result = await pool.query(
    `
    INSERT INTO report_snapshots (
      company_id,
      project_id,
      generated_by,
      report_type,
      title,
      report_data
    )

    VALUES (
      $1,
      $2,
      $3,
      $4,
      $5,
      $6::jsonb
    )

    RETURNING
      id,
      company_id,
      project_id,
      generated_by,
      report_type,
      title,
      report_data,
      created_at,
      updated_at
    `,
    [
      companyId,
      projectId,
      generatedBy,
      reportType,
      title.trim(),
      JSON.stringify(reportData),
    ]
  );

  return normalizeSnapshot(
    result.rows[0]
  );
}

/**
 * Get Saved Reports
 */
export async function getSavedReports(
  companyId
) {
  if (!companyId) {
    throw createHttpError(
      "Company ID is required.",
      400
    );
  }

  const result = await pool.query(
    `
    SELECT
      rs.id,
      rs.company_id,
      rs.project_id,
      rs.generated_by,
      rs.report_type,
      rs.title,
      rs.report_data,
      rs.created_at,
      rs.updated_at,

      p.name AS project_name,

      u.first_name AS generated_by_first_name,
      u.last_name AS generated_by_last_name,
      u.email AS generated_by_email

    FROM report_snapshots rs

    LEFT JOIN projects p
      ON p.id = rs.project_id

    LEFT JOIN users u
      ON u.id = rs.generated_by

    WHERE rs.company_id = $1

    ORDER BY
      rs.created_at DESC
    `,
    [companyId]
  );

  return result.rows.map(
    (row) => ({
      ...normalizeSnapshot(row),

      projectName:
        row.project_name || null,

      generatedByUser: {
        firstName:
          row.generated_by_first_name ||
          null,

        lastName:
          row.generated_by_last_name ||
          null,

        email:
          row.generated_by_email ||
          null,

        name: [
          row.generated_by_first_name,
          row.generated_by_last_name,
        ]
          .filter(Boolean)
          .join(" ") || null,
      },
    })
  );
}