import {
  getWorkers,
  getWorkerById,
  getWorkerSummary,
  getMyWorkerProjects,
  getMyWorkerTasks,
  getAvailableWorkerMembers,
  createWorker,
  updateWorker,
  deleteWorker,
} from "../services/workerService.js";


/* =========================================================
   ERROR HELPERS
========================================================= */

function getErrorStatusCode(
  error
) {
  return (
    error?.statusCode ||
    500
  );
}


function getErrorMessage(
  error,
  fallback
) {
  return (
    error?.message ||
    fallback
  );
}


/* =========================================================
   GET MY WORKER PROJECTS
   GET /api/workers/me/projects
========================================================= */

export async function getMyWorkerProjectsController(req, res) {
  try {
    const userId = req.user.userId || req.user.id;
    const companyId = req.user.companyId;

    if (!userId || !companyId) {
      return res.status(400).json({
        success: false,
        message: "Worker identity and company are required.",
      });
    }

    const projects = await getMyWorkerProjects({
      userId,
      companyId,
    });

    return res.status(200).json({
      success: true,
      data: projects,
    });
  } catch (error) {
    console.error("Get my worker projects error:", error);

    return res.status(getErrorStatusCode(error)).json({
      success: false,
      message: getErrorMessage(
        error,
        "Unable to retrieve your assigned projects."
      ),
    });
  }
}


/* =========================================================
   GET MY WORKER TASKS
   GET /api/workers/me/tasks
========================================================= */

export async function getMyWorkerTasksController(req, res) {
  try {
    const userId = req.user.userId || req.user.id;
    const companyId = req.user.companyId;

    if (!userId || !companyId) {
      return res.status(400).json({
        success: false,
        message: "Worker identity and company are required.",
      });
    }

    const tasks = await getMyWorkerTasks({
      userId,
      companyId,
    });

    return res.status(200).json({
      success: true,
      data: tasks,
    });
  } catch (error) {
    console.error("Get my worker tasks error:", error);

    return res.status(getErrorStatusCode(error)).json({
      success: false,
      message: getErrorMessage(
        error,
        "Unable to retrieve your assigned tasks."
      ),
    });
  }
}


/* =========================================================
   GET WORKERS
   GET /api/workers
========================================================= */

export async function getWorkersController(
  req,
  res
) {
  try {
    const workers =
      await getWorkers({
        companyId:
          req.user.companyId,

        search:
          req.query.search || "",

        trade:
          req.query.trade || "all",

        status:
          req.query.status || "all",

        availability:
          req.query.availability ||
          "all",
      });

    return res.status(200).json({
      success: true,
      data: workers,
    });
  } catch (error) {
    console.error(
      "Get workers error:",
      error
    );

    return res.status(
      getErrorStatusCode(error)
    ).json({
      success: false,

      message:
        getErrorMessage(
          error,
          "Unable to retrieve workers."
        ),
    });
  }
}


/* =========================================================
   GET WORKER SUMMARY
   GET /api/workers/summary
========================================================= */

export async function getWorkerSummaryController(
  req,
  res
) {
  try {
    const summary =
      await getWorkerSummary({
        companyId:
          req.user.companyId,
      });

    return res.status(200).json({
      success: true,
      data: summary,
    });
  } catch (error) {
    console.error(
      "Get worker summary error:",
      error
    );

    return res.status(
      getErrorStatusCode(error)
    ).json({
      success: false,

      message:
        getErrorMessage(
          error,
          "Unable to retrieve worker summary."
        ),
    });
  }
}


/* =========================================================
   GET AVAILABLE MEMBERS
   GET /api/workers/available-members
========================================================= */

export async function getAvailableWorkerMembersController(
  req,
  res
) {
  try {
    const members =
      await getAvailableWorkerMembers({
        companyId:
          req.user.companyId,
      });

    return res.status(200).json({
      success: true,
      data: members,
    });
  } catch (error) {
    console.error(
      "Get available worker members error:",
      error
    );

    return res.status(
      getErrorStatusCode(error)
    ).json({
      success: false,

      message:
        getErrorMessage(
          error,
          "Unable to retrieve available company members."
        ),
    });
  }
}


/* =========================================================
   GET SINGLE WORKER
   GET /api/workers/:workerId
========================================================= */

export async function getWorkerController(
  req,
  res
) {
  try {
    const {
      workerId,
    } = req.params;

    if (!workerId) {
      return res.status(400).json({
        success: false,
        message:
          "Worker ID is required.",
      });
    }

    const worker =
      await getWorkerById({
        workerId,

        companyId:
          req.user.companyId,
      });

    if (!worker) {
      return res.status(404).json({
        success: false,
        message:
          "Worker not found.",
      });
    }

    return res.status(200).json({
      success: true,
      data: worker,
    });
  } catch (error) {
    console.error(
      "Get worker error:",
      error
    );

    return res.status(
      getErrorStatusCode(error)
    ).json({
      success: false,

      message:
        getErrorMessage(
          error,
          "Unable to retrieve worker."
        ),
    });
  }
}


/* =========================================================
   CREATE WORKER
   POST /api/workers
========================================================= */

export async function createWorkerController(
  req,
  res
) {
  try {
    const {
      companyMemberId,
      trade,
      employmentStatus,
      availability,
      hireDate,
      notes,
    } = req.body;

    if (!companyMemberId) {
      return res.status(400).json({
        success: false,
        message:
          "Company member ID is required.",
      });
    }

    const allowedStatuses = [
      "active",
      "inactive",
      "on_leave",
    ];

    const allowedAvailability = [
      "available",
      "assigned",
      "unavailable",
    ];

    if (
      employmentStatus !== undefined &&
      !allowedStatuses.includes(
        employmentStatus
      )
    ) {
      return res.status(400).json({
        success: false,
        message:
          "Invalid employment status.",
        allowedStatuses,
      });
    }

    if (
      availability !== undefined &&
      !allowedAvailability.includes(
        availability
      )
    ) {
      return res.status(400).json({
        success: false,
        message:
          "Invalid worker availability.",
        allowedAvailability,
      });
    }

    const worker =
      await createWorker({
        companyId:
          req.user.companyId,

        companyMemberId,

        trade,

        employmentStatus:
          employmentStatus ||
          "active",

        availability:
          availability ||
          "available",

        hireDate,

        notes,
      });

    return res.status(201).json({
      success: true,

      message:
        "Worker created successfully.",

      data: worker,
    });
  } catch (error) {
    console.error(
      "Create worker error:",
      error
    );

    return res.status(
      getErrorStatusCode(error)
    ).json({
      success: false,

      message:
        getErrorMessage(
          error,
          "Unable to create worker."
        ),
    });
  }
}


/* =========================================================
   UPDATE WORKER
   PATCH /api/workers/:workerId
========================================================= */

export async function updateWorkerController(
  req,
  res
) {
  try {
    const {
      workerId,
    } = req.params;

    if (!workerId) {
      return res.status(400).json({
        success: false,
        message:
          "Worker ID is required.",
      });
    }

    const {
      trade,
      employmentStatus,
      availability,
      hireDate,
      notes,
    } = req.body;

    const allowedStatuses = [
      "active",
      "inactive",
      "on_leave",
    ];

    const allowedAvailability = [
      "available",
      "assigned",
      "unavailable",
    ];

    if (
      employmentStatus !== undefined &&
      employmentStatus !== null &&
      !allowedStatuses.includes(
        employmentStatus
      )
    ) {
      return res.status(400).json({
        success: false,
        message:
          "Invalid employment status.",
        allowedStatuses,
      });
    }

    if (
      availability !== undefined &&
      availability !== null &&
      !allowedAvailability.includes(
        availability
      )
    ) {
      return res.status(400).json({
        success: false,
        message:
          "Invalid worker availability.",
        allowedAvailability,
      });
    }

    const worker =
      await updateWorker({
        workerId,

        companyId:
          req.user.companyId,

        trade,

        employmentStatus,

        availability,

        hireDate,

        notes,
      });

    return res.status(200).json({
      success: true,

      message:
        "Worker updated successfully.",

      data: worker,
    });
  } catch (error) {
    console.error(
      "Update worker error:",
      error
    );

    return res.status(
      getErrorStatusCode(error)
    ).json({
      success: false,

      message:
        getErrorMessage(
          error,
          "Unable to update worker."
        ),
    });
  }
}


/* =========================================================
   DELETE WORKER
   DELETE /api/workers/:workerId
========================================================= */

export async function deleteWorkerController(
  req,
  res
) {
  try {
    const {
      workerId,
    } = req.params;

    if (!workerId) {
      return res.status(400).json({
        success: false,
        message:
          "Worker ID is required.",
      });
    }

    await deleteWorker({
      workerId,

      companyId:
        req.user.companyId,
    });

    return res.status(200).json({
      success: true,

      message:
        "Worker removed successfully.",
    });
  } catch (error) {
    console.error(
      "Delete worker error:",
      error
    );

    return res.status(
      getErrorStatusCode(error)
    ).json({
      success: false,

      message:
        getErrorMessage(
          error,
          "Unable to remove worker."
        ),
    });
  }
}