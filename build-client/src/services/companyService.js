import api from "./api";

function normalizeError(error, fallbackMessage) {
  const responseData = error?.response?.data;
  const message = responseData?.message || error?.message || fallbackMessage;
  const normalized = new Error(message);
  normalized.status = error?.response?.status;
  normalized.code = responseData?.code;
  normalized.response = error?.response;
  return normalized;
}

export async function getMyCompanies() {
  try {
    const response = await api.get("/companies");
    return response?.data?.data ?? [];
  } catch (error) {
    throw normalizeError(error, "Unable to load your companies.");
  }
}

export async function switchCompany(companyId) {
  if (!companyId) {
    throw new Error("Company ID is required.");
  }

  try {
    const response = await api.post(
      `/companies/${encodeURIComponent(companyId)}/switch`
    );

    const data = response?.data?.data;

    if (!data?.token) {
      throw new Error("Workspace switch succeeded but no session token was returned.");
    }

    return data;
  } catch (error) {
    throw normalizeError(error, "Unable to switch workspace.");
  }
}

export async function createCompany({ name, email, phone, address }) {
  if (typeof name !== "string" || !name.trim()) {
    throw new Error("Company name is required.");
  }

  try {
    const response = await api.post("/companies", {
      name: name.trim(),
      email: email?.trim() || null,
      phone: phone?.trim() || null,
      address: address?.trim() || null,
    });

    const data = response?.data?.data;

    if (!data?.token) {
      throw new Error("Company was created but no session token was returned.");
    }

    return data;
  } catch (error) {
    throw normalizeError(error, "Unable to create the company.");
  }
}

export async function getCompanyMembers() {
  try {
    const response = await api.get("/company-members");
    return response?.data?.data ?? response?.data?.members ?? response?.data?.users ?? response?.data ?? [];
  } catch (error) {
    throw normalizeError(error, "Unable to load company members.");
  }
}

export async function createCompanyMember({ firstName, lastName, email, phone, role }) {
  if (typeof firstName !== "string" || !firstName.trim()) throw new Error("First name is required.");
  if (typeof lastName !== "string" || !lastName.trim()) throw new Error("Last name is required.");
  if (typeof email !== "string" || !email.trim()) throw new Error("Email is required.");
  if (typeof role !== "string" || !role.trim()) throw new Error("Please select a role.");

  try {
    const response = await api.post("/company-members", {
      firstName: firstName.trim(),
      lastName: lastName.trim(),
      email: email.trim().toLowerCase(),
      phone: typeof phone === "string" && phone.trim() ? phone.trim() : null,
      role: role.trim().toLowerCase(),
    });
    return response?.data?.data ?? response?.data ?? null;
  } catch (error) {
    throw normalizeError(error, "Unable to create company member.");
  }
}

export async function deleteCompanyMember(companyMemberId) {
  if (!companyMemberId) throw new Error("Company member ID is required.");
  try {
    const response = await api.delete(`/company-members/${encodeURIComponent(companyMemberId)}`);
    return response?.data?.data ?? response?.data ?? null;
  } catch (error) {
    throw normalizeError(error, "Unable to remove company member.");
  }
}

export async function resendCompanyInvitation(companyMemberId) {
  if (!companyMemberId) throw new Error("Company member ID is required.");
  try {
    const response = await api.post(`/invitations/resend/${encodeURIComponent(companyMemberId)}`);
    return response?.data?.data ?? response?.data ?? null;
  } catch (error) {
    throw normalizeError(error, "Unable to resend the invitation.");
  }
}
