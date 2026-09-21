import api from "@/services/api";

function getResponseData(response) {
  return (
    response?.data?.data ??
    response?.data ??
    []
  );
}

export async function getProjectMembers(
  projectId
) {
  if (!projectId) {
    throw new Error(
      "Project ID is required."
    );
  }

  const response = await api.get(
    `/projects/${projectId}/members`
  );

  return getResponseData(response);
}

export async function getCompanyMembers() {
  const response = await api.get(
    "/company-members"
  );

  return getResponseData(response);
}

export async function createCompanyMember({
  firstName,
  lastName,
  email,
  phone,
  role,
}) {
  if (!firstName?.trim()) {
    throw new Error(
      "First name is required."
    );
  }

  if (!lastName?.trim()) {
    throw new Error(
      "Last name is required."
    );
  }

  if (!email?.trim()) {
    throw new Error(
      "Email is required."
    );
  }

  const response = await api.post(
    "/company-members",
    {
      firstName:
        firstName.trim(),

      lastName:
        lastName.trim(),

      email:
        email.trim().toLowerCase(),

      phone:
        phone?.trim() || null,

      role:
        role || "member",
    }
  );

  return getResponseData(response);
}

export async function addProjectMember({
  projectId,
  companyMemberId,
  role,
}) {
  if (!projectId) {
    throw new Error(
      "Project ID is required."
    );
  }

  if (!companyMemberId) {
    throw new Error(
      "Company member is required."
    );
  }

  const response = await api.post(
    `/projects/${projectId}/members`,
    {
      companyMemberId,
      role,
    }
  );

  return getResponseData(response);
}

export async function updateProjectMember({
  projectId,
  memberId,
  role,
}) {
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

  const response = await api.patch(
    `/projects/${projectId}/members/${memberId}`,
    {
      role,
    }
  );

  return getResponseData(response);
}

export async function removeProjectMember({
  projectId,
  memberId,
}) {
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

  const response = await api.delete(
    `/projects/${projectId}/members/${memberId}`
  );

  return getResponseData(response);
}