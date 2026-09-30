import pool from "../config/database.js";

export function authorizeProjectAccess(...requiredProjectRoles) {
  const requiredRoles = requiredProjectRoles
    .flat()
    .filter(Boolean)
    .map((role) => String(role).trim().toLowerCase());

  return async (req, res, next) => {
    try {
      if (!req.user) {
        return res.status(401).json({ success: false, message: "Authentication required.", code: "AUTHENTICATION_REQUIRED" });
      }

      const projectId = req.params.id || req.params.projectId;
      if (!projectId) {
        return res.status(400).json({ success: false, message: "Project ID is required.", code: "PROJECT_ID_REQUIRED" });
      }

      const companyRole = String(req.user.role || "").trim().toLowerCase();
      const projectResult = await pool.query(
        `SELECT id, company_id, name, manager_id, client_id
         FROM projects
         WHERE id = $1 AND company_id = $2
         LIMIT 1`,
        [projectId, req.user.companyId]
      );

      if (!projectResult.rows[0]) {
        return res.status(404).json({ success: false, message: "Project not found.", code: "PROJECT_NOT_FOUND" });
      }

      const project = projectResult.rows[0];

      // Company owners/admins have company-wide project access.
      if (companyRole === "owner" || companyRole === "admin") {
        req.project = { id: project.id, companyId: project.company_id, name: project.name, projectMemberId: null, role: companyRole };
        return next();
      }

      // A manager selected in the project form is an explicit project assignment.
      const isDirectManager = String(project.manager_id || "") === String(req.user.id);
      const isDirectClient = String(project.client_id || "") === String(req.user.id);

      const membershipResult = await pool.query(
        `SELECT pm.id, pm.role
         FROM project_members pm
         INNER JOIN company_members cm ON cm.id = pm.company_member_id
         INNER JOIN users u ON u.id = cm.user_id
         WHERE pm.project_id = $1
           AND cm.company_id = $2
           AND cm.user_id = $3
           AND u.is_active = TRUE
         LIMIT 1`,
        [projectId, req.user.companyId, req.user.id]
      );

      const membership = membershipResult.rows[0] || null;
      if (!isDirectManager && !isDirectClient && !membership) {
        return res.status(403).json({ success: false, message: "You do not have access to this project.", code: "PROJECT_ACCESS_DENIED" });
      }

      // Direct manager assignment carries the project_manager project role even
      // when an older project has no matching project_members row yet.
      const projectRole = isDirectManager
        ? "project_manager"
        : isDirectClient
          ? "client"
          : String(membership?.role || "").trim().toLowerCase();

      if (requiredRoles.length && !requiredRoles.includes(projectRole)) {
        return res.status(403).json({ success: false, message: "You do not have the required project role for this action.", code: "PROJECT_ROLE_REQUIRED" });
      }

      req.project = {
        id: project.id,
        companyId: project.company_id,
        name: project.name,
        projectMemberId: membership?.id || null,
        role: projectRole,
      };

      return next();
    } catch (error) {
      console.error("Project authorization error:", error);
      return res.status(500).json({ success: false, message: "Unable to verify project access.", code: "PROJECT_AUTHORIZATION_FAILED" });
    }
  };
}
