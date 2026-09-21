import pool from "../config/database.js";

function toNumber(value) {
  const number = Number(value);
  return Number.isFinite(number) ? number : 0;
}

export async function getDashboardMetrics(companyId, userId, role = "member") {
  const [summary, projects, tasks, documents, events, activities, workers, clients, messages, notifications, reports, expenses] = await Promise.all([
    pool.query(`
      SELECT
        (SELECT COUNT(*) FROM projects WHERE company_id = $1)::int AS total_projects,
        (SELECT COUNT(*) FROM projects WHERE company_id = $1 AND status = 'active')::int AS active_projects,
        (SELECT COUNT(*) FROM projects WHERE company_id = $1 AND status = 'completed')::int AS completed_projects,
        (SELECT COUNT(*) FROM projects WHERE company_id = $1 AND status = 'planning')::int AS planning_projects,
        (SELECT COUNT(*) FROM projects WHERE company_id = $1 AND status = 'on_hold')::int AS on_hold_projects,
        (SELECT COUNT(*) FROM tasks t JOIN projects p ON p.id = t.project_id WHERE p.company_id = $1)::int AS total_tasks,
        (SELECT COUNT(*) FROM tasks t JOIN projects p ON p.id = t.project_id WHERE p.company_id = $1 AND t.status = 'todo')::int AS todo_tasks,
        (SELECT COUNT(*) FROM tasks t JOIN projects p ON p.id = t.project_id WHERE p.company_id = $1 AND t.status = 'in_progress')::int AS in_progress_tasks,
        (SELECT COUNT(*) FROM tasks t JOIN projects p ON p.id = t.project_id WHERE p.company_id = $1 AND t.status = 'blocked')::int AS blocked_tasks,
        (SELECT COUNT(*) FROM tasks t JOIN projects p ON p.id = t.project_id WHERE p.company_id = $1 AND t.status = 'completed')::int AS completed_tasks,
        (SELECT COUNT(*) FROM tasks t JOIN projects p ON p.id = t.project_id WHERE p.company_id = $1 AND t.due_date < CURRENT_DATE AND t.status NOT IN ('completed','cancelled'))::int AS overdue_tasks,
        (SELECT COALESCE(ROUND(AVG(t.progress))::int,0) FROM tasks t JOIN projects p ON p.id = t.project_id WHERE p.company_id = $1) AS average_task_progress,
        (SELECT COALESCE(SUM(COALESCE(budget,0)),0) FROM projects WHERE company_id = $1) AS total_project_budget,
        (SELECT COALESCE(SUM(e.amount),0) FROM expenses e WHERE e.company_id = $1) AS total_expenses,
        (SELECT COUNT(*) FROM company_members WHERE company_id = $1)::int AS total_team_members,
        (SELECT COUNT(*) FROM workers WHERE company_id = $1)::int AS total_workers,
        (SELECT COUNT(*) FROM workers WHERE company_id = $1 AND employment_status = 'active')::int AS active_workers,
        (SELECT COUNT(*) FROM clients WHERE company_id = $1 AND status = 'active')::int AS active_clients,
        (SELECT COUNT(*) FROM clients WHERE company_id = $1)::int AS total_clients,
        (SELECT COUNT(*) FROM documents WHERE company_id = $1)::int AS total_documents,
        (SELECT COUNT(*) FROM calendar_events WHERE company_id = $1 AND status = 'scheduled' AND start_at >= NOW())::int AS upcoming_events,
        (SELECT COUNT(*) FROM notifications WHERE company_id = $1 AND recipient_id = $2 AND is_read = FALSE)::int AS unread_notifications,
        (SELECT COUNT(*) FROM conversations WHERE company_id = $1 AND EXISTS (SELECT 1 FROM conversation_members cm WHERE cm.conversation_id = conversations.id AND cm.user_id = $2))::int AS conversations,
        (SELECT COUNT(*) FROM messages m JOIN conversations c ON c.id = m.conversation_id WHERE c.company_id = $1 AND EXISTS (SELECT 1 FROM conversation_members cm WHERE cm.conversation_id = c.id AND cm.user_id = $2) AND m.sender_id <> $2 AND m.created_at > COALESCE((SELECT MAX(cm2.last_read_at) FROM conversation_members cm2 WHERE cm2.conversation_id = c.id AND cm2.user_id = $2), 'epoch'))::int AS unread_messages,
        (SELECT COUNT(*) FROM report_snapshots WHERE company_id = $1)::int AS saved_reports
    `, [companyId, userId]),

    pool.query(`
      SELECT p.id, p.name, p.project_code, p.client_id, p.status, p.budget, p.start_date, p.expected_end_date,
        COALESCE(ROUND(AVG(t.progress))::int,0) AS progress,
        COUNT(t.id)::int AS task_count,
        COUNT(t.id) FILTER (WHERE t.status = 'completed')::int AS completed_task_count
      FROM projects p
      LEFT JOIN tasks t ON t.project_id = p.id
      WHERE p.company_id = $1
      GROUP BY p.id
      ORDER BY p.updated_at DESC
      LIMIT 8
    `, [companyId]),

    pool.query(`
      SELECT t.id, t.title, t.status, t.priority, t.progress, t.due_date, t.project_id,
        p.name AS project_name,
        CONCAT(COALESCE(u.first_name,''),' ',COALESCE(u.last_name,'')) AS assignee_name
      FROM tasks t
      JOIN projects p ON p.id = t.project_id
      LEFT JOIN project_members pm ON pm.id = t.assigned_project_member_id
      LEFT JOIN company_members cm ON cm.id = pm.company_member_id
      LEFT JOIN users u ON u.id = cm.user_id
      WHERE p.company_id = $1
        AND t.status NOT IN ('completed','cancelled')
      ORDER BY CASE WHEN t.due_date IS NULL THEN 1 ELSE 0 END, t.due_date ASC, t.priority DESC
      LIMIT 8
    `, [companyId]),

    pool.query(`
      SELECT d.id, d.name, d.file_name, d.document_type, d.project_id, d.created_at,
        p.name AS project_name,
        CONCAT(COALESCE(u.first_name,''),' ',COALESCE(u.last_name,'')) AS uploaded_by_name
      FROM documents d
      LEFT JOIN projects p ON p.id = d.project_id
      LEFT JOIN users u ON u.id = d.uploaded_by
      WHERE d.company_id = $1
      ORDER BY d.created_at DESC
      LIMIT 6
    `, [companyId]),

    pool.query(`
      SELECT e.id, e.title, e.event_type, e.start_at, e.end_at, e.location, e.project_id,
        p.name AS project_name
      FROM calendar_events e
      LEFT JOIN projects p ON p.id = e.project_id
      WHERE e.company_id = $1 AND e.status = 'scheduled' AND e.start_at >= NOW()
      ORDER BY e.start_at ASC
      LIMIT 6
    `, [companyId]),

    pool.query(`
      SELECT a.id, a.activity_type, a.title, a.description, a.entity_type, a.entity_id, a.project_id, a.created_at,
        CONCAT(COALESCE(u.first_name,''),' ',COALESCE(u.last_name,'')) AS actor_name,
        p.name AS project_name
      FROM activity_logs a
      LEFT JOIN users u ON u.id = a.actor_id
      LEFT JOIN projects p ON p.id = a.project_id
      WHERE a.company_id = $1
      ORDER BY a.created_at DESC
      LIMIT 10
    `, [companyId]),

    pool.query(`
      SELECT w.id, w.trade, w.employment_status, w.availability,
        u.first_name, u.last_name, u.avatar_url
      FROM workers w
      JOIN company_members cm ON cm.id = w.company_member_id
      JOIN users u ON u.id = cm.user_id
      WHERE w.company_id = $1
      ORDER BY w.updated_at DESC
      LIMIT 8
    `, [companyId]),

    pool.query(`
      SELECT c.id, c.client_type, c.first_name, c.last_name, c.company_name, c.status, c.email, c.phone,
        COUNT(p.id)::int AS project_count
      FROM clients c
      LEFT JOIN projects p ON p.client_record_id = c.id AND p.company_id = c.company_id
      WHERE c.company_id = $1
      GROUP BY c.id
      ORDER BY c.updated_at DESC
      LIMIT 8
    `, [companyId]),

    pool.query(`
      SELECT c.id, c.title, c.is_group, c.updated_at,
        COUNT(cm.id)::int AS member_count,
        (SELECT m.message FROM messages m WHERE m.conversation_id = c.id ORDER BY m.created_at DESC LIMIT 1) AS last_message
      FROM conversations c
      JOIN conversation_members mine ON mine.conversation_id = c.id AND mine.user_id = $2
      LEFT JOIN conversation_members cm ON cm.conversation_id = c.id
      WHERE c.company_id = $1
      GROUP BY c.id
      ORDER BY c.updated_at DESC
      LIMIT 6
    `, [companyId, userId]),

    pool.query(`
      SELECT id, title, notification_type, project_id, is_read, created_at
      FROM notifications
      WHERE company_id = $1 AND recipient_id = $2
      ORDER BY created_at DESC
      LIMIT 6
    `, [companyId, userId]),

    pool.query(`
      SELECT id, title, report_type, created_at
      FROM report_snapshots
      WHERE company_id = $1
      ORDER BY created_at DESC
      LIMIT 5
    `, [companyId]),

    pool.query(`
      SELECT e.id, e.description, e.amount, e.expense_date, e.category, e.project_id,
        p.name AS project_name
      FROM expenses e
      JOIN projects p ON p.id = e.project_id
      WHERE e.company_id = $1
      ORDER BY e.expense_date DESC, e.created_at DESC
      LIMIT 6
    `, [companyId]),
  ]);

  const row = summary.rows[0] || {};
  const totalBudget = toNumber(row.total_project_budget);
  const totalExpenses = toNumber(row.total_expenses);
  const budgetUtilization = totalBudget > 0 ? Math.min(100, Math.round((totalExpenses / totalBudget) * 100)) : 0;

  const isClient = String(role || "").toLowerCase() === "client";

  if (isClient) {
    const visibleProjects = projects.rows.filter((project) => String(project.client_id) === String(userId));
    const visibleIds = new Set(visibleProjects.map((project) => String(project.id)));
    const visibleTasks = tasks.rows.filter((task) => visibleIds.has(String(task.project_id)));
    const visibleDocuments = documents.rows.filter((document) => visibleIds.has(String(document.project_id)));
    const visibleEvents = events.rows.filter((event) => visibleIds.has(String(event.project_id)));
    const visibleActivities = activities.rows.filter((activity) => !activity.project_id || visibleIds.has(String(activity.project_id)));
    const visibleExpenses = [];
    const clientProjects = visibleProjects.reduce((sum, project) => sum + toNumber(project.budget), 0);

    return {
      summary: {
        total_projects: visibleProjects.length,
        active_projects: visibleProjects.filter((p) => p.status === "active").length,
        completed_projects: visibleProjects.filter((p) => p.status === "completed").length,
        planning_projects: visibleProjects.filter((p) => p.status === "planning").length,
        on_hold_projects: visibleProjects.filter((p) => p.status === "on_hold").length,
        total_tasks: visibleTasks.length,
        todo_tasks: visibleTasks.filter((t) => t.status === "todo").length,
        in_progress_tasks: visibleTasks.filter((t) => t.status === "in_progress").length,
        blocked_tasks: visibleTasks.filter((t) => t.status === "blocked").length,
        completed_tasks: visibleTasks.filter((t) => t.status === "completed").length,
        overdue_tasks: visibleTasks.filter((t) => t.due_date && new Date(t.due_date) < new Date() && !["completed", "cancelled"].includes(t.status)).length,
        average_task_progress: visibleTasks.length ? Math.round(visibleTasks.reduce((sum, task) => sum + toNumber(task.progress), 0) / visibleTasks.length) : 0,
        total_project_budget: clientProjects,
        total_expenses: 0,
        budget_utilization: 0,
        total_team_members: 0,
        total_workers: 0,
        active_workers: 0,
        active_clients: 1,
        total_clients: 1,
        total_documents: visibleDocuments.length,
        upcoming_events: visibleEvents.length,
        unread_notifications: toNumber(row.unread_notifications),
        conversations: messages.rows.length,
        unread_messages: toNumber(row.unread_messages),
        saved_reports: 0,
      },
      projects: visibleProjects,
      tasks: visibleTasks,
      documents: visibleDocuments,
      events: visibleEvents,
      activities: visibleActivities,
      workers: [],
      clients: clients.rows,
      conversations: messages.rows,
      notifications: notifications.rows,
      reports: [],
      expenses: visibleExpenses,
    };
  }

  return {
    summary: {
      ...row,
      total_project_budget: totalBudget,
      total_expenses: totalExpenses,
      budget_utilization: budgetUtilization,
    },
    projects: projects.rows,
    tasks: tasks.rows,
    documents: documents.rows,
    events: events.rows,
    activities: activities.rows,
    workers: workers.rows,
    clients: clients.rows,
    conversations: messages.rows,
    notifications: notifications.rows,
    reports: reports.rows,
    expenses: expenses.rows,
  };
}

export async function getProjectMetrics(projectId, companyId) {
  const projectResult = await pool.query(`
    SELECT id, name, project_code, description, location, status, budget, start_date, expected_end_date, actual_end_date, created_by, created_at, updated_at
    FROM projects WHERE id = $1 AND company_id = $2 LIMIT 1
  `, [projectId, companyId]);

  if (!projectResult.rows[0]) {
    const error = new Error("Project not found.");
    error.statusCode = 404;
    throw error;
  }

  const [metricsResult, memberResult] = await Promise.all([
    pool.query(`
      SELECT COUNT(*)::int AS total_tasks,
        COUNT(*) FILTER (WHERE status = 'todo')::int AS todo_tasks,
        COUNT(*) FILTER (WHERE status = 'in_progress')::int AS in_progress_tasks,
        COUNT(*) FILTER (WHERE status = 'blocked')::int AS blocked_tasks,
        COUNT(*) FILTER (WHERE status = 'completed')::int AS completed_tasks,
        COUNT(*) FILTER (WHERE status = 'cancelled')::int AS cancelled_tasks,
        COUNT(*) FILTER (WHERE due_date < CURRENT_DATE AND status NOT IN ('completed','cancelled'))::int AS overdue_tasks,
        COALESCE(ROUND(AVG(progress))::int,0) AS progress
      FROM tasks WHERE project_id = $1
    `, [projectId]),
    pool.query(`SELECT COUNT(*)::int AS total_members FROM project_members WHERE project_id = $1`, [projectId]),
  ]);

  return { project: projectResult.rows[0], tasks: metricsResult.rows[0], total_members: memberResult.rows[0].total_members };
}
