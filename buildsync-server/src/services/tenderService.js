import pool from "../config/database.js";

/*
|--------------------------------------------------------------------------
| HELPERS
|--------------------------------------------------------------------------
*/

function createHttpError(message, statusCode = 400) {
  const error = new Error(message);
  error.statusCode = statusCode;
  return error;
}

function normalizeLimit(value, fallback = 50, maximum = 100) {
  const parsed = Number.parseInt(value, 10);

  if (!Number.isFinite(parsed) || parsed <= 0) {
    return fallback;
  }

  return Math.min(parsed, maximum);
}

function normalizeOffset(value) {
  const parsed = Number.parseInt(value, 10);

  if (!Number.isFinite(parsed) || parsed < 0) {
    return 0;
  }

  return parsed;
}

function nullableText(value) {
  if (value === undefined || value === null) {
    return null;
  }

  const trimmed = String(value).trim();

  return trimmed || null;
}

function nullableNumber(value) {
  if (value === undefined || value === null || value === "") {
    return null;
  }

  const number = Number(value);

  if (!Number.isFinite(number)) {
    throw createHttpError("Invalid numeric value.");
  }

  return number;
}

const TENDER_STATUSES = new Set([
  "draft",
  "reviewing",
  "preparing",
  "submitted",
  "won",
  "lost",
  "cancelled",
]);

const TENDER_PRIORITIES = new Set([
  "low",
  "normal",
  "high",
  "urgent",
]);

/*
|--------------------------------------------------------------------------
| VERIFY COMPANY RESOURCES
|--------------------------------------------------------------------------
*/

async function verifyClient(client, companyId, clientId) {
  if (!clientId) {
    return null;
  }

  const result = await client.query(
    `
      SELECT id
      FROM clients
      WHERE id = $1
        AND company_id = $2
      LIMIT 1
    `,
    [clientId, companyId]
  );

  if (!result.rows[0]) {
    throw createHttpError("Client not found.", 404);
  }

  return result.rows[0];
}

async function verifyOpportunity(client, companyId, opportunityId) {
  if (!opportunityId) {
    return null;
  }

  const result = await client.query(
    `
      SELECT id, name, client_name, contact_email, estimated_value
      FROM crm_opportunities
      WHERE id = $1
        AND company_id = $2
      LIMIT 1
    `,
    [opportunityId, companyId]
  );

  if (!result.rows[0]) {
    throw createHttpError("CRM opportunity not found.", 404);
  }

  return result.rows[0];
}

async function verifyAssignedUser(client, companyId, userId) {
  if (!userId) {
    return null;
  }

  const result = await client.query(
    `
      SELECT u.id
      FROM users u
      JOIN company_members cm
        ON cm.user_id = u.id
      WHERE u.id = $1
        AND cm.company_id = $2
      LIMIT 1
    `,
    [userId, companyId]
  );

  if (!result.rows[0]) {
    throw createHttpError("Assigned user is not a member of this company.", 404);
  }

  return result.rows[0];
}

/*
|--------------------------------------------------------------------------
| ACTIVITY
|--------------------------------------------------------------------------
*/

async function recordTenderActivity(
  client,
  {
    companyId,
    tenderId,
    userId,
    activityType,
    message,
    metadata = {},
  }
) {
  await client.query(
    `
      INSERT INTO tender_activities (
        company_id,
        tender_id,
        user_id,
        activity_type,
        message,
        metadata
      )
      VALUES ($1, $2, $3, $4, $5, $6::jsonb)
    `,
    [
      companyId,
      tenderId,
      userId || null,
      activityType,
      message,
      JSON.stringify(metadata || {}),
    ]
  );
}

/*
|--------------------------------------------------------------------------
| TENDER SELECT
|--------------------------------------------------------------------------
*/

const tenderSelect = `
  SELECT
    t.id,
    t.company_id,
    t.opportunity_id,
    t.client_id,
    t.project_id,
    t.tender_number,
    t.title,
    t.description,
    t.location,
    t.client_name,
    t.contact_name,
    t.contact_email,
    t.contact_phone,
    t.estimated_value,
    t.bid_amount,
    t.issue_date,
    t.deadline,
    t.submitted_at,
    t.decision_date,
    t.status,
    t.priority,
    t.assigned_to,
    t.requirements,
    t.submission_method,
    t.submission_reference,
    t.loss_reason,
    t.notes,
    t.created_by,
    t.created_at,
    t.updated_at,

    co.name AS opportunity_name,

    CASE
      WHEN c.client_type = 'company' THEN c.company_name
      ELSE TRIM(CONCAT_WS(' ', c.first_name, c.last_name))
    END AS linked_client_name,

    TRIM(CONCAT_WS(' ', au.first_name, au.last_name)) AS assigned_to_name,

    p.name AS project_name,
    p.project_code

  FROM tenders t

  LEFT JOIN crm_opportunities co
    ON co.id = t.opportunity_id
    AND co.company_id = t.company_id

  LEFT JOIN clients c
    ON c.id = t.client_id
    AND c.company_id = t.company_id

  LEFT JOIN users au
    ON au.id = t.assigned_to

  LEFT JOIN projects p
    ON p.id = t.project_id
    AND p.company_id = t.company_id
`;

/*
|--------------------------------------------------------------------------
| GET TENDERS
|--------------------------------------------------------------------------
*/

export async function getTenders(
  companyId,
  {
    status,
    priority,
    clientId,
    opportunityId,
    search,
    limit = 50,
    offset = 0,
  } = {}
) {
  const values = [companyId];
  const conditions = ["t.company_id = $1"];

  if (status) {
    values.push(status);
    conditions.push(`t.status = $${values.length}`);
  }

  if (priority) {
    values.push(priority);
    conditions.push(`t.priority = $${values.length}`);
  }

  if (clientId) {
    values.push(clientId);
    conditions.push(`t.client_id = $${values.length}`);
  }

  if (opportunityId) {
    values.push(opportunityId);
    conditions.push(`t.opportunity_id = $${values.length}`);
  }

  if (search) {
    values.push(`%${String(search).trim()}%`);

    conditions.push(`
      (
        t.title ILIKE $${values.length}
        OR t.tender_number ILIKE $${values.length}
        OR t.client_name ILIKE $${values.length}
        OR t.location ILIKE $${values.length}
      )
    `);
  }

  values.push(normalizeLimit(limit));
  const limitParameter = values.length;

  values.push(normalizeOffset(offset));
  const offsetParameter = values.length;

  const result = await pool.query(
    `
      ${tenderSelect}

      WHERE ${conditions.join(" AND ")}

      ORDER BY
        CASE
          WHEN t.deadline IS NULL THEN 1
          ELSE 0
        END,
        t.deadline ASC,
        t.created_at DESC

      LIMIT $${limitParameter}
      OFFSET $${offsetParameter}
    `,
    values
  );

  return result.rows;
}

/*
|--------------------------------------------------------------------------
| GET TENDER
|--------------------------------------------------------------------------
*/

export async function getTenderById(tenderId, companyId) {
  const result = await pool.query(
    `
      ${tenderSelect}

      WHERE t.id = $1
        AND t.company_id = $2

      LIMIT 1
    `,
    [tenderId, companyId]
  );

  if (!result.rows[0]) {
    throw createHttpError("Tender not found.", 404);
  }

  return result.rows[0];
}

/*
|--------------------------------------------------------------------------
| CREATE TENDER
|--------------------------------------------------------------------------
*/

export async function createTender(
  companyId,
  userId,
  {
    opportunityId,
    clientId,
    tenderNumber,
    title,
    description,
    location,
    clientName,
    contactName,
    contactEmail,
    contactPhone,
    estimatedValue = 0,
    bidAmount,
    issueDate,
    deadline,
    status = "draft",
    priority = "normal",
    assignedTo,
    requirements,
    submissionMethod,
    submissionReference,
    notes,
  }
) {
  if (!title || !String(title).trim()) {
    throw createHttpError("Tender title is required.");
  }

  if (!TENDER_STATUSES.has(status)) {
    throw createHttpError("Invalid tender status.");
  }

  if (!TENDER_PRIORITIES.has(priority)) {
    throw createHttpError("Invalid tender priority.");
  }

  const client = await pool.connect();

  try {
    await client.query("BEGIN");

    await verifyClient(client, companyId, clientId);
    const opportunity = await verifyOpportunity(client, companyId, opportunityId);
    await verifyAssignedUser(client, companyId, assignedTo);

    const finalClientName =
      nullableText(clientName) ||
      nullableText(opportunity?.client_name);

    const finalContactEmail =
      nullableText(contactEmail) ||
      nullableText(opportunity?.contact_email);

    const finalEstimatedValue =
      estimatedValue === undefined || estimatedValue === null || estimatedValue === ""
        ? Number(opportunity?.estimated_value || 0)
        : Number(estimatedValue);

    if (!Number.isFinite(finalEstimatedValue) || finalEstimatedValue < 0) {
      throw createHttpError("Estimated value must be zero or greater.");
    }

    const finalBidAmount = nullableNumber(bidAmount);

    if (finalBidAmount !== null && finalBidAmount < 0) {
      throw createHttpError("Bid amount must be zero or greater.");
    }

    const result = await client.query(
      `
        INSERT INTO tenders (
          company_id,
          opportunity_id,
          client_id,
          tender_number,
          title,
          description,
          location,
          client_name,
          contact_name,
          contact_email,
          contact_phone,
          estimated_value,
          bid_amount,
          issue_date,
          deadline,
          status,
          priority,
          assigned_to,
          requirements,
          submission_method,
          submission_reference,
          notes,
          created_by
        )
        VALUES (
          $1, $2, $3, $4, $5, $6, $7, $8,
          $9, $10, $11, $12, $13, $14, $15,
          $16, $17, $18, $19, $20, $21, $22, $23
        )
        RETURNING *
      `,
      [
        companyId,
        opportunityId || null,
        clientId || null,
        nullableText(tenderNumber),
        String(title).trim(),
        nullableText(description),
        nullableText(location),
        finalClientName,
        nullableText(contactName),
        finalContactEmail,
        nullableText(contactPhone),
        finalEstimatedValue,
        finalBidAmount,
        issueDate || null,
        deadline || null,
        status,
        priority,
        assignedTo || null,
        nullableText(requirements),
        nullableText(submissionMethod),
        nullableText(submissionReference),
        nullableText(notes),
        userId,
      ]
    );

    const tender = result.rows[0];

    if (opportunityId) {
      await client.query(
        `
          UPDATE crm_opportunities
          SET
            tender_id = $1,
            updated_at = NOW()
          WHERE id = $2
            AND company_id = $3
        `,
        [tender.id, opportunityId, companyId]
      );
    }

    await recordTenderActivity(client, {
      companyId,
      tenderId: tender.id,
      userId,
      activityType: "created",
      message: "Tender created.",
      metadata: {
        status,
        priority,
      },
    });

    await client.query("COMMIT");

    return getTenderById(tender.id, companyId);
  } catch (error) {
    await client.query("ROLLBACK");

    if (error?.code === "23505") {
      throw createHttpError("Tender number or opportunity is already linked to another tender.", 409);
    }

    throw error;
  } finally {
    client.release();
  }
}

/*
|--------------------------------------------------------------------------
| UPDATE TENDER
|--------------------------------------------------------------------------
*/

export async function updateTender(
  tenderId,
  companyId,
  userId,
  updates = {}
) {
  const existing = await getTenderById(tenderId, companyId);

  const status =
    updates.status !== undefined
      ? updates.status
      : existing.status;

  const priority =
    updates.priority !== undefined
      ? updates.priority
      : existing.priority;

  if (!TENDER_STATUSES.has(status)) {
    throw createHttpError("Invalid tender status.");
  }

  if (!TENDER_PRIORITIES.has(priority)) {
    throw createHttpError("Invalid tender priority.");
  }

  const title =
    updates.title !== undefined
      ? String(updates.title || "").trim()
      : existing.title;

  if (!title) {
    throw createHttpError("Tender title is required.");
  }

  const estimatedValue =
    updates.estimatedValue !== undefined
      ? Number(updates.estimatedValue)
      : Number(existing.estimated_value || 0);

  if (!Number.isFinite(estimatedValue) || estimatedValue < 0) {
    throw createHttpError("Estimated value must be zero or greater.");
  }

  const bidAmount =
    updates.bidAmount !== undefined
      ? nullableNumber(updates.bidAmount)
      : existing.bid_amount;

  if (bidAmount !== null && Number(bidAmount) < 0) {
    throw createHttpError("Bid amount must be zero or greater.");
  }

  const opportunityId =
    updates.opportunityId !== undefined
      ? updates.opportunityId || null
      : existing.opportunity_id;

  const clientId =
    updates.clientId !== undefined
      ? updates.clientId || null
      : existing.client_id;

  const assignedTo =
    updates.assignedTo !== undefined
      ? updates.assignedTo || null
      : existing.assigned_to;

  const client = await pool.connect();

  try {
    await client.query("BEGIN");

    await verifyClient(client, companyId, clientId);
    await verifyOpportunity(client, companyId, opportunityId);
    await verifyAssignedUser(client, companyId, assignedTo);

    const result = await client.query(
      `
        UPDATE tenders

        SET
          opportunity_id = $1,
          client_id = $2,
          tender_number = $3,
          title = $4,
          description = $5,
          location = $6,
          client_name = $7,
          contact_name = $8,
          contact_email = $9,
          contact_phone = $10,
          estimated_value = $11,
          bid_amount = $12,
          issue_date = $13,
          deadline = $14,
          status = $15,
          priority = $16,
          assigned_to = $17,
          requirements = $18,
          submission_method = $19,
          submission_reference = $20,
          loss_reason = $21,
          notes = $22

        WHERE id = $23
          AND company_id = $24

        RETURNING *
      `,
      [
        opportunityId,
        clientId,
        updates.tenderNumber !== undefined ? nullableText(updates.tenderNumber) : existing.tender_number,
        title,
        updates.description !== undefined ? nullableText(updates.description) : existing.description,
        updates.location !== undefined ? nullableText(updates.location) : existing.location,
        updates.clientName !== undefined ? nullableText(updates.clientName) : existing.client_name,
        updates.contactName !== undefined ? nullableText(updates.contactName) : existing.contact_name,
        updates.contactEmail !== undefined ? nullableText(updates.contactEmail) : existing.contact_email,
        updates.contactPhone !== undefined ? nullableText(updates.contactPhone) : existing.contact_phone,
        estimatedValue,
        bidAmount,
        updates.issueDate !== undefined ? updates.issueDate || null : existing.issue_date,
        updates.deadline !== undefined ? updates.deadline || null : existing.deadline,
        status,
        priority,
        assignedTo,
        updates.requirements !== undefined ? nullableText(updates.requirements) : existing.requirements,
        updates.submissionMethod !== undefined ? nullableText(updates.submissionMethod) : existing.submission_method,
        updates.submissionReference !== undefined ? nullableText(updates.submissionReference) : existing.submission_reference,
        updates.lossReason !== undefined ? nullableText(updates.lossReason) : existing.loss_reason,
        updates.notes !== undefined ? nullableText(updates.notes) : existing.notes,
        tenderId,
        companyId,
      ]
    );

    if (!result.rows[0]) {
      throw createHttpError("Tender not found.", 404);
    }

    if (existing.opportunity_id && existing.opportunity_id !== opportunityId) {
      await client.query(
        `
          UPDATE crm_opportunities
          SET
            tender_id = NULL,
            updated_at = NOW()
          WHERE id = $1
            AND company_id = $2
            AND tender_id = $3
        `,
        [existing.opportunity_id, companyId, tenderId]
      );
    }

    if (opportunityId) {
      await client.query(
        `
          UPDATE crm_opportunities
          SET
            tender_id = $1,
            updated_at = NOW()
          WHERE id = $2
            AND company_id = $3
        `,
        [tenderId, opportunityId, companyId]
      );
    }

    await recordTenderActivity(client, {
      companyId,
      tenderId,
      userId,
      activityType: "updated",
      message: "Tender updated.",
      metadata: {
        previous_status: existing.status,
        status,
      },
    });

    await client.query("COMMIT");

    return getTenderById(tenderId, companyId);
  } catch (error) {
    await client.query("ROLLBACK");

    if (error?.code === "23505") {
      throw createHttpError("Tender number or opportunity is already linked to another tender.", 409);
    }

    throw error;
  } finally {
    client.release();
  }
}

/*
|--------------------------------------------------------------------------
| CHANGE STATUS
|--------------------------------------------------------------------------
*/

export async function changeTenderStatus(
  tenderId,
  companyId,
  userId,
  {
    status,
    lossReason,
    submissionMethod,
    submissionReference,
  }
) {
  if (!TENDER_STATUSES.has(status)) {
    throw createHttpError("Invalid tender status.");
  }

  if (status === "lost" && !nullableText(lossReason)) {
    throw createHttpError("A loss reason is required when marking a tender as lost.");
  }

  const client = await pool.connect();

  try {
    await client.query("BEGIN");

    const existingResult = await client.query(
      `
        SELECT *
        FROM tenders
        WHERE id = $1
          AND company_id = $2
        FOR UPDATE
      `,
      [tenderId, companyId]
    );

    const existing = existingResult.rows[0];

    if (!existing) {
      throw createHttpError("Tender not found.", 404);
    }

    const submittedAt =
      status === "submitted"
        ? existing.submitted_at || new Date()
        : existing.submitted_at;

    const decisionDate =
      status === "won" || status === "lost"
        ? existing.decision_date || new Date()
        : existing.decision_date;

    const result = await client.query(
      `
        UPDATE tenders

        SET
          status = $1,
          submitted_at = $2,
          decision_date = $3,
          loss_reason = $4,
          submission_method = COALESCE($5, submission_method),
          submission_reference = COALESCE($6, submission_reference)

        WHERE id = $7
          AND company_id = $8

        RETURNING *
      `,
      [
        status,
        submittedAt,
        decisionDate,
        status === "lost" ? nullableText(lossReason) : existing.loss_reason,
        nullableText(submissionMethod),
        nullableText(submissionReference),
        tenderId,
        companyId,
      ]
    );

    await recordTenderActivity(client, {
      companyId,
      tenderId,
      userId,
      activityType: "status_changed",
      message: `Tender status changed from ${existing.status} to ${status}.`,
      metadata: {
        from: existing.status,
        to: status,
      },
    });

    await client.query("COMMIT");

    return result.rows[0];
  } catch (error) {
    await client.query("ROLLBACK");
    throw error;
  } finally {
    client.release();
  }
}

/*
|--------------------------------------------------------------------------
| GET TENDER ACTIVITIES
|--------------------------------------------------------------------------
*/

export async function getTenderActivities(tenderId, companyId) {
  await getTenderById(tenderId, companyId);

  const result = await pool.query(
    `
      SELECT
        ta.id,
        ta.company_id,
        ta.tender_id,
        ta.user_id,
        ta.activity_type,
        ta.message,
        ta.metadata,
        ta.created_at,

        TRIM(
          CONCAT_WS(
            ' ',
            u.first_name,
            u.last_name
          )
        ) AS user_name

      FROM tender_activities ta

      LEFT JOIN users u
        ON u.id = ta.user_id

      WHERE ta.tender_id = $1
        AND ta.company_id = $2

      ORDER BY ta.created_at DESC
    `,
    [tenderId, companyId]
  );

  return result.rows;
}

/*
|--------------------------------------------------------------------------
| GET TENDER SUMMARY
|--------------------------------------------------------------------------
*/

export async function getTenderSummary(companyId) {
  const result = await pool.query(
    `
      SELECT
        COUNT(*)::int AS total_tenders,

        COUNT(*) FILTER (
          WHERE status IN ('draft', 'reviewing', 'preparing')
        )::int AS active_tenders,

        COUNT(*) FILTER (
          WHERE status = 'submitted'
        )::int AS submitted_tenders,

        COUNT(*) FILTER (
          WHERE status = 'won'
        )::int AS won_tenders,

        COUNT(*) FILTER (
          WHERE status = 'lost'
        )::int AS lost_tenders,

        COALESCE(
          SUM(estimated_value),
          0
        ) AS total_estimated_value,

        COALESCE(
          SUM(bid_amount) FILTER (
            WHERE status = 'submitted'
          ),
          0
        ) AS submitted_bid_value,

        COALESCE(
          SUM(bid_amount) FILTER (
            WHERE status = 'won'
          ),
          0
        ) AS won_bid_value

      FROM tenders

      WHERE company_id = $1
    `,
    [companyId]
  );

  return result.rows[0];
}

/*
|--------------------------------------------------------------------------
| DELETE TENDER
|--------------------------------------------------------------------------
*/

export async function deleteTender(tenderId, companyId, userId) {
  const client = await pool.connect();

  try {
    await client.query("BEGIN");

    const existingResult = await client.query(
      `
        SELECT *
        FROM tenders
        WHERE id = $1
          AND company_id = $2
        FOR UPDATE
      `,
      [tenderId, companyId]
    );

    const tender = existingResult.rows[0];

    if (!tender) {
      throw createHttpError("Tender not found.", 404);
    }

    if (tender.project_id) {
      throw createHttpError("A tender linked to a project cannot be deleted.", 409);
    }

    if (tender.opportunity_id) {
      await client.query(
        `
          UPDATE crm_opportunities
          SET
            tender_id = NULL,
            updated_at = NOW()
          WHERE id = $1
            AND company_id = $2
            AND tender_id = $3
        `,
        [tender.opportunity_id, companyId, tenderId]
      );
    }

    await client.query(
      `
        DELETE FROM tenders
        WHERE id = $1
          AND company_id = $2
      `,
      [tenderId, companyId]
    );

    await client.query("COMMIT");

    return {
      id: tenderId,
      title: tender.title,
      deleted_by: userId,
    };
  } catch (error) {
    await client.query("ROLLBACK");
    throw error;
  } finally {
    client.release();
  }
}