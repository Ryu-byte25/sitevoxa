import pool from "../config/database.js";
import {
  createCalendarEvent,
  getCompanyCalendarEvents,
  getProjectCalendarEvents,
  getCalendarEventById,
  updateCalendarEvent,
  deleteCalendarEvent,
  getUpcomingCalendarEvents,
} from "../services/calendarService.js";

function companyRole(req) {
  return String(req.user?.role || "").trim().toLowerCase();
}

function hasCompanyWideProjectAccess(req) {
  return ["owner", "admin"].includes(companyRole(req));
}

async function canAccessProject(req, projectId) {
  if (!projectId) return true;
  if (hasCompanyWideProjectAccess(req)) return true;

  const result = await pool.query(
    `SELECT 1
     FROM projects p
     WHERE p.id = $1
       AND p.company_id = $2
       AND (
         p.manager_id = $3
         OR p.client_id = $3
         OR EXISTS (
           SELECT 1
           FROM project_members pm
           INNER JOIN company_members cm ON cm.id = pm.company_member_id
           WHERE pm.project_id = p.id
             AND cm.company_id = p.company_id
             AND cm.user_id = $3
         )
       )
     LIMIT 1`,
    [projectId, req.user.companyId, req.user.id]
  );

  return Boolean(result.rows[0]);
}

async function requireEventAccess(req, eventId) {
  const event = await getCalendarEventById(eventId, req.user.companyId);
  if (event.project_id && !(await canAccessProject(req, event.project_id))) {
    const error = new Error("You do not have access to this calendar event.");
    error.statusCode = 403;
    throw error;
  }
  return event;
}

export async function createCalendarEventController(req, res) {
  try {
    const { projectId, taskId, title, description, eventType, startAt, endAt, allDay, location, status, priority } = req.body;

    if (!title || !startAt) {
      return res.status(400).json({ success: false, message: "title and startAt are required." });
    }

    if (projectId && !(await canAccessProject(req, projectId))) {
      return res.status(403).json({ success: false, message: "You do not have access to this project." });
    }

    const event = await createCalendarEvent({
      companyId: req.user.companyId,
      projectId,
      taskId,
      createdBy: req.user.id,
      title,
      description,
      eventType,
      startAt,
      endAt,
      allDay,
      location,
      status,
      priority,
    });

    return res.status(201).json({ success: true, message: "Calendar event created successfully.", data: event });
  } catch (error) {
    console.error("Create calendar event error:", error);
    return res.status(error.statusCode || 500).json({ success: false, message: error.message || "Unable to create calendar event." });
  }
}

export async function getCompanyCalendarEventsController(req, res) {
  try {
    const events = await getCompanyCalendarEvents(req.user.companyId, {
      startAt: req.query.startAt,
      endAt: req.query.endAt,
      status: req.query.status,
      eventType: req.query.eventType,
    });

    if (hasCompanyWideProjectAccess(req)) {
      return res.status(200).json({ success: true, data: events });
    }

    const accessible = [];
    for (const event of events) {
      if (!event.project_id || (await canAccessProject(req, event.project_id))) accessible.push(event);
    }

    return res.status(200).json({ success: true, data: accessible });
  } catch (error) {
    console.error("Get company calendar events error:", error);
    return res.status(500).json({ success: false, message: "Unable to retrieve calendar events." });
  }
}

export async function getProjectCalendarEventsController(req, res) {
  try {
    const { projectId } = req.params;
    const events = await getProjectCalendarEvents(projectId, req.user.companyId, {
      startAt: req.query.startAt,
      endAt: req.query.endAt,
    });
    return res.status(200).json({ success: true, data: events });
  } catch (error) {
    console.error("Get project calendar events error:", error);
    return res.status(error.statusCode || 500).json({ success: false, message: error.message || "Unable to retrieve project calendar events." });
  }
}

export async function getCalendarEventController(req, res) {
  try {
    const event = await requireEventAccess(req, req.params.eventId);
    return res.status(200).json({ success: true, data: event });
  } catch (error) {
    console.error("Get calendar event error:", error);
    return res.status(error.statusCode || 500).json({ success: false, message: error.message || "Unable to retrieve calendar event." });
  }
}

export async function updateCalendarEventController(req, res) {
  try {
    const { eventId } = req.params;
    await requireEventAccess(req, eventId);

    if (req.body.projectId && !(await canAccessProject(req, req.body.projectId))) {
      return res.status(403).json({ success: false, message: "You do not have access to the selected project." });
    }

    const event = await updateCalendarEvent(eventId, req.user.companyId, req.body);
    return res.status(200).json({ success: true, message: "Calendar event updated successfully.", data: event });
  } catch (error) {
    console.error("Update calendar event error:", error);
    return res.status(error.statusCode || 500).json({ success: false, message: error.message || "Unable to update calendar event." });
  }
}

export async function deleteCalendarEventController(req, res) {
  try {
    const { eventId } = req.params;
    await requireEventAccess(req, eventId);
    const event = await deleteCalendarEvent(eventId, req.user.companyId);
    return res.status(200).json({ success: true, message: "Calendar event deleted successfully.", data: event });
  } catch (error) {
    console.error("Delete calendar event error:", error);
    return res.status(error.statusCode || 500).json({ success: false, message: error.message || "Unable to delete calendar event." });
  }
}

export async function getUpcomingCalendarEventsController(req, res) {
  try {
    const limit = Math.min(Math.max(Number(req.query.limit) || 10, 1), 50);
    const events = await getUpcomingCalendarEvents(req.user.companyId, 50);

    if (hasCompanyWideProjectAccess(req)) {
      return res.status(200).json({ success: true, data: events.slice(0, limit) });
    }

    const accessible = [];
    for (const event of events) {
      if (!event.project_id || (await canAccessProject(req, event.project_id))) accessible.push(event);
      if (accessible.length >= limit) break;
    }

    return res.status(200).json({ success: true, data: accessible });
  } catch (error) {
    console.error("Get upcoming calendar events error:", error);
    return res.status(500).json({ success: false, message: "Unable to retrieve upcoming calendar events." });
  }
}
