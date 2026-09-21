import pool from "../config/database.js";

const CLIENT_BASE_SELECT = `
  SELECT
    c.id,
    c.company_id,
    c.client_type,
    c.first_name,
    c.last_name,
    c.company_name,
    c.email,
    c.phone,
    c.secondary_phone,
    c.address,
    c.city,
    c.state,
    c.country,
    c.registration_number,
    c.tax_id,
    c.industry,
    c.website,
    c.status,
    c.assigned_manager_id,
    c.portal_user_id,
    c.notes,
    c.created_by,
    c.created_at,
    c.updated_at,
    manager.first_name AS manager_first_name,
    manager.last_name AS manager_last_name,
    manager.email AS manager_email,
    COALESCE(projects.project_count, 0) AS project_count,
    COALESCE(projects.contract_value, 0) AS contract_value,
    COALESCE(projects.paid_value, 0) AS paid_value,
    COALESCE(projects.outstanding_value, 0) AS outstanding_value,
    COALESCE(activity.last_activity_at, c.created_at) AS last_activity_at
  FROM clients c
  LEFT JOIN users manager ON manager.id = c.assigned_manager_id
  LEFT JOIN LATERAL (
    SELECT
      COUNT(*)::int AS project_count,
      COALESCE(SUM(COALESCE(p.budget, 0)), 0) AS contract_value,
      COALESCE((
        SELECT SUM(cp.amount)
        FROM client_payments cp
        WHERE cp.client_id = c.id
      ), 0) AS paid_value,
      COALESCE(SUM(COALESCE(p.budget, 0)), 0) - COALESCE((
        SELECT SUM(cp.amount)
        FROM client_payments cp
        WHERE cp.client_id = c.id
      ), 0) AS outstanding_value
    FROM projects p
    WHERE p.client_record_id = c.id
      AND p.company_id = c.company_id
  ) projects ON TRUE
  LEFT JOIN LATERAL (
    SELECT MAX(ca.created_at) AS last_activity_at
    FROM client_activity ca
    WHERE ca.client_id = c.id
  ) activity ON TRUE
`;

function normalizeNullable(value) {
  if (value === undefined || value === null) return null;
  const valueString = String(value).trim();
  return valueString || null;
}

function assertClientIdentity({ clientType, firstName, companyName }) {
  if (clientType === "company" && !companyName) {
    const error = new Error("Company name is required for company clients.");
    error.statusCode = 400;
    throw error;
  }

  if (clientType === "individual" && !firstName) {
    const error = new Error("First name is required for individual clients.");
    error.statusCode = 400;
    throw error;
  }
}

export async function listClients(companyId) {
  const result = await pool.query(`
    ${CLIENT_BASE_SELECT}
    WHERE c.company_id = $1
    ORDER BY c.created_at DESC
  `, [companyId]);
  return result.rows;
}

export async function getClientById(clientId, companyId) {
  const result = await pool.query(`
    ${CLIENT_BASE_SELECT}
    WHERE c.id = $1 AND c.company_id = $2
    LIMIT 1
  `, [clientId, companyId]);
  return result.rows[0] || null;
}

export async function createClient({ companyId, userId, data }) {
  const clientType = data.clientType === "company" ? "company" : "individual";
  const firstName = normalizeNullable(data.firstName);
  const lastName = normalizeNullable(data.lastName);
  const companyName = normalizeNullable(data.companyName);
  assertClientIdentity({ clientType, firstName, companyName });

  const result = await pool.query(`
    INSERT INTO clients (
      company_id, client_type, first_name, last_name, company_name,
      email, phone, secondary_phone, address, city, state, country,
      registration_number, tax_id, industry, website, status,
      assigned_manager_id, notes, created_by
    ) VALUES (
      $1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14,$15,$16,$17,$18,$19,$20
    )
    RETURNING id
  `, [
    companyId, clientType, firstName, lastName, companyName,
    normalizeNullable(data.email), normalizeNullable(data.phone),
    normalizeNullable(data.secondaryPhone), normalizeNullable(data.address),
    normalizeNullable(data.city), normalizeNullable(data.state), normalizeNullable(data.country),
    normalizeNullable(data.registrationNumber), normalizeNullable(data.taxId),
    normalizeNullable(data.industry), normalizeNullable(data.website),
    data.status || "active", normalizeNullable(data.assignedManagerId),
    normalizeNullable(data.notes), userId,
  ]);

  const client = await getClientById(result.rows[0].id, companyId);
  await recordClientActivity({ companyId, clientId: client.id, actorId: userId, activityType: "client_created", title: "Client created", description: `${getClientDisplayName(client)} was added to SiteVoxa.` });
  return client;
}

export async function updateClient({ clientId, companyId, userId, data }) {
  const current = await getClientById(clientId, companyId);
  if (!current) return null;

  const clientType = data.clientType ? (data.clientType === "company" ? "company" : "individual") : current.client_type;
  const firstName = data.firstName !== undefined ? normalizeNullable(data.firstName) : current.first_name;
  const companyName = data.companyName !== undefined ? normalizeNullable(data.companyName) : current.company_name;
  assertClientIdentity({ clientType, firstName, companyName });

  await pool.query(`
    UPDATE clients SET
      client_type = $1,
      first_name = $2,
      last_name = $3,
      company_name = $4,
      email = $5,
      phone = $6,
      secondary_phone = $7,
      address = $8,
      city = $9,
      state = $10,
      country = $11,
      registration_number = $12,
      tax_id = $13,
      industry = $14,
      website = $15,
      status = $16,
      assigned_manager_id = $17,
      notes = $18,
      updated_at = NOW()
    WHERE id = $19 AND company_id = $20
  `, [
    clientType,
    firstName,
    data.lastName !== undefined ? normalizeNullable(data.lastName) : current.last_name,
    companyName,
    data.email !== undefined ? normalizeNullable(data.email) : current.email,
    data.phone !== undefined ? normalizeNullable(data.phone) : current.phone,
    data.secondaryPhone !== undefined ? normalizeNullable(data.secondaryPhone) : current.secondary_phone,
    data.address !== undefined ? normalizeNullable(data.address) : current.address,
    data.city !== undefined ? normalizeNullable(data.city) : current.city,
    data.state !== undefined ? normalizeNullable(data.state) : current.state,
    data.country !== undefined ? normalizeNullable(data.country) : current.country,
    data.registrationNumber !== undefined ? normalizeNullable(data.registrationNumber) : current.registration_number,
    data.taxId !== undefined ? normalizeNullable(data.taxId) : current.tax_id,
    data.industry !== undefined ? normalizeNullable(data.industry) : current.industry,
    data.website !== undefined ? normalizeNullable(data.website) : current.website,
    data.status || current.status,
    data.assignedManagerId !== undefined ? normalizeNullable(data.assignedManagerId) : current.assigned_manager_id,
    data.notes !== undefined ? normalizeNullable(data.notes) : current.notes,
    clientId,
    companyId,
  ]);

  const client = await getClientById(clientId, companyId);
  await recordClientActivity({ companyId, clientId, actorId: userId, activityType: "client_updated", title: "Client details updated", description: `${getClientDisplayName(client)} was updated.` });
  return client;
}

export async function archiveClient({ clientId, companyId, userId }) {
  const client = await getClientById(clientId, companyId);
  if (!client) return null;

  await pool.query(`UPDATE clients SET status = 'archived', updated_at = NOW() WHERE id = $1 AND company_id = $2`, [clientId, companyId]);
  await recordClientActivity({ companyId, clientId, actorId: userId, activityType: "client_archived", title: "Client archived", description: `${getClientDisplayName(client)} was archived.` });
  return getClientById(clientId, companyId);
}

export async function getClientProfile(clientId, companyId) {
  const client = await getClientById(clientId, companyId);
  if (!client) return null;

  const [projects, payments, contacts, notes, activity, documents] = await Promise.all([
    pool.query(`
      SELECT p.id, p.name, p.project_code, p.status, p.progress, p.budget,
             p.location, p.start_date, p.expected_end_date, p.client_record_id
      FROM projects p
      WHERE p.company_id = $1 AND p.client_record_id = $2
      ORDER BY p.created_at DESC
    `, [companyId, clientId]),
    pool.query(`
      SELECT cp.id, cp.amount, cp.payment_date, cp.payment_method,
             cp.reference_number, cp.notes, cp.project_id, p.name AS project_name,
             u.first_name AS recorded_by_first_name, u.last_name AS recorded_by_last_name
      FROM client_payments cp
      LEFT JOIN projects p ON p.id = cp.project_id AND p.company_id = cp.company_id
      INNER JOIN users u ON u.id = cp.recorded_by
      WHERE cp.company_id = $1 AND cp.client_id = $2
      ORDER BY cp.payment_date DESC, cp.created_at DESC
    `, [companyId, clientId]),
    pool.query(`SELECT * FROM client_contacts WHERE client_id = $1 ORDER BY is_primary DESC, created_at ASC`, [clientId]),
    pool.query(`
      SELECT n.id, n.body, n.created_at, n.updated_at,
             u.first_name AS created_by_first_name, u.last_name AS created_by_last_name
      FROM client_notes n INNER JOIN users u ON u.id = n.created_by
      WHERE n.client_id = $1 ORDER BY n.created_at DESC
    `, [clientId]),
    pool.query(`
      SELECT a.id, a.activity_type, a.title, a.description, a.metadata,
             a.project_id, a.created_at,
             u.first_name AS actor_first_name, u.last_name AS actor_last_name,
             p.name AS project_name
      FROM client_activity a
      LEFT JOIN users u ON u.id = a.actor_id
      LEFT JOIN projects p ON p.id = a.project_id AND p.company_id = a.company_id
      WHERE a.company_id = $1 AND a.client_id = $2
      ORDER BY a.created_at DESC LIMIT 100
    `, [companyId, clientId]),
    pool.query(`
      SELECT id, name, file_name, document_type, description, file_size, mime_type,
             storage_provider, created_at, updated_at
      FROM client_documents
      WHERE company_id = $1 AND client_id = $2
      ORDER BY created_at DESC
    `, [companyId, clientId]),
  ]);

  const projectRows = projects.rows;
  const contractValue = projectRows.reduce((sum, project) => sum + Number(project.budget || 0), 0);
  const paidValue = payments.rows.reduce((sum, payment) => sum + Number(payment.amount || 0), 0);

  return {
    ...client,
    projects: projectRows,
    payments: payments.rows,
    contacts: contacts.rows,
    notes: notes.rows,
    activity: activity.rows,
    documents: documents.rows,
    financial: {
      contractValue,
      paidValue,
      outstandingValue: Math.max(contractValue - paidValue, 0),
      paymentProgress: contractValue > 0 ? Math.min((paidValue / contractValue) * 100, 100) : 0,
    },
  };
}

export async function createContact({ clientId, companyId, data }) {
  const client = await getClientById(clientId, companyId);
  if (!client) return null;

  const firstName = normalizeNullable(data.firstName);
  if (!firstName) {
    const error = new Error("Contact first name is required.");
    error.statusCode = 400;
    throw error;
  }

  if (data.isPrimary) {
    await pool.query(`UPDATE client_contacts SET is_primary = FALSE WHERE client_id = $1`, [clientId]);
  }

  const contactResult = await pool.query(`
    INSERT INTO client_contacts (client_id, first_name, last_name, role_title, email, phone, is_primary, notes)
    VALUES ($1,$2,$3,$4,$5,$6,$7,$8) RETURNING *
  `, [clientId, firstName, normalizeNullable(data.lastName), normalizeNullable(data.roleTitle), normalizeNullable(data.email), normalizeNullable(data.phone), Boolean(data.isPrimary), normalizeNullable(data.notes)]);
  return contactResult.rows[0];
}

export async function addNote({ clientId, companyId, userId, body }) {
  const client = await getClientById(clientId, companyId);
  if (!client) return null;
  const text = normalizeNullable(body);
  if (!text) {
    const error = new Error("Note cannot be empty.");
    error.statusCode = 400;
    throw error;
  }
  const result = await pool.query(`INSERT INTO client_notes (client_id, body, created_by) VALUES ($1,$2,$3) RETURNING *`, [clientId, text, userId]);
  await recordClientActivity({ companyId, clientId, actorId: userId, activityType: "note_added", title: "Internal note added", description: text.slice(0, 180) });
  return result.rows[0];
}

export async function recordPayment({ clientId, companyId, userId, data }) {
  const client = await getClientById(clientId, companyId);
  if (!client) return null;
  const amount = Number(data.amount);
  if (!Number.isFinite(amount) || amount <= 0) {
    const error = new Error("Payment amount must be greater than zero.");
    error.statusCode = 400;
    throw error;
  }

  if (data.projectId) {
    const projectCheck = await pool.query(`SELECT id FROM projects WHERE id = $1 AND company_id = $2 AND client_record_id = $3 LIMIT 1`, [data.projectId, companyId, clientId]);
    if (!projectCheck.rows[0]) {
      const error = new Error("The selected project does not belong to this client.");
      error.statusCode = 400;
      throw error;
    }
  }

  const result = await pool.query(`
    INSERT INTO client_payments (company_id, client_id, project_id, amount, payment_date, payment_method, reference_number, notes, recorded_by)
    VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9) RETURNING id
  `, [companyId, clientId, data.projectId || null, amount, data.paymentDate || new Date().toISOString().slice(0, 10), data.paymentMethod || "bank_transfer", normalizeNullable(data.referenceNumber), normalizeNullable(data.notes), userId]);

  await recordClientActivity({ companyId, clientId, projectId: data.projectId || null, actorId: userId, activityType: "payment_recorded", title: "Payment recorded", description: `₦${amount.toLocaleString("en-NG")} payment recorded.` });
  return result.rows[0];
}

export async function linkProject({ clientId, projectId, companyId, userId }) {
  const client = await getClientById(clientId, companyId);
  if (!client) return null;

  const project = await pool.query(`SELECT id, name FROM projects WHERE id = $1 AND company_id = $2 LIMIT 1`, [projectId, companyId]);
  if (!project.rows[0]) return null;

  await pool.query(`UPDATE projects SET client_record_id = $1, updated_at = NOW() WHERE id = $2 AND company_id = $3`, [clientId, projectId, companyId]);
  await recordClientActivity({ companyId, clientId, projectId, actorId: userId, activityType: "project_linked", title: "Project linked", description: `${project.rows[0].name} was linked to ${getClientDisplayName(client)}.` });
  return project.rows[0];
}

export async function recordClientActivity({ companyId, clientId, projectId = null, actorId = null, activityType, title, description = null, metadata = {} }) {
  await pool.query(`
    INSERT INTO client_activity (company_id, client_id, project_id, activity_type, title, description, metadata, actor_id)
    VALUES ($1,$2,$3,$4,$5,$6,$7,$8)
  `, [companyId, clientId, projectId, activityType, title, description, metadata, actorId]);
}

export function getClientDisplayName(client) {
  if (!client) return "Client";
  if (client.client_type === "company") return client.company_name || "Company client";
  return [client.first_name, client.last_name].filter(Boolean).join(" ") || "Individual client";
}

export async function getClientDashboard(companyId) {
  const result = await pool.query(`
    SELECT
      COUNT(*)::int AS total_clients,
      COUNT(*) FILTER (WHERE status = 'active')::int AS active_clients,
      COUNT(*) FILTER (WHERE status = 'inactive')::int AS inactive_clients,
      COUNT(*) FILTER (WHERE status = 'archived')::int AS archived_clients,
      COALESCE(SUM(projects.contract_value), 0) AS total_contract_value,
      COALESCE(SUM(projects.paid_value), 0) AS total_paid_value,
      COALESCE(SUM(projects.outstanding_value), 0) AS total_outstanding_value
    FROM clients c
    LEFT JOIN LATERAL (
      SELECT
        COALESCE(SUM(COALESCE(p.budget, 0)), 0) AS contract_value,
        COALESCE((SELECT SUM(cp.amount) FROM client_payments cp WHERE cp.client_id = c.id), 0) AS paid_value,
        COALESCE(SUM(COALESCE(p.budget, 0)), 0) - COALESCE((SELECT SUM(cp.amount) FROM client_payments cp WHERE cp.client_id = c.id), 0) AS outstanding_value
      FROM projects p
      WHERE p.client_record_id = c.id AND p.company_id = c.company_id
    ) projects ON TRUE
    WHERE c.company_id = $1
  `, [companyId]);
  return result.rows[0];
}
