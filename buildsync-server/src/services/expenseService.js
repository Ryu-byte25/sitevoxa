import pool from "../config/database.js";

export async function createExpense({
  companyId,
  projectId,
  createdBy,
  category,
  description,
  amount,
  expenseDate,
  vendorName,
  referenceNumber,
  notes,
}) {
  const projectResult = await pool.query(
    `
    SELECT id
    FROM projects
    WHERE id = $1
      AND company_id = $2
    LIMIT 1
    `,
    [projectId, companyId]
  );

  if (!projectResult.rows[0]) {
    const error = new Error("Project not found.");
    error.statusCode = 404;
    throw error;
  }

  const result = await pool.query(
    `
    INSERT INTO expenses (
      company_id,
      project_id,
      created_by,
      category,
      description,
      amount,
      expense_date,
      vendor_name,
      reference_number,
      notes
    )
    VALUES (
      $1, $2, $3, $4, $5,
      $6, $7, $8, $9, $10
    )
    RETURNING *
    `,
    [
      companyId,
      projectId,
      createdBy,
      category || "other",
      description,
      amount,
      expenseDate || null,
      vendorName || null,
      referenceNumber || null,
      notes || null,
    ]
  );

  return result.rows[0];
}

export async function getCompanyExpenses(companyId) {
  const result = await pool.query(
    `
    SELECT
      e.*,
      u.first_name AS creator_first_name,
      u.last_name AS creator_last_name,
      u.email AS creator_email,
      p.name AS project_name,
      p.project_code
    FROM expenses e

    INNER JOIN users u
      ON u.id = e.created_by

    INNER JOIN projects p
      ON p.id = e.project_id

    WHERE e.company_id = $1

    ORDER BY e.expense_date DESC, e.created_at DESC
    `,
    [companyId]
  );

  return result.rows;
}

export async function getProjectExpenses(
  projectId,
  companyId
) {
  const result = await pool.query(
    `
    SELECT
      e.*,
      u.first_name AS creator_first_name,
      u.last_name AS creator_last_name,
      u.email AS creator_email,
      p.name AS project_name,
      p.project_code
    FROM expenses e

    INNER JOIN users u
      ON u.id = e.created_by

    INNER JOIN projects p
      ON p.id = e.project_id

    WHERE e.project_id = $1
      AND e.company_id = $2

    ORDER BY e.expense_date DESC, e.created_at DESC
    `,
    [projectId, companyId]
  );

  return result.rows;
}

export async function getExpenseById(
  expenseId,
  companyId
) {
  const result = await pool.query(
    `
    SELECT
      e.*,
      u.first_name AS creator_first_name,
      u.last_name AS creator_last_name,
      u.email AS creator_email,
      p.name AS project_name,
      p.project_code
    FROM expenses e

    INNER JOIN users u
      ON u.id = e.created_by

    INNER JOIN projects p
      ON p.id = e.project_id

    WHERE e.id = $1
      AND e.company_id = $2

    LIMIT 1
    `,
    [expenseId, companyId]
  );

  if (!result.rows[0]) {
    const error = new Error("Expense not found.");
    error.statusCode = 404;
    throw error;
  }

  return result.rows[0];
}

export async function updateExpense(
  expenseId,
  companyId,
  updates
) {
  const allowedFields = {
    category: "category",
    description: "description",
    amount: "amount",
    expenseDate: "expense_date",
    vendorName: "vendor_name",
    referenceNumber: "reference_number",
    notes: "notes",
  };

  const fields = [];
  const values = [];
  let parameterIndex = 1;

  for (const [key, value] of Object.entries(updates)) {
    if (
      allowedFields[key] &&
      value !== undefined
    ) {
      fields.push(
        `${allowedFields[key]} = $${parameterIndex}`
      );

      values.push(value);
      parameterIndex++;
    }
  }

  if (fields.length === 0) {
    const error = new Error(
      "No valid expense fields provided for update."
    );

    error.statusCode = 400;
    throw error;
  }

  fields.push("updated_at = NOW()");

  values.push(expenseId);
  values.push(companyId);

  const result = await pool.query(
    `
    UPDATE expenses
    SET ${fields.join(", ")}
    WHERE id = $${parameterIndex}
      AND company_id = $${parameterIndex + 1}
    RETURNING *
    `,
    values
  );

  if (!result.rows[0]) {
    const error = new Error("Expense not found.");
    error.statusCode = 404;
    throw error;
  }

  return result.rows[0];
}

export async function deleteExpense(
  expenseId,
  companyId
) {
  const result = await pool.query(
    `
    DELETE FROM expenses
    WHERE id = $1
      AND company_id = $2
    RETURNING id, description
    `,
    [expenseId, companyId]
  );

  if (!result.rows[0]) {
    const error = new Error("Expense not found.");
    error.statusCode = 404;
    throw error;
  }

  return result.rows[0];
}

export async function getProjectBudgetSummary(
  projectId,
  companyId
) {
  const projectResult = await pool.query(
    `
    SELECT
      id,
      name,
      project_code,
      budget
    FROM projects
    WHERE id = $1
      AND company_id = $2
    LIMIT 1
    `,
    [projectId, companyId]
  );

  if (!projectResult.rows[0]) {
    const error = new Error("Project not found.");
    error.statusCode = 404;
    throw error;
  }

  const expenseResult = await pool.query(
    `
    SELECT
      COALESCE(SUM(amount), 0) AS total_spent,
      COUNT(*)::INTEGER AS expense_count
    FROM expenses
    WHERE project_id = $1
      AND company_id = $2
    `,
    [projectId, companyId]
  );

  const project = projectResult.rows[0];
  const totalSpent = Number(
    expenseResult.rows[0].total_spent
  );
  const budget = Number(project.budget || 0);

  const remaining = budget - totalSpent;

  const percentageUsed =
    budget > 0
      ? Number(((totalSpent / budget) * 100).toFixed(2))
      : 0;

  return {
    project_id: project.id,
    project_name: project.name,
    project_code: project.project_code,
    budget: project.budget,
    total_spent: totalSpent.toFixed(2),
    remaining_budget: remaining.toFixed(2),
    percentage_used: percentageUsed,
    expense_count:
      expenseResult.rows[0].expense_count,
  };
}