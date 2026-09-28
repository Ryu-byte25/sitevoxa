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

function normalizeNumber(value, fallback = 0) {
  const number = Number(value);
  return Number.isFinite(number) ? number : fallback;
}

function normalizeText(value) {
  if (value === undefined || value === null) {
    return null;
  }

  const text = String(value).trim();
  return text || null;
}

function calculateLineTotal(quantity, unitCost) {
  return normalizeNumber(quantity) * normalizeNumber(unitCost);
}

async function verifyProject(client, companyId, projectId) {
  const result = await client.query(
    `
      SELECT id, name
      FROM projects
      WHERE id = $1
        AND company_id = $2
      LIMIT 1
    `,
    [projectId, companyId]
  );

  if (!result.rows[0]) {
    throw createHttpError("Project not found.", 404);
  }

  return result.rows[0];
}

async function verifySupplier(client, companyId, supplierId) {
  const result = await client.query(
    `
      SELECT id, name
      FROM suppliers
      WHERE id = $1
        AND company_id = $2
      LIMIT 1
    `,
    [supplierId, companyId]
  );

  if (!result.rows[0]) {
    throw createHttpError("Supplier not found.", 404);
  }

  return result.rows[0];
}

async function verifyBudgetCategory(
  client,
  companyId,
  projectId,
  budgetCategoryId
) {
  if (!budgetCategoryId) {
    return null;
  }

  const result = await client.query(
    `
      SELECT
        bc.id,
        bc.project_id,
        bc.name
      FROM budget_categories bc
      INNER JOIN projects p
        ON p.id = bc.project_id
      WHERE bc.id = $1
        AND bc.project_id = $2
        AND p.company_id = $3
      LIMIT 1
    `,
    [budgetCategoryId, projectId, companyId]
  );

  if (!result.rows[0]) {
    throw createHttpError(
      "Budget category not found for this project.",
      404
    );
  }

  return result.rows[0];
}

async function generateRequestNumber(client, companyId) {
  const result = await client.query(
    `
      SELECT COUNT(*)::int AS count
      FROM purchase_requests
      WHERE company_id = $1
    `,
    [companyId]
  );

  const next = Number(result.rows[0]?.count || 0) + 1;
  const year = new Date().getFullYear();

  return `PR-${year}-${String(next).padStart(4, "0")}`;
}

async function generatePONumber(client, companyId) {
  const result = await client.query(
    `
      SELECT COUNT(*)::int AS count
      FROM purchase_orders
      WHERE company_id = $1
    `,
    [companyId]
  );

  const next = Number(result.rows[0]?.count || 0) + 1;
  const year = new Date().getFullYear();

  return `PO-${year}-${String(next).padStart(4, "0")}`;
}

async function generateReceiptNumber(client, companyId) {
  const result = await client.query(
    `
      SELECT COUNT(*)::int AS count
      FROM goods_receipts
      WHERE company_id = $1
    `,
    [companyId]
  );

  const next = Number(result.rows[0]?.count || 0) + 1;
  const year = new Date().getFullYear();

  return `GRN-${year}-${String(next).padStart(4, "0")}`;
}

/*
|--------------------------------------------------------------------------
| PURCHASE REQUEST SELECT
|--------------------------------------------------------------------------
*/

const PURCHASE_REQUEST_SELECT = `
  SELECT
    pr.id,
    pr.company_id,
    pr.project_id,
    pr.budget_category_id,
    pr.requested_by,
    pr.request_number,
    pr.title,
    pr.description,
    pr.priority,
    pr.status,
    pr.required_date,
    pr.estimated_total,
    pr.submitted_at,
    pr.approved_by,
    pr.approved_at,
    pr.rejected_by,
    pr.rejected_at,
    pr.rejection_reason,
    pr.notes,
    pr.created_at,
    pr.updated_at,

    p.name AS project_name,
    p.project_code,

    bc.name AS budget_category_name,

    requester.first_name AS requester_first_name,
    requester.last_name AS requester_last_name,

    approver.first_name AS approver_first_name,
    approver.last_name AS approver_last_name,

    rejector.first_name AS rejector_first_name,
    rejector.last_name AS rejector_last_name

  FROM purchase_requests pr

  INNER JOIN projects p
    ON p.id = pr.project_id
    AND p.company_id = pr.company_id

  LEFT JOIN budget_categories bc
    ON bc.id = pr.budget_category_id

  LEFT JOIN users requester
    ON requester.id = pr.requested_by

  LEFT JOIN users approver
    ON approver.id = pr.approved_by

  LEFT JOIN users rejector
    ON rejector.id = pr.rejected_by
`;

async function getRequestItems(client, purchaseRequestId) {
  const result = await client.query(
    `
      SELECT
        pri.id,
        pri.purchase_request_id,
        pri.inventory_item_id,
        pri.item_name,
        pri.description,
        pri.quantity,
        pri.unit,
        pri.estimated_unit_cost,
        pri.estimated_total,
        pri.notes,
        pri.created_at,
        pri.updated_at,

        ii.sku AS inventory_sku,
        ii.quantity AS inventory_quantity

      FROM purchase_request_items pri

      LEFT JOIN inventory_items ii
        ON ii.id = pri.inventory_item_id

      WHERE pri.purchase_request_id = $1

      ORDER BY pri.created_at ASC
    `,
    [purchaseRequestId]
  );

  return result.rows;
}

async function getPurchaseRequestByIdWithClient(
  client,
  purchaseRequestId,
  companyId
) {
  const result = await client.query(
    `
      ${PURCHASE_REQUEST_SELECT}

      WHERE pr.id = $1
        AND pr.company_id = $2

      LIMIT 1
    `,
    [purchaseRequestId, companyId]
  );

  if (!result.rows[0]) {
    throw createHttpError("Purchase request not found.", 404);
  }

  const request = result.rows[0];

  request.items = await getRequestItems(
    client,
    purchaseRequestId
  );

  return request;
}

/*
|--------------------------------------------------------------------------
| LIST PURCHASE REQUESTS
|--------------------------------------------------------------------------
*/

export async function listPurchaseRequests({
  companyId,
  status,
  projectId,
  limit = 100,
}) {
  const values = [companyId];
  const conditions = ["pr.company_id = $1"];

  if (status) {
    values.push(status);
    conditions.push(`pr.status = $${values.length}`);
  }

  if (projectId) {
    values.push(projectId);
    conditions.push(`pr.project_id = $${values.length}`);
  }

  const safeLimit = Math.min(
    Math.max(Number(limit) || 100, 1),
    250
  );

  values.push(safeLimit);

  const result = await pool.query(
    `
      ${PURCHASE_REQUEST_SELECT}

      WHERE ${conditions.join("\n AND ")}

      ORDER BY pr.created_at DESC

      LIMIT $${values.length}
    `,
    values
  );

  return result.rows;
}

/*
|--------------------------------------------------------------------------
| GET PURCHASE REQUEST
|--------------------------------------------------------------------------
*/

export async function getPurchaseRequest(
  purchaseRequestId,
  companyId
) {
  const client = await pool.connect();

  try {
    return await getPurchaseRequestByIdWithClient(
      client,
      purchaseRequestId,
      companyId
    );
  } finally {
    client.release();
  }
}

/*
|--------------------------------------------------------------------------
| CREATE PURCHASE REQUEST
|--------------------------------------------------------------------------
*/

export async function createPurchaseRequest({
  companyId,
  userId,
  projectId,
  budgetCategoryId,
  title,
  description,
  priority = "normal",
  requiredDate,
  notes,
  items = [],
}) {
  if (!projectId) {
    throw createHttpError("Project is required.");
  }

  if (!title?.trim()) {
    throw createHttpError(
      "Purchase request title is required."
    );
  }

  if (!Array.isArray(items) || items.length === 0) {
    throw createHttpError(
      "At least one purchase request item is required."
    );
  }

  const allowedPriorities = new Set([
    "low",
    "normal",
    "high",
    "urgent",
  ]);

  if (!allowedPriorities.has(priority)) {
    throw createHttpError(
      "Invalid purchase request priority."
    );
  }

  const client = await pool.connect();

  try {
    await client.query("BEGIN");

    await verifyProject(
      client,
      companyId,
      projectId
    );

    await verifyBudgetCategory(
      client,
      companyId,
      projectId,
      budgetCategoryId
    );

    const requestNumber = await generateRequestNumber(
      client,
      companyId
    );

    let estimatedTotal = 0;

    const normalizedItems = items.map((item, index) => {
      const itemName = normalizeText(
        item.itemName || item.name
      );

      if (!itemName) {
        throw createHttpError(
          `Item ${index + 1} requires a name.`
        );
      }

      const quantity = normalizeNumber(item.quantity);

      if (quantity <= 0) {
        throw createHttpError(
          `Item ${index + 1} requires a quantity greater than zero.`
        );
      }

      const unitCost = normalizeNumber(
        item.estimatedUnitCost ?? item.unitCost
      );

      if (unitCost < 0) {
        throw createHttpError(
          `Item ${index + 1} has an invalid estimated unit cost.`
        );
      }

      const lineTotal = calculateLineTotal(
        quantity,
        unitCost
      );

      estimatedTotal += lineTotal;

      return {
        inventoryItemId:
          item.inventoryItemId || null,
        itemName,
        description: normalizeText(item.description),
        quantity,
        unit: normalizeText(item.unit) || "unit",
        estimatedUnitCost: unitCost,
        estimatedTotal: lineTotal,
        notes: normalizeText(item.notes),
      };
    });

    const requestResult = await client.query(
      `
        INSERT INTO purchase_requests (
          company_id,
          project_id,
          budget_category_id,
          requested_by,
          request_number,
          title,
          description,
          priority,
          status,
          required_date,
          estimated_total,
          notes
        )
        VALUES (
          $1, $2, $3, $4,
          $5, $6, $7, $8,
          'draft',
          $9, $10, $11
        )
        RETURNING id
      `,
      [
        companyId,
        projectId,
        budgetCategoryId || null,
        userId,
        requestNumber,
        title.trim(),
        normalizeText(description),
        priority,
        requiredDate || null,
        estimatedTotal,
        normalizeText(notes),
      ]
    );

    const purchaseRequestId =
      requestResult.rows[0].id;

    for (const item of normalizedItems) {
      await client.query(
        `
          INSERT INTO purchase_request_items (
            purchase_request_id,
            inventory_item_id,
            item_name,
            description,
            quantity,
            unit,
            estimated_unit_cost,
            estimated_total,
            notes
          )
          VALUES (
            $1, $2, $3, $4, $5,
            $6, $7, $8, $9
          )
        `,
        [
          purchaseRequestId,
          item.inventoryItemId,
          item.itemName,
          item.description,
          item.quantity,
          item.unit,
          item.estimatedUnitCost,
          item.estimatedTotal,
          item.notes,
        ]
      );
    }

    const created =
      await getPurchaseRequestByIdWithClient(
        client,
        purchaseRequestId,
        companyId
      );

    await client.query("COMMIT");

    return created;
  } catch (error) {
    await client.query("ROLLBACK");
    throw error;
  } finally {
    client.release();
  }
}

/*
|--------------------------------------------------------------------------
| UPDATE PURCHASE REQUEST
|--------------------------------------------------------------------------
*/

export async function updatePurchaseRequest({
  purchaseRequestId,
  companyId,
  title,
  description,
  priority,
  requiredDate,
  budgetCategoryId,
  notes,
}) {
  const client = await pool.connect();

  try {
    await client.query("BEGIN");

    const existing =
      await getPurchaseRequestByIdWithClient(
        client,
        purchaseRequestId,
        companyId
      );

    if (!["draft", "rejected"].includes(existing.status)) {
      throw createHttpError(
        "Only draft or rejected purchase requests can be edited.",
        409
      );
    }

    if (
      budgetCategoryId !== undefined &&
      budgetCategoryId !== null
    ) {
      await verifyBudgetCategory(
        client,
        companyId,
        existing.project_id,
        budgetCategoryId
      );
    }

    const allowedPriorities = new Set([
      "low",
      "normal",
      "high",
      "urgent",
    ]);

    if (
      priority !== undefined &&
      !allowedPriorities.has(priority)
    ) {
      throw createHttpError(
        "Invalid purchase request priority."
      );
    }

    await client.query(
      `
        UPDATE purchase_requests
        SET
          title = COALESCE($1, title),

          description =
            CASE
              WHEN $2::boolean THEN $3
              ELSE description
            END,

          priority = COALESCE($4, priority),

          required_date =
            CASE
              WHEN $5::boolean THEN $6
              ELSE required_date
            END,

          budget_category_id =
            CASE
              WHEN $7::boolean THEN $8
              ELSE budget_category_id
            END,

          notes =
            CASE
              WHEN $9::boolean THEN $10
              ELSE notes
            END

        WHERE id = $11
          AND company_id = $12
      `,
      [
        title?.trim() || null,

        description !== undefined,
        normalizeText(description),

        priority || null,

        requiredDate !== undefined,
        requiredDate || null,

        budgetCategoryId !== undefined,
        budgetCategoryId || null,

        notes !== undefined,
        normalizeText(notes),

        purchaseRequestId,
        companyId,
      ]
    );

    const updated =
      await getPurchaseRequestByIdWithClient(
        client,
        purchaseRequestId,
        companyId
      );

    await client.query("COMMIT");

    return updated;
  } catch (error) {
    await client.query("ROLLBACK");
    throw error;
  } finally {
    client.release();
  }
}

/*
|--------------------------------------------------------------------------
| SUBMIT PURCHASE REQUEST
|--------------------------------------------------------------------------
*/

export async function submitPurchaseRequest({
  purchaseRequestId,
  companyId,
  userId,
}) {
  const result = await pool.query(
    `
      UPDATE purchase_requests
      SET
        status = 'pending_approval',
        submitted_at = NOW(),
        rejected_by = NULL,
        rejected_at = NULL,
        rejection_reason = NULL
      WHERE id = $1
        AND company_id = $2
        AND requested_by = $3
        AND status IN ('draft', 'rejected')
      RETURNING id
    `,
    [
      purchaseRequestId,
      companyId,
      userId,
    ]
  );

  if (!result.rows[0]) {
    throw createHttpError(
      "Purchase request cannot be submitted.",
      409
    );
  }

  return getPurchaseRequest(
    purchaseRequestId,
    companyId
  );
}

/*
|--------------------------------------------------------------------------
| APPROVE PURCHASE REQUEST
|--------------------------------------------------------------------------
*/

export async function approvePurchaseRequest({
  purchaseRequestId,
  companyId,
  userId,
}) {
  const result = await pool.query(
    `
      UPDATE purchase_requests
      SET
        status = 'approved',
        approved_by = $3,
        approved_at = NOW(),
        rejected_by = NULL,
        rejected_at = NULL,
        rejection_reason = NULL
      WHERE id = $1
        AND company_id = $2
        AND status = 'pending_approval'
      RETURNING id
    `,
    [
      purchaseRequestId,
      companyId,
      userId,
    ]
  );

  if (!result.rows[0]) {
    throw createHttpError(
      "Only pending purchase requests can be approved.",
      409
    );
  }

  return getPurchaseRequest(
    purchaseRequestId,
    companyId
  );
}

/*
|--------------------------------------------------------------------------
| REJECT PURCHASE REQUEST
|--------------------------------------------------------------------------
*/

export async function rejectPurchaseRequest({
  purchaseRequestId,
  companyId,
  userId,
  reason,
}) {
  if (!reason?.trim()) {
    throw createHttpError(
      "A rejection reason is required."
    );
  }

  const result = await pool.query(
    `
      UPDATE purchase_requests
      SET
        status = 'rejected',
        rejected_by = $3,
        rejected_at = NOW(),
        rejection_reason = $4,
        approved_by = NULL,
        approved_at = NULL
      WHERE id = $1
        AND company_id = $2
        AND status = 'pending_approval'
      RETURNING id
    `,
    [
      purchaseRequestId,
      companyId,
      userId,
      reason.trim(),
    ]
  );

  if (!result.rows[0]) {
    throw createHttpError(
      "Only pending purchase requests can be rejected.",
      409
    );
  }

  return getPurchaseRequest(
    purchaseRequestId,
    companyId
  );
}

/*
|--------------------------------------------------------------------------
| PURCHASE ORDER SELECT
|--------------------------------------------------------------------------
*/

const PURCHASE_ORDER_SELECT = `
  SELECT
    po.id,
    po.company_id,
    po.project_id,
    po.supplier_id,
    po.purchase_request_id,
    po.budget_category_id,
    po.budget_commitment_id,
    po.po_number,
    po.status,
    po.order_date,
    po.expected_date,
    po.subtotal,
    po.tax,
    po.total,
    po.delivery_status,
    po.approved_by,
    po.approved_at,
    po.issued_at,
    po.delivered_at,
    po.notes,
    po.created_by,
    po.created_at,
    po.updated_at,

    p.name AS project_name,
    p.project_code,

    s.name AS supplier_name,

    pr.request_number,

    bc.name AS budget_category_name

  FROM purchase_orders po

  LEFT JOIN projects p
    ON p.id = po.project_id
    AND p.company_id = po.company_id

  LEFT JOIN suppliers s
    ON s.id = po.supplier_id
    AND s.company_id = po.company_id

  LEFT JOIN purchase_requests pr
    ON pr.id = po.purchase_request_id
    AND pr.company_id = po.company_id

  LEFT JOIN budget_categories bc
    ON bc.id = po.budget_category_id
`;

async function getPurchaseOrderItems(
  client,
  purchaseOrderId
) {
  const result = await client.query(
    `
      SELECT
        poi.id,
        poi.purchase_order_id,
        poi.inventory_item_id,
        poi.purchase_request_item_id,
        poi.item_name,
        poi.description,
        poi.quantity,
        poi.unit,
        poi.unit_price,
        poi.line_total,
        poi.quantity_received,
        poi.notes,
        poi.created_at,
        poi.updated_at,

        ii.sku AS inventory_sku

      FROM purchase_order_items poi

      LEFT JOIN inventory_items ii
        ON ii.id = poi.inventory_item_id

      WHERE poi.purchase_order_id = $1

      ORDER BY poi.created_at ASC
    `,
    [purchaseOrderId]
  );

  return result.rows;
}

async function getPurchaseOrderByIdWithClient(
  client,
  purchaseOrderId,
  companyId
) {
  const result = await client.query(
    `
      ${PURCHASE_ORDER_SELECT}

      WHERE po.id = $1
        AND po.company_id = $2

      LIMIT 1
    `,
    [
      purchaseOrderId,
      companyId,
    ]
  );

  if (!result.rows[0]) {
    throw createHttpError(
      "Purchase order not found.",
      404
    );
  }

  const order = result.rows[0];

  order.items = await getPurchaseOrderItems(
    client,
    order.id
  );

  return order;
}

/*
|--------------------------------------------------------------------------
| LIST PURCHASE ORDERS
|--------------------------------------------------------------------------
*/

export async function listPurchaseOrders({
  companyId,
  status,
  projectId,
  supplierId,
  limit = 100,
}) {
  const values = [companyId];
  const conditions = ["po.company_id = $1"];

  if (status) {
    values.push(status);
    conditions.push(`po.status = $${values.length}`);
  }

  if (projectId) {
    values.push(projectId);
    conditions.push(`po.project_id = $${values.length}`);
  }

  if (supplierId) {
    values.push(supplierId);
    conditions.push(`po.supplier_id = $${values.length}`);
  }

  const safeLimit = Math.min(
    Math.max(Number(limit) || 100, 1),
    250
  );

  values.push(safeLimit);

  const result = await pool.query(
    `
      ${PURCHASE_ORDER_SELECT}

      WHERE ${conditions.join("\n AND ")}

      ORDER BY po.created_at DESC

      LIMIT $${values.length}
    `,
    values
  );

  return result.rows;
}

export async function getPurchaseOrder(
  purchaseOrderId,
  companyId
) {
  const client = await pool.connect();

  try {
    return await getPurchaseOrderByIdWithClient(
      client,
      purchaseOrderId,
      companyId
    );
  } finally {
    client.release();
  }
}

/*
|--------------------------------------------------------------------------
| CREATE PURCHASE ORDER FROM REQUEST
|--------------------------------------------------------------------------
*/

export async function createPurchaseOrderFromRequest({
  purchaseRequestId,
  companyId,
  userId,
  supplierId,
  expectedDate,
  tax = 0,
  notes,
}) {
  if (!supplierId) {
    throw createHttpError("Supplier is required.");
  }

  const client = await pool.connect();

  try {
    await client.query("BEGIN");

    const lockResult = await client.query(
      `
        SELECT id
        FROM purchase_requests
        WHERE id = $1
          AND company_id = $2
        FOR UPDATE
      `,
      [
        purchaseRequestId,
        companyId,
      ]
    );

    if (!lockResult.rows[0]) {
      throw createHttpError(
        "Purchase request not found.",
        404
      );
    }

    const request =
      await getPurchaseRequestByIdWithClient(
        client,
        purchaseRequestId,
        companyId
      );

    if (request.status !== "approved") {
      throw createHttpError(
        "Only approved purchase requests can be converted to purchase orders.",
        409
      );
    }

    if (!request.items?.length) {
      throw createHttpError(
        "Purchase request has no items.",
        409
      );
    }

    const supplier = await verifySupplier(
      client,
      companyId,
      supplierId
    );

    const existingOrder = await client.query(
      `
        SELECT id
        FROM purchase_orders
        WHERE company_id = $1
          AND purchase_request_id = $2
        LIMIT 1
      `,
      [
        companyId,
        purchaseRequestId,
      ]
    );

    if (existingOrder.rows[0]) {
      throw createHttpError(
        "This purchase request already has a purchase order.",
        409
      );
    }

    const poNumber = await generatePONumber(
      client,
      companyId
    );

    const subtotal = request.items.reduce(
      (sum, item) =>
        sum +
        calculateLineTotal(
          item.quantity,
          item.estimated_unit_cost
        ),
      0
    );

    const safeTax = Math.max(
      normalizeNumber(tax),
      0
    );

    const total = subtotal + safeTax;

    let commitmentId = null;

    if (request.budget_category_id) {
      const commitmentResult = await client.query(
        `
          INSERT INTO budget_commitments (
            project_id,
            budget_category_id,
            commitment_type,
            description,
            vendor,
            reference_number,
            status,
            amount,
            commitment_date,
            notes,
            created_by
          )
          VALUES (
            $1,
            $2,
            'purchase_order',
            $3,
            $4,
            $5,
            'committed',
            $6,
            CURRENT_DATE,
            $7,
            $8
          )
          RETURNING id
        `,
        [
          request.project_id,
          request.budget_category_id,
          `Purchase order for ${request.title}`,
          supplier.name,
          poNumber,
          total,
          normalizeText(notes),
          userId,
        ]
      );

      commitmentId =
        commitmentResult.rows[0].id;
    }

    const orderResult = await client.query(
      `
        INSERT INTO purchase_orders (
          company_id,
          project_id,
          supplier_id,
          purchase_request_id,
          budget_category_id,
          budget_commitment_id,
          po_number,
          status,
          order_date,
          expected_date,
          subtotal,
          tax,
          total,
          delivery_status,
          approved_by,
          approved_at,
          issued_at,
          notes,
          created_by
        )
        VALUES (
          $1,
          $2,
          $3,
          $4,
          $5,
          $6,
          $7,
          'ordered',
          CURRENT_DATE,
          $8,
          $9,
          $10,
          $11,
          'not_received',
          $12,
          NOW(),
          NOW(),
          $13,
          $14
        )
        RETURNING id
      `,
      [
        companyId,
        request.project_id,
        supplierId,
        request.id,
        request.budget_category_id,
        commitmentId,
        poNumber,
        expectedDate || null,
        subtotal,
        safeTax,
        total,
        userId,
        normalizeText(notes),
        userId,
      ]
    );

    const purchaseOrderId =
      orderResult.rows[0].id;

    for (const item of request.items) {
      await client.query(
        `
          INSERT INTO purchase_order_items (
            purchase_order_id,
            inventory_item_id,
            purchase_request_item_id,
            item_name,
            description,
            quantity,
            unit,
            unit_price,
            line_total,
            quantity_received,
            notes
          )
          VALUES (
            $1, $2, $3, $4, $5,
            $6, $7, $8, $9, 0, $10
          )
        `,
        [
          purchaseOrderId,
          item.inventory_item_id,
          item.id,
          item.item_name,
          item.description,
          item.quantity,
          item.unit,
          item.estimated_unit_cost,
          item.estimated_total,
          item.notes,
        ]
      );
    }

    await client.query(
      `
        UPDATE purchase_requests
        SET status = 'converted'
        WHERE id = $1
          AND company_id = $2
      `,
      [
        request.id,
        companyId,
      ]
    );

    const created =
      await getPurchaseOrderByIdWithClient(
        client,
        purchaseOrderId,
        companyId
      );

    await client.query("COMMIT");

    return created;
  } catch (error) {
    await client.query("ROLLBACK");
    throw error;
  } finally {
    client.release();
  }
}

/*
|--------------------------------------------------------------------------
| LIST GOODS RECEIPTS
|--------------------------------------------------------------------------
*/

export async function listGoodsReceipts({
  companyId,
  purchaseOrderId,
  projectId,
  limit = 100,
}) {
  const values = [companyId];
  const conditions = ["gr.company_id = $1"];

  if (purchaseOrderId) {
    values.push(purchaseOrderId);
    conditions.push(
      `gr.purchase_order_id = $${values.length}`
    );
  }

  if (projectId) {
    values.push(projectId);
    conditions.push(
      `gr.project_id = $${values.length}`
    );
  }

  const safeLimit = Math.min(
    Math.max(Number(limit) || 100, 1),
    250
  );

  values.push(safeLimit);

  const result = await pool.query(
    `
      SELECT
        gr.id,
        gr.company_id,
        gr.project_id,
        gr.purchase_order_id,
        gr.receipt_number,
        gr.received_by,
        gr.received_date,
        gr.delivery_reference,
        gr.status,
        gr.notes,
        gr.created_at,
        gr.updated_at,

        po.po_number,

        p.name AS project_name,

        receiver.first_name AS receiver_first_name,
        receiver.last_name AS receiver_last_name

      FROM goods_receipts gr

      INNER JOIN purchase_orders po
        ON po.id = gr.purchase_order_id
        AND po.company_id = gr.company_id

      LEFT JOIN projects p
        ON p.id = gr.project_id
        AND p.company_id = gr.company_id

      LEFT JOIN users receiver
        ON receiver.id = gr.received_by

      WHERE ${conditions.join("\n AND ")}

      ORDER BY gr.created_at DESC

      LIMIT $${values.length}
    `,
    values
  );

  return result.rows;
}

/*
|--------------------------------------------------------------------------
| RECEIVE PURCHASE ORDER
|--------------------------------------------------------------------------
*/

export async function receivePurchaseOrder({
  purchaseOrderId,
  companyId,
  userId,
  deliveryReference,
  receivedDate,
  notes,
  items = [],
}) {
  if (!Array.isArray(items) || items.length === 0) {
    throw createHttpError(
      "At least one received item is required."
    );
  }

  const client = await pool.connect();

  try {
    await client.query("BEGIN");

    const lockResult = await client.query(
      `
        SELECT id
        FROM purchase_orders
        WHERE id = $1
          AND company_id = $2
        FOR UPDATE
      `,
      [
        purchaseOrderId,
        companyId,
      ]
    );

    if (!lockResult.rows[0]) {
      throw createHttpError(
        "Purchase order not found.",
        404
      );
    }

    const order =
      await getPurchaseOrderByIdWithClient(
        client,
        purchaseOrderId,
        companyId
      );

    if (
      ["cancelled", "closed"].includes(
        order.status
      )
    ) {
      throw createHttpError(
        "This purchase order cannot receive goods.",
        409
      );
    }

    const receiptNumber =
      await generateReceiptNumber(
        client,
        companyId
      );

    const receiptResult = await client.query(
      `
        INSERT INTO goods_receipts (
          company_id,
          project_id,
          purchase_order_id,
          receipt_number,
          received_by,
          received_date,
          delivery_reference,
          status,
          notes
        )
        VALUES (
          $1,
          $2,
          $3,
          $4,
          $5,
          COALESCE($6, CURRENT_DATE),
          $7,
          'received',
          $8
        )
        RETURNING id
      `,
      [
        companyId,
        order.project_id,
        purchaseOrderId,
        receiptNumber,
        userId,
        receivedDate || null,
        normalizeText(deliveryReference),
        normalizeText(notes),
      ]
    );

    const receiptId =
      receiptResult.rows[0].id;

    for (const incoming of items) {
      const purchaseOrderItemId =
        incoming.purchaseOrderItemId;

      if (!purchaseOrderItemId) {
        throw createHttpError(
          "Purchase order item ID is required."
        );
      }

      const orderedItemResult =
        await client.query(
          `
            SELECT
              id,
              inventory_item_id,
              quantity,
              quantity_received
            FROM purchase_order_items
            WHERE id = $1
              AND purchase_order_id = $2
            FOR UPDATE
          `,
          [
            purchaseOrderItemId,
            purchaseOrderId,
          ]
        );

      const orderedItem =
        orderedItemResult.rows[0];

      if (!orderedItem) {
        throw createHttpError(
          "Purchase order item not found.",
          404
        );
      }

      const receivedQuantity =
        normalizeNumber(
          incoming.quantityReceived ??
            incoming.quantity
        );

      const rejectedQuantity = Math.max(
        normalizeNumber(
          incoming.rejectedQuantity
        ),
        0
      );

      if (receivedQuantity <= 0) {
        throw createHttpError(
          "Received quantity must be greater than zero."
        );
      }

      if (rejectedQuantity > receivedQuantity) {
        throw createHttpError(
          "Rejected quantity cannot exceed received quantity."
        );
      }

      const acceptedQuantity =
        receivedQuantity - rejectedQuantity;

      const previousReceived =
        normalizeNumber(
          orderedItem.quantity_received
        );

      const orderedQuantity =
        normalizeNumber(
          orderedItem.quantity
        );

      if (
        previousReceived + acceptedQuantity >
        orderedQuantity
      ) {
        throw createHttpError(
          "Received quantity exceeds the remaining purchase order quantity.",
          409
        );
      }

      await client.query(
        `
          INSERT INTO goods_receipt_items (
            goods_receipt_id,
            purchase_order_item_id,
            inventory_item_id,
            quantity_received,
            accepted_quantity,
            rejected_quantity,
            rejection_reason,
            notes
          )
          VALUES (
            $1, $2, $3, $4,
            $5, $6, $7, $8
          )
        `,
        [
          receiptId,
          orderedItem.id,
          orderedItem.inventory_item_id,
          receivedQuantity,
          acceptedQuantity,
          rejectedQuantity,
          normalizeText(
            incoming.rejectionReason
          ),
          normalizeText(incoming.notes),
        ]
      );

      await client.query(
        `
          UPDATE purchase_order_items
          SET quantity_received =
            quantity_received + $1
          WHERE id = $2
        `,
        [
          acceptedQuantity,
          orderedItem.id,
        ]
      );

      if (
        orderedItem.inventory_item_id &&
        acceptedQuantity > 0
      ) {
        await client.query(
          `
            UPDATE inventory_items
            SET
              quantity = quantity + $1,
              updated_at = NOW()
            WHERE id = $2
              AND company_id = $3
          `,
          [
            acceptedQuantity,
            orderedItem.inventory_item_id,
            companyId,
          ]
        );
      }
    }

    const deliveryResult =
      await client.query(
        `
          SELECT
            COUNT(*)::int AS total_items,

            COUNT(*) FILTER (
              WHERE quantity_received >= quantity
            )::int AS fully_received_items,

            COUNT(*) FILTER (
              WHERE quantity_received > 0
            )::int AS received_items

          FROM purchase_order_items

          WHERE purchase_order_id = $1
        `,
        [purchaseOrderId]
      );

    const delivery = deliveryResult.rows[0];

    let deliveryStatus = "not_received";

    if (
      delivery.total_items > 0 &&
      delivery.fully_received_items ===
        delivery.total_items
    ) {
      deliveryStatus = "received";
    } else if (delivery.received_items > 0) {
      deliveryStatus = "partially_received";
    }

    await client.query(
      `
        UPDATE purchase_orders
        SET
          delivery_status = $1,

          delivered_at =
            CASE
              WHEN $1 = 'received'
              THEN NOW()
              ELSE delivered_at
            END,

          status =
            CASE
              WHEN $1 = 'received'
              THEN 'received'
              ELSE status
            END,

          updated_at = NOW()

        WHERE id = $2
          AND company_id = $3
      `,
      [
        deliveryStatus,
        purchaseOrderId,
        companyId,
      ]
    );

    const updatedOrder =
      await getPurchaseOrderByIdWithClient(
        client,
        purchaseOrderId,
        companyId
      );

    await client.query("COMMIT");

    return {
      receipt: {
        id: receiptId,
        receipt_number: receiptNumber,
      },
      purchase_order: updatedOrder,
    };
  } catch (error) {
    await client.query("ROLLBACK");
    throw error;
  } finally {
    client.release();
  }
}

/*
|--------------------------------------------------------------------------
| PROCUREMENT SUMMARY
|--------------------------------------------------------------------------
*/

export async function getProcurementSummary(
  companyId
) {
  const result = await pool.query(
    `
      SELECT
        (
          SELECT COUNT(*)::int
          FROM purchase_requests
          WHERE company_id = $1
            AND status = 'pending_approval'
        ) AS pending_requests,

        (
          SELECT COUNT(*)::int
          FROM purchase_requests
          WHERE company_id = $1
            AND status = 'approved'
        ) AS approved_requests,

        (
          SELECT COUNT(*)::int
          FROM purchase_orders
          WHERE company_id = $1
            AND status NOT IN (
              'cancelled',
              'closed',
              'received'
            )
        ) AS open_purchase_orders,

        (
          SELECT COUNT(*)::int
          FROM purchase_orders
          WHERE company_id = $1
            AND delivery_status =
              'partially_received'
        ) AS partial_deliveries,

        (
          SELECT COALESCE(SUM(total), 0)
          FROM purchase_orders
          WHERE company_id = $1
            AND DATE_TRUNC(
              'month',
              order_date
            ) =
            DATE_TRUNC(
              'month',
              CURRENT_DATE
            )
        ) AS month_order_value
    `,
    [companyId]
  );

  return result.rows[0];
}