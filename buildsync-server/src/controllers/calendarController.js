import {
  createCalendarEvent,
  getCompanyCalendarEvents,
  getProjectCalendarEvents,
  getCalendarEventById,
  updateCalendarEvent,
  deleteCalendarEvent,
  getUpcomingCalendarEvents,
} from "../services/calendarService.js";

export async function createCalendarEventController(
  req,
  res
) {
  try {
    const {
      projectId,
      taskId,
      title,
      description,
      eventType,
      startAt,
      endAt,
      allDay,
      location,
      status,
      priority,
    } = req.body;

    if (!title || !startAt) {
      return res.status(400).json({
        success: false,
        message: "title and startAt are required.",
      });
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

    return res.status(201).json({
      success: true,
      message: "Calendar event created successfully.",
      data: event,
    });
  } catch (error) {
    console.error(
      "Create calendar event error:",
      error
    );

    return res.status(error.statusCode || 500).json({
      success: false,
      message:
        error.message ||
        "Unable to create calendar event.",
    });
  }
}

export async function getCompanyCalendarEventsController(
  req,
  res
) {
  try {
    const events = await getCompanyCalendarEvents(
      req.user.companyId,
      {
        startAt: req.query.startAt,
        endAt: req.query.endAt,
        status: req.query.status,
        eventType: req.query.eventType,
      }
    );

    return res.status(200).json({
      success: true,
      data: events,
    });
  } catch (error) {
    console.error(
      "Get company calendar events error:",
      error
    );

    return res.status(500).json({
      success: false,
      message:
        "Unable to retrieve calendar events.",
    });
  }
}

export async function getProjectCalendarEventsController(
  req,
  res
) {
  try {
    const { projectId } = req.params;

    const events = await getProjectCalendarEvents(
      projectId,
      req.user.companyId,
      {
        startAt: req.query.startAt,
        endAt: req.query.endAt,
      }
    );

    return res.status(200).json({
      success: true,
      data: events,
    });
  } catch (error) {
    console.error(
      "Get project calendar events error:",
      error
    );

    return res.status(error.statusCode || 500).json({
      success: false,
      message:
        error.message ||
        "Unable to retrieve project calendar events.",
    });
  }
}

export async function getCalendarEventController(
  req,
  res
) {
  try {
    const { eventId } = req.params;

    const event = await getCalendarEventById(
      eventId,
      req.user.companyId
    );

    return res.status(200).json({
      success: true,
      data: event,
    });
  } catch (error) {
    console.error(
      "Get calendar event error:",
      error
    );

    return res.status(error.statusCode || 500).json({
      success: false,
      message:
        error.message ||
        "Unable to retrieve calendar event.",
    });
  }
}

export async function updateCalendarEventController(
  req,
  res
) {
  try {
    const { eventId } = req.params;

    const event = await updateCalendarEvent(
      eventId,
      req.user.companyId,
      req.body
    );

    return res.status(200).json({
      success: true,
      message: "Calendar event updated successfully.",
      data: event,
    });
  } catch (error) {
    console.error(
      "Update calendar event error:",
      error
    );

    return res.status(error.statusCode || 500).json({
      success: false,
      message:
        error.message ||
        "Unable to update calendar event.",
    });
  }
}

export async function deleteCalendarEventController(
  req,
  res
) {
  try {
    const { eventId } = req.params;

    const event = await deleteCalendarEvent(
      eventId,
      req.user.companyId
    );

    return res.status(200).json({
      success: true,
      message: "Calendar event deleted successfully.",
      data: event,
    });
  } catch (error) {
    console.error(
      "Delete calendar event error:",
      error
    );

    return res.status(error.statusCode || 500).json({
      success: false,
      message:
        error.message ||
        "Unable to delete calendar event.",
    });
  }
}

export async function getUpcomingCalendarEventsController(
  req,
  res
) {
  try {
    const limit = req.query.limit || 10;

    const events = await getUpcomingCalendarEvents(
      req.user.companyId,
      limit
    );

    return res.status(200).json({
      success: true,
      data: events,
    });
  } catch (error) {
    console.error(
      "Get upcoming calendar events error:",
      error
    );

    return res.status(500).json({
      success: false,
      message:
        "Unable to retrieve upcoming calendar events.",
    });
  }
}