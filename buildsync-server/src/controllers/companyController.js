import {
  createCompany,
  listUserCompanies,
  switchCompany,
} from "../services/companyService.js";

export async function list(req, res) {
  try {
    const companies = await listUserCompanies(req.user.id);

    return res.status(200).json({
      success: true,
      data: companies,
    });
  } catch (error) {
    console.error("List companies error:", error);

    return res.status(error.statusCode || 500).json({
      success: false,
      message: error.message || "Unable to retrieve your companies.",
      code: error.code,
    });
  }
}

export async function create(req, res) {
  try {
    const { name, email, phone, address } = req.body || {};

    const result = await createCompany({
      userId: req.user.id,
      name,
      email,
      phone,
      address,
    });

    return res.status(201).json({
      success: true,
      message: "Company created successfully.",
      data: result,
    });
  } catch (error) {
    console.error("Create company error:", error);

    return res.status(error.statusCode || 500).json({
      success: false,
      message: error.message || "Unable to create the company.",
      code: error.code,
    });
  }
}

export async function switchWorkspace(req, res) {
  try {
    const result = await switchCompany({
      userId: req.user.id,
      companyId: req.params.companyId,
    });

    return res.status(200).json({
      success: true,
      message: "Workspace switched successfully.",
      data: result,
    });
  } catch (error) {
    console.error("Switch company error:", error);

    return res.status(error.statusCode || 500).json({
      success: false,
      message: error.message || "Unable to switch company.",
      code: error.code,
    });
  }
}
