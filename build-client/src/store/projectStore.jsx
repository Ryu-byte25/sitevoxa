import {
  createContext,
  useContext,
  useEffect,
  useMemo,
  useState,
} from "react";

import api from "@/services/api";

import {
  getProjects,
  createProject as createProjectApi,
  updateProject as updateProjectApi,
  deleteProject as deleteProjectApi,
} from "@/services/projectService";

const ProjectContext = createContext(null);

/*
|--------------------------------------------------------------------------
| Status conversion
|--------------------------------------------------------------------------
| Frontend:
| planning
| on-track
| in-progress
| delayed
| completed
|
| Backend:
| planning
| active
| on_hold
| completed
| cancelled
|--------------------------------------------------------------------------
*/

function toApiStatus(status) {
  switch (status) {
    case "planning":
      return "planning";

    case "on-track":
      return "active";

    case "in-progress":
      return "active";

    case "delayed":
      return "on_hold";

    case "completed":
      return "completed";

    case "cancelled":
      return "cancelled";

    default:
      return "planning";
  }
}

function toUiStatus(status) {
  switch (status) {
    case "planning":
      return "planning";

    case "active":
      return "in-progress";

    case "on_hold":
      return "delayed";

    case "completed":
      return "completed";

    case "cancelled":
      return "delayed";

    default:
      return "planning";
  }
}

/*
|--------------------------------------------------------------------------
| Date normalization
|--------------------------------------------------------------------------
*/

function normalizeDate(value) {
  if (!value) {
    return "";
  }

  return String(value).slice(0, 10);
}

/*
|--------------------------------------------------------------------------
| Progress normalization
|--------------------------------------------------------------------------
*/

function normalizeProgress(value) {
  if (
    value === undefined ||
    value === null ||
    value === ""
  ) {
    return 0;
  }

  const numericValue = Number(value);

  if (!Number.isFinite(numericValue)) {
    return 0;
  }

  return Math.max(
    0,
    Math.min(100, numericValue)
  );
}

/*
|--------------------------------------------------------------------------
| Normalize project
|--------------------------------------------------------------------------
*/

function normalizeProject(project) {
  if (!project) {
    return null;
  }

  return {
    ...project,

    id: project.id,

    name:
      project.name || "",

    projectCode:
      project.project_code ||
      project.projectCode ||
      "",

    description:
      project.description ||
      "",

    location:
      project.location ||
      "",

    budget:
      project.budget ??
      "0",

    status:
      toUiStatus(project.status),

    /*
    |--------------------------------------------------------------------------
    | Progress
    |--------------------------------------------------------------------------
    */

    progress:
      normalizeProgress(
        project.progress
      ),

    /*
    |--------------------------------------------------------------------------
    | Client
    |--------------------------------------------------------------------------
    */

    client:
      project.client ||
      project.client_name ||
      project.clientName ||
      "",

    clientName:
      project.client_name ||
      project.clientName ||
      project.client ||
      "",

    clientId:
      project.client_id ||
      project.clientId ||
      null,

    /*
    |--------------------------------------------------------------------------
    | Manager
    |--------------------------------------------------------------------------
    */

    manager:
      project.manager ||
      project.manager_name ||
      project.managerName ||
      "",

    managerName:
      project.manager_name ||
      project.managerName ||
      project.manager ||
      "",

    managerId:
      project.manager_id ||
      project.managerId ||
      null,

    /*
    |--------------------------------------------------------------------------
    | Priority
    |--------------------------------------------------------------------------
    */

    priority:
      project.priority ||
      "Medium",

    /*
    |--------------------------------------------------------------------------
    | Dates
    |--------------------------------------------------------------------------
    */

    startDate:
      normalizeDate(
        project.start_date ||
          project.startDate
      ),

    endDate:
      normalizeDate(
        project.expected_end_date ||
          project.expectedEndDate ||
          project.endDate ||
          project.due
      ),

    due:
      normalizeDate(
        project.expected_end_date ||
          project.expectedEndDate ||
          project.endDate ||
          project.due
      ),

    expectedEndDate:
      normalizeDate(
        project.expected_end_date ||
          project.expectedEndDate ||
          project.endDate ||
          project.due
      ),

    actualEndDate:
      normalizeDate(
        project.actual_end_date ||
          project.actualEndDate
      ),

    /*
    |--------------------------------------------------------------------------
    | Timestamps
    |--------------------------------------------------------------------------
    */

    createdAt:
      project.created_at ||
      project.createdAt ||
      null,

    updatedAt:
      project.updated_at ||
      project.updatedAt ||
      null,
  };
}

/*
|--------------------------------------------------------------------------
| Convert frontend project to API payload
|--------------------------------------------------------------------------
*/

function toApiProject(project) {
  /*
  |--------------------------------------------------------------------------
  | Progress
  |--------------------------------------------------------------------------
  */

  const progress =
    normalizeProgress(
      project.progress
    );

  /*
  |--------------------------------------------------------------------------
  | Budget
  |--------------------------------------------------------------------------
  */

  let budget = null;

  if (
    project.budget !== "" &&
    project.budget !== null &&
    project.budget !== undefined
  ) {
    const numericBudget =
      Number(project.budget);

    budget = Number.isFinite(
      numericBudget
    )
      ? numericBudget
      : null;
  }

  return {
    /*
    |--------------------------------------------------------------------------
    | Basic project information
    |--------------------------------------------------------------------------
    */

    name:
      project.name?.trim() ||
      "",

    projectCode:
      project.projectCode?.trim() ||
      null,

    description:
      project.description?.trim() ||
      null,

    location:
      project.location?.trim() ||
      null,

    status:
      toApiStatus(
        project.status
      ),

    budget,

    /*
    |--------------------------------------------------------------------------
    | Progress
    |--------------------------------------------------------------------------
    |
    | THIS IS THE IMPORTANT FIX.
    |
    | Whatever the form sends, for example:
    |
    | progress: 25
    |
    | becomes:
    |
    | progress: 25
    |
    | in the API request.
    |
    */

    progress,

    /*
    |--------------------------------------------------------------------------
    | Dates
    |--------------------------------------------------------------------------
    */

    startDate:
      project.startDate ||
      null,

    expectedEndDate:
      project.expectedEndDate ||
      project.endDate ||
      project.due ||
      null,

    actualEndDate:
      project.actualEndDate ||
      null,

    /*
    |--------------------------------------------------------------------------
    | Client
    |--------------------------------------------------------------------------
    */

    clientId:
      project.clientId ||
      null,

    clientRecordId:
      project.clientRecordId ||
      project.client_record_id ||
      null,

    clientName:
      project.clientName?.trim() ||
      project.client?.trim() ||
      null,

    /*
    |--------------------------------------------------------------------------
    | Manager
    |--------------------------------------------------------------------------
    */

    managerId:
      project.managerId ||
      null,

    managerName:
      project.managerName?.trim() ||
      project.manager?.trim() ||
      null,
  };
}

/*
|--------------------------------------------------------------------------
| Normalize project member
|--------------------------------------------------------------------------
*/

function normalizeProjectMember(
  member
) {
  if (!member) {
    return null;
  }

  return {
    ...member,

    id:
      member.id,

    projectId:
      member.project_id ||
      member.projectId,

    companyMemberId:
      member.company_member_id ||
      member.companyMemberId,

    role:
      member.role ||
      "member",

    userId:
      member.user_id ||
      member.userId,

    firstName:
      member.first_name ||
      member.firstName ||
      "",

    lastName:
      member.last_name ||
      member.lastName ||
      "",

    email:
      member.email ||
      "",

    phone:
      member.phone ||
      "",

    avatarUrl:
      member.avatar_url ||
      member.avatarUrl ||
      null,

    isActive:
      member.is_active ??
      member.isActive ??
      true,

    joinedAt:
      member.joined_at ||
      member.joinedAt ||
      null,
  };
}

/*
|--------------------------------------------------------------------------
| Provider
|--------------------------------------------------------------------------
*/

export function ProjectProvider({
  children,
}) {
  const [projects, setProjects] =
    useState([]);

  const [loading, setLoading] =
    useState(true);

  const [error, setError] =
    useState(null);

  /*
  |--------------------------------------------------------------------------
  | Project members
  |--------------------------------------------------------------------------
  */

  const [
    projectMembers,
    setProjectMembers,
  ] = useState({});

  const [
    membersLoading,
    setMembersLoading,
  ] = useState(false);

  /*
  |--------------------------------------------------------------------------
  | Load projects
  |--------------------------------------------------------------------------
  */

  async function loadProjects() {
    try {
      setLoading(true);
      setError(null);

      const data =
        await getProjects();

      const normalizedProjects =
        Array.isArray(data)
          ? data
              .map(normalizeProject)
              .filter(Boolean)
          : [];

      setProjects(
        normalizedProjects
      );
    } catch (err) {
      console.error(
        "Failed to load projects:",
        err
      );

      const message =
        err.response?.data?.message ||
        err.message ||
        "Unable to load projects.";

      setError(message);
    } finally {
      setLoading(false);
    }
  }

  /*
  |--------------------------------------------------------------------------
  | Initial load
  |--------------------------------------------------------------------------
  */

  useEffect(() => {
    loadProjects();
  }, []);

  /*
  |--------------------------------------------------------------------------
  | Add project
  |--------------------------------------------------------------------------
  */

  async function addProject(
    projectData
  ) {
    try {
      setError(null);

      const payload =
        toApiProject(
          projectData
        );

      console.log(
        "Creating project with payload:",
        payload
      );

      const project =
        await createProjectApi(
          payload
        );

      const normalizedProject =
        normalizeProject(
          project
        );

      if (!normalizedProject) {
        throw new Error(
          "Invalid project response."
        );
      }

      setProjects((prev) => [
        normalizedProject,
        ...prev,
      ]);

      return normalizedProject;
    } catch (err) {
      console.error(
        "Failed to create project:",
        err
      );

      const message =
        err.response?.data?.message ||
        err.message ||
        "Unable to create project.";

      setError(message);

      throw new Error(message);
    }
  }

  /*
  |--------------------------------------------------------------------------
  | Update project
  |--------------------------------------------------------------------------
  */

  async function updateProject(
    projectId,
    projectData
  ) {
    try {
      setError(null);

      if (!projectId) {
        throw new Error(
          "Project ID is required."
        );
      }

      const payload =
        toApiProject(
          projectData
        );

      console.log(
        "Updating project with payload:",
        payload
      );

      const project =
        await updateProjectApi(
          projectId,
          payload
        );

      const normalizedProject =
        normalizeProject(
          project
        );

      if (!normalizedProject) {
        throw new Error(
          "Invalid project response."
        );
      }

      setProjects((prev) =>
        prev.map((item) =>
          item.id === projectId
            ? normalizedProject
            : item
        )
      );

      return normalizedProject;
    } catch (err) {
      console.error(
        "Failed to update project:",
        err
      );

      const message =
        err.response?.data?.message ||
        err.message ||
        "Unable to update project.";

      setError(message);

      throw new Error(message);
    }
  }

  /*
  |--------------------------------------------------------------------------
  | Delete project
  |--------------------------------------------------------------------------
  */

  async function deleteProject(
    projectId
  ) {
    try {
      setError(null);

      if (!projectId) {
        throw new Error(
          "Project ID is required."
        );
      }

      await deleteProjectApi(
        projectId
      );

      setProjects((prev) =>
        prev.filter(
          (project) =>
            project.id !== projectId
        )
      );

      setProjectMembers((prev) => {
        const next = {
          ...prev,
        };

        delete next[projectId];

        return next;
      });
    } catch (err) {
      console.error(
        "Failed to delete project:",
        err
      );

      const message =
        err.response?.data?.message ||
        err.message ||
        "Unable to delete project.";

      setError(message);

      throw new Error(message);
    }
  }

  /*
  |--------------------------------------------------------------------------
  | Load project members
  |--------------------------------------------------------------------------
  */

  async function loadProjectMembers(
    projectId
  ) {
    try {
      if (!projectId) {
        throw new Error(
          "Project ID is required."
        );
      }

      setMembersLoading(true);
      setError(null);

      const response =
        await api.get(
          `/projects/${projectId}/members`
        );

      const members =
        Array.isArray(
          response.data?.data
        )
          ? response.data.data
              .map(
                normalizeProjectMember
              )
              .filter(Boolean)
          : [];

      setProjectMembers((prev) => ({
        ...prev,
        [projectId]: members,
      }));

      return members;
    } catch (err) {
      console.error(
        "Failed to load project members:",
        err
      );

      const message =
        err.response?.data?.message ||
        err.message ||
        "Unable to load project members.";

      setError(message);

      throw new Error(message);
    } finally {
      setMembersLoading(false);
    }
  }

  /*
  |--------------------------------------------------------------------------
  | Add project member
  |--------------------------------------------------------------------------
  */

  async function addProjectMember(
    projectId,
    companyMemberId,
    role = "member"
  ) {
    try {
      if (!projectId) {
        throw new Error(
          "Project ID is required."
        );
      }

      if (!companyMemberId) {
        throw new Error(
          "Company member ID is required."
        );
      }

      setError(null);

      const response =
        await api.post(
          `/projects/${projectId}/members`,
          {
            companyMemberId,
            role,
          }
        );

      const member =
        normalizeProjectMember(
          response.data?.data
        );

      if (!member) {
        throw new Error(
          "Invalid project member response."
        );
      }

      setProjectMembers((prev) => ({
        ...prev,

        [projectId]: [
          ...(prev[projectId] || []),
          member,
        ],
      }));

      return member;
    } catch (err) {
      console.error(
        "Failed to add project member:",
        err
      );

      const message =
        err.response?.data?.message ||
        err.message ||
        "Unable to add project member.";

      setError(message);

      throw new Error(message);
    }
  }

  /*
  |--------------------------------------------------------------------------
  | Update project member
  |--------------------------------------------------------------------------
  */

  async function updateProjectMember(
    projectId,
    memberId,
    role
  ) {
    try {
      if (!projectId) {
        throw new Error(
          "Project ID is required."
        );
      }

      if (!memberId) {
        throw new Error(
          "Project member ID is required."
        );
      }

      if (!role) {
        throw new Error(
          "Role is required."
        );
      }

      setError(null);

      const response =
        await api.patch(
          `/projects/${projectId}/members/${memberId}`,
          {
            role,
          }
        );

      const updatedMember =
        normalizeProjectMember(
          response.data?.data
        );

      if (!updatedMember) {
        throw new Error(
          "Invalid project member response."
        );
      }

      setProjectMembers((prev) => ({
        ...prev,

        [projectId]:
          (
            prev[projectId] || []
          ).map(
            (member) =>
              member.id === memberId
                ? {
                    ...member,
                    ...updatedMember,
                  }
                : member
          ),
      }));

      return updatedMember;
    } catch (err) {
      console.error(
        "Failed to update project member:",
        err
      );

      const message =
        err.response?.data?.message ||
        err.message ||
        "Unable to update project member.";

      setError(message);

      throw new Error(message);
    }
  }

  /*
  |--------------------------------------------------------------------------
  | Remove project member
  |--------------------------------------------------------------------------
  */

  async function removeProjectMember(
    projectId,
    memberId
  ) {
    try {
      if (!projectId) {
        throw new Error(
          "Project ID is required."
        );
      }

      if (!memberId) {
        throw new Error(
          "Project member ID is required."
        );
      }

      setError(null);

      await api.delete(
        `/projects/${projectId}/members/${memberId}`
      );

      setProjectMembers((prev) => ({
        ...prev,

        [projectId]:
          (
            prev[projectId] || []
          ).filter(
            (member) =>
              member.id !== memberId
          ),
      }));
    } catch (err) {
      console.error(
        "Failed to remove project member:",
        err
      );

      const message =
        err.response?.data?.message ||
        err.message ||
        "Unable to remove project member.";

      setError(message);

      throw new Error(message);
    }
  }

  /*
  |--------------------------------------------------------------------------
  | Get loaded project members
  |--------------------------------------------------------------------------
  */

  function getProjectMembers(
    projectId
  ) {
    if (!projectId) {
      return [];
    }

    return (
      projectMembers[projectId] ||
      []
    );
  }

  /*
  |--------------------------------------------------------------------------
  | Context value
  |--------------------------------------------------------------------------
  */

  const value = useMemo(
    () => ({
      /*
      | Projects
      */

      projects,
      loading,
      error,

      setProjects,
      loadProjects,

      addProject,
      updateProject,
      deleteProject,

      /*
      | Project members
      */

      projectMembers,
      membersLoading,

      loadProjectMembers,
      getProjectMembers,
      addProjectMember,
      updateProjectMember,
      removeProjectMember,
    }),
    [
      projects,
      loading,
      error,
      projectMembers,
      membersLoading,
    ]
  );

  return (
    <ProjectContext.Provider
      value={value}
    >
      {children}
    </ProjectContext.Provider>
  );
}

/*
|--------------------------------------------------------------------------
| Hook
|--------------------------------------------------------------------------
*/

export function useProjects() {
  const context =
    useContext(
      ProjectContext
    );

  if (!context) {
    throw new Error(
      "useProjects must be used inside ProjectProvider."
    );
  }

  return context;
}