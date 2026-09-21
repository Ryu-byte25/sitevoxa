import pool from "../config/database.js";

/*
|--------------------------------------------------------------------------
| Budget Service
|--------------------------------------------------------------------------
|
| Budget is stored on:
|
|   projects.budget
|
| Expenses are stored on:
|
|   expenses
|
| Company-wide visibility:
|
|   owner
|       -> all company projects
|
|   admin
|       -> all company projects
|
|   project_manager
|       -> projects where the authenticated user is assigned
|          as project_manager
|
| Project-level authorization is handled by the route middleware.
|
| IMPORTANT RESPONSE CONTRACT
|--------------------------------------------------------------------------
|
| This service intentionally returns camelCase fields that match the
| Budget frontend API contract.
|
|--------------------------------------------------------------------------
*/


/*
|--------------------------------------------------------------------------
| Shared helpers
|--------------------------------------------------------------------------
*/

function normalizeRole(role) {
  return String(role || "")
    .trim()
    .toLowerCase();
}


function calculateFinancials(
  budget,
  totalSpent
) {
  const normalizedBudget =
    budget === null ||
    budget === undefined
      ? null
      : Number(budget);

  const normalizedSpent =
    Number(totalSpent) || 0;

  const remaining =
    normalizedBudget === null
      ? null
      : normalizedBudget - normalizedSpent;

  let utilization = null;

  if (
    normalizedBudget !== null &&
    normalizedBudget > 0
  ) {
    utilization =
      (normalizedSpent / normalizedBudget) * 100;
  } else if (
    normalizedBudget !== null &&
    normalizedBudget === 0
  ) {
    utilization =
      normalizedSpent > 0
        ? 100
        : 0;
  }

  return {
    budget: normalizedBudget,

    totalSpent:
      normalizedSpent,

    remaining,

    utilization:
      utilization === null
        ? null
        : Number(
            utilization.toFixed(2)
          ),
  };
}


/*
|--------------------------------------------------------------------------
| Normalize expense rows
|--------------------------------------------------------------------------
|
| The frontend uses:
|
|   projectName
|   projectCode
|   creatorFirstName
|   creatorLastName
|
| We also expose createdByFirstName/createdByLastName aliases so older
| frontend components remain compatible.
|
|--------------------------------------------------------------------------
*/

function normalizeExpenseRow(row) {
  const creatorFirstName =
    row.creator_first_name || null;

  const creatorLastName =
    row.creator_last_name || null;

  const creatorEmail =
    row.creator_email || null;

  const projectName =
    row.project_name || null;

  const projectCode =
    row.project_code || null;

  return {
    id:
      row.id,

    companyId:
      row.company_id,

    projectId:
      row.project_id,

    createdBy:
      row.created_by,

    category:
      row.category,

    description:
      row.description,

    amount:
      Number(row.amount) || 0,

    expenseDate:
      row.expense_date,

    vendorName:
      row.vendor_name,

    referenceNumber:
      row.reference_number,

    notes:
      row.notes,

    createdAt:
      row.created_at,

    updatedAt:
      row.updated_at,

    projectName,

    projectCode,

    projectStatus:
      row.project_status,

    creatorFirstName,

    creatorLastName,

    creatorEmail,

    /*
    |--------------------------------------------------------------------------
    | Compatibility aliases
    |--------------------------------------------------------------------------
    */

    createdByFirstName:
      creatorFirstName,

    createdByLastName:
      creatorLastName,

    createdByEmail:
      creatorEmail,

    createdByName:
      [
        creatorFirstName,
        creatorLastName,
      ]
        .filter(Boolean)
        .join(" ") || null,
  };
}


/*
|--------------------------------------------------------------------------
| Get project budget summary
|--------------------------------------------------------------------------
*/

export async function getProjectBudget(
  projectId,
  companyId
) {
  const result =
    await pool.query(
      `
      SELECT
        p.id AS project_id,
        p.company_id,
        p.name AS project_name,
        p.project_code,
        p.status,

        p.budget,
        COALESCE(p.contingency_amount, 0) AS contingency_amount,
        p.budget_status,

        COALESCE(SUM(e.amount), 0) AS total_spent,
        COUNT(e.id)::INTEGER AS expense_count,

        COALESCE((
          SELECT SUM(bc.amount)
          FROM budget_commitments bc
          WHERE bc.project_id = p.id
            AND bc.company_id = p.company_id
            AND bc.status NOT IN ('cancelled', 'paid')
        ), 0) AS committed_amount,

        COALESCE((
          SELECT SUM(bcat.allocated_amount)
          FROM budget_categories bcat
          WHERE bcat.project_id = p.id
            AND bcat.company_id = p.company_id
            AND bcat.is_active = TRUE
        ), 0) AS category_allocated_amount

      FROM projects p

      LEFT JOIN expenses e
        ON e.project_id = p.id
        AND e.company_id = p.company_id

      WHERE p.id = $1
        AND p.company_id = $2

      GROUP BY
        p.id, p.company_id, p.name, p.project_code, p.status,
        p.budget, p.contingency_amount, p.budget_status

      LIMIT 1
      `,
      [
        projectId,
        companyId,
      ]
    );

  if (
    result.rows.length === 0
  ) {
    return null;
  }

  const row =
    result.rows[0];

  const financials =
    calculateFinancials(
      row.budget,
      row.total_spent
    );

  const approvedBudget = Number(row.budget) || 0;
  const contingency = Number(row.contingency_amount) || 0;
  const committedAmount = Number(row.committed_amount) || 0;
  const totalSpent = Number(row.total_spent) || 0;
  const forecast = totalSpent + committedAmount;
  const forecastVariance = approvedBudget - forecast;

  return {
    id:
      row.project_id,

    projectId:
      row.project_id,

    companyId:
      row.company_id,

    name:
      row.project_name,

    projectName:
      row.project_name,

    projectCode:
      row.project_code,

    status:
      row.status,

    ...financials,

    contingencyAmount: contingency,
    budgetStatus: row.budget_status || 'active',
    committedAmount,
    categoryAllocatedAmount: Number(row.category_allocated_amount) || 0,
    forecast,
    forecastVariance,
    forecastUtilization: approvedBudget > 0 ? (forecast / approvedBudget) * 100 : 0,
    availableAfterCommitments: approvedBudget - forecast,

    expenseCount:
      Number(
        row.expense_count
      ) || 0,
  };
}


/*
|--------------------------------------------------------------------------
| Update project budget
|--------------------------------------------------------------------------
*/

export async function updateProjectBudget({
  projectId,
  companyId,
  budget,
  contingencyAmount = 0,
  reason = "Budget updated",
  referenceNumber = null,
  userId = null,
}) {
  const client = await pool.connect();

  try {
    await client.query("BEGIN");

    const current = await client.query(
      `SELECT budget, COALESCE(contingency_amount, 0) AS contingency_amount
       FROM projects WHERE id = $1 AND company_id = $2 FOR UPDATE`,
      [projectId, companyId]
    );

    if (!current.rows.length) {
      await client.query("ROLLBACK");
      return null;
    }

    const previousBudget = Number(current.rows[0].budget) || 0;
    const previousContingency = Number(current.rows[0].contingency_amount) || 0;

    await client.query(
      `UPDATE projects
       SET budget = $1, contingency_amount = $2, updated_at = NOW()
       WHERE id = $3 AND company_id = $4`,
      [budget, contingencyAmount, projectId, companyId]
    );

    if (userId && previousBudget !== Number(budget)) {
      await client.query(
        `INSERT INTO budget_revisions
          (company_id, project_id, created_by, previous_budget, revised_budget, adjustment_amount, reason, reference_number)
         VALUES ($1,$2,$3,$4,$5,$6,$7,$8)`,
        [companyId, projectId, userId, previousBudget, budget, Number(budget) - previousBudget, reason, referenceNumber]
      );
    }

    await client.query("COMMIT");

    return getProjectBudget(projectId, companyId);
  } catch (error) {
    await client.query("ROLLBACK");
    throw error;
  } finally {
    client.release();
  }
}

/*
|--------------------------------------------------------------------------
| Get project expenses
|--------------------------------------------------------------------------
*/

export async function getProjectExpenses({
  projectId,
  companyId,
  category,
  search,
  startDate,
  endDate,
}) {
  const values = [
    projectId,
    companyId,
  ];

  const conditions = [
    "e.project_id = $1",
    "e.company_id = $2",
  ];

  if (category) {
    values.push(category);

    conditions.push(
      `LOWER(e.category) = LOWER($${values.length})`
    );
  }

  if (search) {
    values.push(
      `%${search}%`
    );

    conditions.push(
      `(
        e.description ILIKE $${values.length}
        OR e.vendor_name ILIKE $${values.length}
        OR e.reference_number ILIKE $${values.length}
        OR e.notes ILIKE $${values.length}
      )`
    );
  }

  if (startDate) {
    values.push(startDate);

    conditions.push(
      `e.expense_date >= $${values.length}`
    );
  }

  if (endDate) {
    values.push(endDate);

    conditions.push(
      `e.expense_date <= $${values.length}`
    );
  }

  const result =
    await pool.query(
      `
      SELECT
        e.id,
        e.company_id,
        e.project_id,
        e.created_by,

        e.category,
        e.description,
        e.amount,
        e.expense_date,

        e.vendor_name,
        e.reference_number,
        e.notes,

        e.created_at,
        e.updated_at,

        p.name AS project_name,
        p.project_code,
        p.status AS project_status,

        creator.first_name AS creator_first_name,
        creator.last_name AS creator_last_name,
        creator.email AS creator_email

      FROM expenses e

      INNER JOIN projects p
        ON p.id = e.project_id
        AND p.company_id = e.company_id

      INNER JOIN users creator
        ON creator.id = e.created_by

      WHERE ${conditions.join(
        "\n        AND "
      )}

      ORDER BY
        e.expense_date DESC,
        e.created_at DESC
      `,
      values
    );

  return result.rows.map(
    normalizeExpenseRow
  );
}


/*
|--------------------------------------------------------------------------
| Get one expense
|--------------------------------------------------------------------------
*/

export async function getExpenseById({
  projectId,
  companyId,
  expenseId,
}) {
  const result =
    await pool.query(
      `
      SELECT
        e.id,
        e.company_id,
        e.project_id,
        e.created_by,

        e.category,
        e.description,
        e.amount,
        e.expense_date,

        e.vendor_name,
        e.reference_number,
        e.notes,

        e.created_at,
        e.updated_at,

        p.name AS project_name,
        p.project_code,
        p.status AS project_status,

        creator.first_name AS creator_first_name,
        creator.last_name AS creator_last_name,
        creator.email AS creator_email

      FROM expenses e

      INNER JOIN projects p
        ON p.id = e.project_id
        AND p.company_id = e.company_id

      INNER JOIN users creator
        ON creator.id = e.created_by

      WHERE e.id = $1
        AND e.project_id = $2
        AND e.company_id = $3

      LIMIT 1
      `,
      [
        expenseId,
        projectId,
        companyId,
      ]
    );

  return result.rows.length
    ? normalizeExpenseRow(
        result.rows[0]
      )
    : null;
}


/*
|--------------------------------------------------------------------------
| Create expense
|--------------------------------------------------------------------------
|
| IMPORTANT:
| This function DOES record the expense in PostgreSQL.
|
|--------------------------------------------------------------------------
*/

export async function createExpense({
  projectId,
  companyId,
  userId,
  category,
  description,
  amount,
  expenseDate,
  vendorName,
  referenceNumber,
  notes,
}) {
  /*
  |--------------------------------------------------------------------------
  | Verify project belongs to company
  |--------------------------------------------------------------------------
  */

  const projectResult =
    await pool.query(
      `
      SELECT
        id,
        company_id
      FROM projects

      WHERE id = $1
        AND company_id = $2

      LIMIT 1
      `,
      [
        projectId,
        companyId,
      ]
    );

  if (
    projectResult.rows.length === 0
  ) {
    const error =
      new Error(
        "Project not found."
      );

    error.code =
      "PROJECT_NOT_FOUND";

    throw error;
  }

  /*
  |--------------------------------------------------------------------------
  | Insert expense
  |--------------------------------------------------------------------------
  */

  const result =
    await pool.query(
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
        $1,
        $2,
        $3,
        $4,
        $5,
        $6,
        COALESCE($7, CURRENT_DATE),
        $8,
        $9,
        $10
      )

      RETURNING id
      `,
      [
        companyId,
        projectId,
        userId,
        category,
        description,
        amount,
        expenseDate,
        vendorName,
        referenceNumber,
        notes,
      ]
    );

  if (
    result.rows.length === 0
  ) {
    throw new Error(
      "Expense was not created."
    );
  }

  return getExpenseById({
    projectId,
    companyId,
    expenseId:
      result.rows[0].id,
  });
}


/*
|--------------------------------------------------------------------------
| Update expense
|--------------------------------------------------------------------------
*/

export async function updateExpense({
  expenseId,
  projectId,
  companyId,

  category,
  description,
  amount,
  expenseDate,
  vendorName,
  referenceNumber,
  notes,
}) {
  const result =
    await pool.query(
      `
      UPDATE expenses

      SET
        category = COALESCE(
          $1,
          category
        ),

        description = COALESCE(
          $2,
          description
        ),

        amount = COALESCE(
          $3,
          amount
        ),

        expense_date = COALESCE(
          $4,
          expense_date
        ),

        vendor_name = COALESCE(
          $5,
          vendor_name
        ),

        reference_number = COALESCE(
          $6,
          reference_number
        ),

        notes = COALESCE(
          $7,
          notes
        ),

        updated_at = NOW()

      WHERE id = $8
        AND project_id = $9
        AND company_id = $10

      RETURNING id
      `,
      [
        category,
        description,
        amount,
        expenseDate,
        vendorName,
        referenceNumber,
        notes,
        expenseId,
        projectId,
        companyId,
      ]
    );

  if (
    result.rows.length === 0
  ) {
    return null;
  }

  return getExpenseById({
    projectId,
    companyId,
    expenseId,
  });
}


/*
|--------------------------------------------------------------------------
| Delete expense
|--------------------------------------------------------------------------
*/

export async function deleteExpense({
  expenseId,
  projectId,
  companyId,
}) {
  const result =
    await pool.query(
      `
      DELETE FROM expenses

      WHERE id = $1
        AND project_id = $2
        AND company_id = $3

      RETURNING
        id,
        description,
        amount
      `,
      [
        expenseId,
        projectId,
        companyId,
      ]
    );

  return result.rows[0] || null;
}


/*
|--------------------------------------------------------------------------
| Get expense category totals
|--------------------------------------------------------------------------
*/

export async function getExpenseCategoryTotals({
  projectId,
  companyId,
}) {
  const result =
    await pool.query(
      `
      SELECT
        LOWER(category) AS category,

        COALESCE(
          SUM(amount),
          0
        ) AS total,

        COUNT(*)::INTEGER AS count

      FROM expenses

      WHERE project_id = $1
        AND company_id = $2

      GROUP BY
        LOWER(category)

      ORDER BY
        total DESC
      `,
      [
        projectId,
        companyId,
      ]
    );

  return result.rows.map(
    (row) => {
      const total =
        Number(row.total) || 0;

      const count =
        Number(row.count) || 0;

      return {
        category:
          row.category,

        total,

        totalAmount:
          total,

        amount:
          total,

        count,
      };
    }
  );
}


/*
|--------------------------------------------------------------------------
| Get project budget dashboard
|--------------------------------------------------------------------------
*/

export async function getBudgetDashboard({
  projectId,
  companyId,
}) {
  const [
    budget,
    categoryTotals,
    recentExpenses,
  ] = await Promise.all([
    getProjectBudget(
      projectId,
      companyId
    ),

    getExpenseCategoryTotals({
      projectId,
      companyId,
    }),

    getProjectExpenses({
      projectId,
      companyId,
    }),
  ]);

  if (!budget) {
    return null;
  }

  const [categoriesResult, commitmentsResult, revisionsResult] = await Promise.all([
    pool.query(
      `SELECT id, name, description, allocated_amount, sort_order, is_active
       FROM budget_categories
       WHERE project_id = $1 AND company_id = $2
       ORDER BY sort_order ASC, name ASC`,
      [projectId, companyId]
    ),
    pool.query(
      `SELECT id, title, description, vendor_name, reference_number, commitment_type, status, amount, committed_date, expected_date, notes
       FROM budget_commitments
       WHERE project_id = $1 AND company_id = $2
       ORDER BY committed_date DESC, created_at DESC`,
      [projectId, companyId]
    ),
    pool.query(
      `SELECT br.id, br.previous_budget, br.revised_budget, br.adjustment_amount, br.reason, br.reference_number, br.created_at,
              u.first_name, u.last_name, u.email
       FROM budget_revisions br
       LEFT JOIN users u ON u.id = br.created_by
       WHERE br.project_id = $1 AND br.company_id = $2
       ORDER BY br.created_at DESC`,
      [projectId, companyId]
    ),
  ]);

  const commitments = commitmentsResult.rows.map(row => ({
    id: row.id, title: row.title, description: row.description, vendorName: row.vendor_name,
    referenceNumber: row.reference_number, commitmentType: row.commitment_type, status: row.status,
    amount: Number(row.amount) || 0, committedDate: row.committed_date, expectedDate: row.expected_date, notes: row.notes,
  }));

  const revisions = revisionsResult.rows.map(row => ({
    id: row.id, previousBudget: Number(row.previous_budget) || 0, revisedBudget: Number(row.revised_budget) || 0,
    adjustmentAmount: Number(row.adjustment_amount) || 0, reason: row.reason, referenceNumber: row.reference_number,
    createdAt: row.created_at, createdBy: [row.first_name, row.last_name].filter(Boolean).join(' ') || row.email || 'System',
  }));

  return {
    ...budget,
    categoryTotals,
    categories: categoriesResult.rows.map(row => ({
      id: row.id, name: row.name, description: row.description, allocatedAmount: Number(row.allocated_amount) || 0,
      sortOrder: row.sort_order, isActive: row.is_active,
    })),
    commitments,
    revisions,
    recentExpenses: recentExpenses.slice(0, 10),
  };
}


/*
|--------------------------------------------------------------------------
| Project visibility condition
|--------------------------------------------------------------------------
|
| Parameters:
|
|   $1 = companyId
|   $2 = userId
|   $3 = role
|
|--------------------------------------------------------------------------
*/

function getProjectVisibilityCondition() {
  return `
    p.company_id = $1

    AND (
      $3 IN ('owner', 'admin')

      OR (
        $3 = 'project_manager'

        AND EXISTS (
          SELECT 1

          FROM project_members pm

          INNER JOIN company_members cm
            ON cm.id = pm.company_member_id

          INNER JOIN users u
            ON u.id = cm.user_id

          WHERE pm.project_id = p.id
            AND cm.company_id = p.company_id
            AND cm.user_id = $2
            AND u.is_active = TRUE
            AND LOWER(
              TRIM(pm.role)
            ) = 'project_manager'
        )
      )
    )
  `;
}


/*
|--------------------------------------------------------------------------
| Build company expense filters
|--------------------------------------------------------------------------
*/

function buildCompanyExpenseFilters({
  projectId,
  category,
  vendor,
  personId,
  search,
  startDate,
  endDate,
  minAmount,
  maxAmount,
}) {
  const values = [];
  const conditions = [];

  conditions.push(
    getProjectVisibilityCondition()
  );

  /*
  |--------------------------------------------------------------------------
  | Project
  |--------------------------------------------------------------------------
  */

  if (projectId) {
    values.push(projectId);

    conditions.push(
      `e.project_id = $${values.length + 3}`
    );
  }

  /*
  |--------------------------------------------------------------------------
  | Category
  |--------------------------------------------------------------------------
  */

  if (category) {
    values.push(category);

    conditions.push(
      `LOWER(e.category) = LOWER($${values.length + 3})`
    );
  }

  /*
  |--------------------------------------------------------------------------
  | Vendor
  |--------------------------------------------------------------------------
  */

  if (vendor) {
    values.push(
      `%${vendor}%`
    );

    conditions.push(
      `e.vendor_name ILIKE $${values.length + 3}`
    );
  }

  /*
  |--------------------------------------------------------------------------
  | Person
  |--------------------------------------------------------------------------
  */

  if (personId) {
    values.push(personId);

    conditions.push(
      `e.created_by = $${values.length + 3}`
    );
  }

  /*
  |--------------------------------------------------------------------------
  | Search
  |--------------------------------------------------------------------------
  */

  if (search) {
    values.push(
      `%${search}%`
    );

    const parameter =
      `$${values.length + 3}`;

    conditions.push(
      `(
        e.description ILIKE ${parameter}
        OR e.vendor_name ILIKE ${parameter}
        OR e.reference_number ILIKE ${parameter}
        OR e.notes ILIKE ${parameter}
        OR p.name ILIKE ${parameter}
        OR p.project_code ILIKE ${parameter}
        OR creator.first_name ILIKE ${parameter}
        OR creator.last_name ILIKE ${parameter}
        OR creator.email ILIKE ${parameter}
      )`
    );
  }

  /*
  |--------------------------------------------------------------------------
  | Start date
  |--------------------------------------------------------------------------
  */

  if (startDate) {
    values.push(startDate);

    conditions.push(
      `e.expense_date >= $${values.length + 3}`
    );
  }

  /*
  |--------------------------------------------------------------------------
  | End date
  |--------------------------------------------------------------------------
  */

  if (endDate) {
    values.push(endDate);

    conditions.push(
      `e.expense_date <= $${values.length + 3}`
    );
  }

  /*
  |--------------------------------------------------------------------------
  | Minimum amount
  |--------------------------------------------------------------------------
  */

  if (
    minAmount !== null &&
    minAmount !== undefined
  ) {
    values.push(minAmount);

    conditions.push(
      `e.amount >= $${values.length + 3}`
    );
  }

  /*
  |--------------------------------------------------------------------------
  | Maximum amount
  |--------------------------------------------------------------------------
  */

  if (
    maxAmount !== null &&
    maxAmount !== undefined
  ) {
    values.push(maxAmount);

    conditions.push(
      `e.amount <= $${values.length + 3}`
    );
  }

  return {
    conditions,
    values,
  };
}


/*
|--------------------------------------------------------------------------
| Get company expense explorer
|--------------------------------------------------------------------------
*/

export async function getCompanyExpenses({
  companyId,
  userId,
  role,

  projectId,
  category,
  vendor,
  personId,
  search,

  startDate,
  endDate,

  minAmount,
  maxAmount,

  page = 1,
  limit = 25,
}) {
  if (!companyId) {
    throw new Error(
      "Company ID is required."
    );
  }

  if (!userId) {
    throw new Error(
      "User ID is required."
    );
  }

  const normalizedRole =
    normalizeRole(role);

  const safePage =
    Math.max(
      1,
      Number.parseInt(
        page,
        10
      ) || 1
    );

  const safeLimit =
    Math.min(
      100,
      Math.max(
        1,
        Number.parseInt(
          limit,
          10
        ) || 25
      )
    );

  const offset =
    (safePage - 1) *
    safeLimit;

  const filter =
    buildCompanyExpenseFilters({
      projectId,
      category,
      vendor,
      personId,
      search,
      startDate,
      endDate,
      minAmount,
      maxAmount,
    });

  const filterValues =
    filter.values;

  /*
  |--------------------------------------------------------------------------
  | Count
  |--------------------------------------------------------------------------
  */

  const countResult =
    await pool.query(
      `
      SELECT
        COUNT(*)::INTEGER AS total

      FROM expenses e

      INNER JOIN projects p
        ON p.id = e.project_id
        AND p.company_id = e.company_id

      INNER JOIN users creator
        ON creator.id = e.created_by

      WHERE
        ${filter.conditions.join(
          "\n        AND "
        )}
      `,
      [
        companyId,
        userId,
        normalizedRole,
        ...filterValues,
      ]
    );

  const total =
    Number(
      countResult.rows[0]?.total
    ) || 0;

  /*
  |--------------------------------------------------------------------------
  | Expenses
  |--------------------------------------------------------------------------
  */

  const dataResult =
    await pool.query(
      `
      SELECT
        e.id,
        e.company_id,
        e.project_id,
        e.created_by,

        e.category,
        e.description,
        e.amount,
        e.expense_date,

        e.vendor_name,
        e.reference_number,
        e.notes,

        e.created_at,
        e.updated_at,

        p.name AS project_name,
        p.project_code,
        p.status AS project_status,

        creator.first_name AS creator_first_name,
        creator.last_name AS creator_last_name,
        creator.email AS creator_email

      FROM expenses e

      INNER JOIN projects p
        ON p.id = e.project_id
        AND p.company_id = e.company_id

      INNER JOIN users creator
        ON creator.id = e.created_by

      WHERE
        ${filter.conditions.join(
          "\n        AND "
        )}

      ORDER BY
        e.expense_date DESC,
        e.created_at DESC

      LIMIT $${filterValues.length + 4}
      OFFSET $${filterValues.length + 5}
      `,
      [
        companyId,
        userId,
        normalizedRole,
        ...filterValues,
        safeLimit,
        offset,
      ]
    );

  const expenses =
    dataResult.rows.map(
      normalizeExpenseRow
    );

  /*
  |--------------------------------------------------------------------------
  | Filter options
  |--------------------------------------------------------------------------
  |
  | These are intentionally returned as filterOptions because that is the
  | contract consumed by Budget.jsx.
  |
  |--------------------------------------------------------------------------
  */

  const filterOptions =
    await getCompanyExpenseFilterOptions({
      companyId,
      userId,
      role: normalizedRole,
    });

  return {
    expenses,

    pagination: {
      page:
        safePage,

      limit:
        safeLimit,

      total,

      totalPages:
        total === 0
          ? 0
          : Math.ceil(
              total / safeLimit
            ),

      hasNextPage:
        safePage * safeLimit <
        total,

      hasPreviousPage:
        safePage > 1,
    },

    filterOptions,

    filters: {
      projectId:
        projectId || null,

      category:
        category || null,

      vendor:
        vendor || null,

      personId:
        personId || null,

      search:
        search || null,

      startDate:
        startDate || null,

      endDate:
        endDate || null,

      minAmount:
        minAmount ?? null,

      maxAmount:
        maxAmount ?? null,
    },
  };
}


/*
|--------------------------------------------------------------------------
| Company expense filter options
|--------------------------------------------------------------------------
*/

async function getCompanyExpenseFilterOptions({
  companyId,
  userId,
  role,
}) {
  const visibilityCondition =
    getProjectVisibilityCondition();

  /*
  |--------------------------------------------------------------------------
  | Projects
  |--------------------------------------------------------------------------
  */

  const projectResult =
    await pool.query(
      `
      SELECT DISTINCT
        p.id AS project_id,
        p.name AS project_name,
        p.project_code

      FROM projects p

      WHERE ${visibilityCondition}

      ORDER BY
        p.name ASC
      `,
      [
        companyId,
        userId,
        role,
      ]
    );

  /*
  |--------------------------------------------------------------------------
  | People
  |--------------------------------------------------------------------------
  */

  const peopleResult =
    await pool.query(
      `
      SELECT DISTINCT
        creator.id AS person_id,
        creator.first_name,
        creator.last_name,
        creator.email

      FROM expenses e

      INNER JOIN projects p
        ON p.id = e.project_id
        AND p.company_id = e.company_id

      INNER JOIN users creator
        ON creator.id = e.created_by

      WHERE ${visibilityCondition}

      ORDER BY
        creator.first_name ASC,
        creator.last_name ASC
      `,
      [
        companyId,
        userId,
        role,
      ]
    );

  /*
  |--------------------------------------------------------------------------
  | Categories
  |--------------------------------------------------------------------------
  */

  const categoryResult =
    await pool.query(
      `
      SELECT DISTINCT
        LOWER(e.category) AS category

      FROM expenses e

      INNER JOIN projects p
        ON p.id = e.project_id
        AND p.company_id = e.company_id

      WHERE ${visibilityCondition}

      ORDER BY
        category ASC
      `,
      [
        companyId,
        userId,
        role,
      ]
    );

  return {
    projects:
      projectResult.rows.map(
        (row) => ({
          id:
            row.project_id,

          projectId:
            row.project_id,

          name:
            row.project_name,

          projectName:
            row.project_name,

          projectCode:
            row.project_code,
        })
      ),

    people:
      peopleResult.rows.map(
        (row) => ({
          id:
            row.person_id,

          personId:
            row.person_id,

          firstName:
            row.first_name,

          lastName:
            row.last_name,

          email:
            row.email,
        })
      ),

    categories:
      categoryResult.rows.map(
        (row) => ({
          category:
            row.category,
        })
      ),
  };
}


/*
|--------------------------------------------------------------------------
| Get company expense by ID
|--------------------------------------------------------------------------
*/

export async function getCompanyExpenseById({
  companyId,
  userId,
  role,
  expenseId,
}) {
  const normalizedRole =
    normalizeRole(role);

  const result =
    await pool.query(
      `
      SELECT
        e.id,
        e.company_id,
        e.project_id,
        e.created_by,

        e.category,
        e.description,
        e.amount,
        e.expense_date,

        e.vendor_name,
        e.reference_number,
        e.notes,

        e.created_at,
        e.updated_at,

        p.name AS project_name,
        p.project_code,
        p.status AS project_status,

        creator.first_name AS creator_first_name,
        creator.last_name AS creator_last_name,
        creator.email AS creator_email

      FROM expenses e

      INNER JOIN projects p
        ON p.id = e.project_id
        AND p.company_id = e.company_id

      INNER JOIN users creator
        ON creator.id = e.created_by

      WHERE
        e.id = $4

        AND
        ${getProjectVisibilityCondition()}

      LIMIT 1
      `,
      [
        companyId,
        userId,
        normalizedRole,
        expenseId,
      ]
    );

  if (
    result.rows.length === 0
  ) {
    return null;
  }

  return normalizeExpenseRow(
    result.rows[0]
  );
}


/*
|--------------------------------------------------------------------------
| Company expense analytics
|--------------------------------------------------------------------------
*/

export async function getCompanyExpenseAnalytics({
  companyId,
  userId,
  role,

  projectId,
  category,
  vendor,
  personId,
  search,

  startDate,
  endDate,

  minAmount,
  maxAmount,
}) {
  if (!companyId) {
    throw new Error(
      "Company ID is required."
    );
  }

  if (!userId) {
    throw new Error(
      "User ID is required."
    );
  }

  const normalizedRole =
    normalizeRole(role);

  const filter =
    buildCompanyExpenseFilters({
      projectId,
      category,
      vendor,
      personId,
      search,
      startDate,
      endDate,
      minAmount,
      maxAmount,
    });

  const whereClause =
    filter.conditions.join(
      "\n        AND "
    );

  const baseValues = [
    companyId,
    userId,
    normalizedRole,
    ...filter.values,
  ];

  /*
  |--------------------------------------------------------------------------
  | Summary
  |--------------------------------------------------------------------------
  */

  const summaryResult =
    await pool.query(
      `
      SELECT
        COUNT(*)::INTEGER AS expense_count,

        COALESCE(
          SUM(e.amount),
          0
        ) AS total_amount,

        COALESCE(
          AVG(e.amount),
          0
        ) AS average_amount,

        COALESCE(
          MAX(e.amount),
          0
        ) AS largest_amount

      FROM expenses e

      INNER JOIN projects p
        ON p.id = e.project_id
        AND p.company_id = e.company_id

      INNER JOIN users creator
        ON creator.id = e.created_by

      WHERE
        ${whereClause}
      `,
      baseValues
    );

  const summaryRow =
    summaryResult.rows[0];

  /*
  |--------------------------------------------------------------------------
  | Category analytics
  |--------------------------------------------------------------------------
  */

  const categoryResult =
    await pool.query(
      `
      SELECT
        LOWER(e.category) AS category,

        COUNT(*)::INTEGER AS expense_count,

        COALESCE(
          SUM(e.amount),
          0
        ) AS total_amount

      FROM expenses e

      INNER JOIN projects p
        ON p.id = e.project_id
        AND p.company_id = e.company_id

      INNER JOIN users creator
        ON creator.id = e.created_by

      WHERE
        ${whereClause}

      GROUP BY
        LOWER(e.category)

      ORDER BY
        total_amount DESC
      `,
      baseValues
    );

  /*
  |--------------------------------------------------------------------------
  | Person analytics
  |--------------------------------------------------------------------------
  */

  const personResult =
    await pool.query(
      `
      SELECT
        creator.id AS person_id,

        creator.first_name,
        creator.last_name,
        creator.email,

        COUNT(*)::INTEGER AS expense_count,

        COALESCE(
          SUM(e.amount),
          0
        ) AS total_amount,

        COALESCE(
          AVG(e.amount),
          0
        ) AS average_amount,

        COALESCE(
          MAX(e.amount),
          0
        ) AS largest_amount

      FROM expenses e

      INNER JOIN projects p
        ON p.id = e.project_id
        AND p.company_id = e.company_id

      INNER JOIN users creator
        ON creator.id = e.created_by

      WHERE
        ${whereClause}

      GROUP BY
        creator.id,
        creator.first_name,
        creator.last_name,
        creator.email

      ORDER BY
        total_amount DESC
      `,
      baseValues
    );

  /*
  |--------------------------------------------------------------------------
  | Project analytics
  |--------------------------------------------------------------------------
  */

  const projectResult =
    await pool.query(
      `
      SELECT
        p.id AS project_id,
        p.name AS project_name,
        p.project_code,

        COUNT(*)::INTEGER AS expense_count,

        COALESCE(
          SUM(e.amount),
          0
        ) AS total_amount,

        COALESCE(
          AVG(e.amount),
          0
        ) AS average_amount,

        COALESCE(
          MAX(e.amount),
          0
        ) AS largest_amount

      FROM expenses e

      INNER JOIN projects p
        ON p.id = e.project_id
        AND p.company_id = e.company_id

      INNER JOIN users creator
        ON creator.id = e.created_by

      WHERE
        ${whereClause}

      GROUP BY
        p.id,
        p.name,
        p.project_code

      ORDER BY
        total_amount DESC
      `,
      baseValues
    );

  /*
  |--------------------------------------------------------------------------
  | Monthly analytics
  |--------------------------------------------------------------------------
  */

  const monthlyResult =
    await pool.query(
      `
      SELECT
        DATE_TRUNC(
          'month',
          e.expense_date
        ) AS month,

        COUNT(*)::INTEGER AS expense_count,

        COALESCE(
          SUM(e.amount),
          0
        ) AS total_amount

      FROM expenses e

      INNER JOIN projects p
        ON p.id = e.project_id
        AND p.company_id = e.company_id

      INNER JOIN users creator
        ON creator.id = e.created_by

      WHERE
        ${whereClause}

      GROUP BY
        DATE_TRUNC(
          'month',
          e.expense_date
        )

      ORDER BY
        month ASC
      `,
      baseValues
    );

  /*
  |--------------------------------------------------------------------------
  | Normalize summary
  |--------------------------------------------------------------------------
  */

  const summary = {
    expenseCount:
      Number(
        summaryRow?.expense_count
      ) || 0,

    totalAmount:
      Number(
        summaryRow?.total_amount
      ) || 0,

    averageAmount:
      Number(
        Number(
          summaryRow?.average_amount ||
          0
        ).toFixed(2)
      ),

    largestAmount:
      Number(
        summaryRow?.largest_amount
      ) || 0,
  };

  /*
  |--------------------------------------------------------------------------
  | Category breakdown
  |--------------------------------------------------------------------------
  */

  const categoryBreakdown =
    categoryResult.rows.map(
      (row) => ({
        category:
          row.category,

        expenseCount:
          Number(
            row.expense_count
          ) || 0,

        totalAmount:
          Number(
            row.total_amount
          ) || 0,
      })
    );

  /*
  |--------------------------------------------------------------------------
  | Person breakdown
  |--------------------------------------------------------------------------
  */

  const personBreakdown =
    personResult.rows.map(
      (row) => ({
        personId:
          row.person_id,

        firstName:
          row.first_name,

        lastName:
          row.last_name,

        email:
          row.email,

        expenseCount:
          Number(
            row.expense_count
          ) || 0,

        totalAmount:
          Number(
            row.total_amount
          ) || 0,

        averageAmount:
          Number(
            Number(
              row.average_amount ||
              0
            ).toFixed(2)
          ),

        largestAmount:
          Number(
            row.largest_amount
          ) || 0,
      })
    );

  /*
  |--------------------------------------------------------------------------
  | Project breakdown
  |--------------------------------------------------------------------------
  */

  const projectBreakdown =
    projectResult.rows.map(
      (row) => ({
        projectId:
          row.project_id,

        id:
          row.project_id,

        projectName:
          row.project_name,

        name:
          row.project_name,

        projectCode:
          row.project_code,

        expenseCount:
          Number(
            row.expense_count
          ) || 0,

        totalAmount:
          Number(
            row.total_amount
          ) || 0,

        averageAmount:
          Number(
            Number(
              row.average_amount ||
              0
            ).toFixed(2)
          ),

        largestAmount:
          Number(
            row.largest_amount
          ) || 0,
      })
    );

  /*
  |--------------------------------------------------------------------------
  | Monthly breakdown
  |--------------------------------------------------------------------------
  */

  const monthlyBreakdown =
    monthlyResult.rows.map(
      (row) => {
        const month =
          row.month;

        const monthLabel =
          month
            ? new Date(
                month
              ).toLocaleDateString(
                "en-US",
                {
                  month:
                    "short",
                  year:
                    "numeric",
                }
              )
            : null;

        return {
          month,

          monthLabel,

          period:
            monthLabel,

          expenseCount:
            Number(
              row.expense_count
            ) || 0,

          totalAmount:
            Number(
              row.total_amount
            ) || 0,
        };
      }
    );

  return {
    summary,

    /*
    |--------------------------------------------------------------------------
    | Names expected by Budget.jsx
    |--------------------------------------------------------------------------
    */

    categoryBreakdown,

    personBreakdown,

    projectBreakdown,

    monthlyBreakdown,

    /*
    |--------------------------------------------------------------------------
    | Compatibility aliases
    |--------------------------------------------------------------------------
    */

    categories:
      categoryBreakdown,

    people:
      personBreakdown,

    projects:
      projectBreakdown,

    monthly:
      monthlyBreakdown,

    filters: {
      projectId:
        projectId || null,

      category:
        category || null,

      vendor:
        vendor || null,

      personId:
        personId || null,

      search:
        search || null,

      startDate:
        startDate || null,

      endDate:
        endDate || null,

      minAmount:
        minAmount ?? null,

      maxAmount:
        maxAmount ?? null,
    },
  };
}


/*
|--------------------------------------------------------------------------
| Get company-wide budget dashboard
|--------------------------------------------------------------------------
*/

export async function getCompanyBudgetDashboard({
  companyId,
  userId,
  role,
}) {
  if (!companyId) {
    throw new Error(
      "Company ID is required."
    );
  }

  if (!userId) {
    throw new Error(
      "User ID is required."
    );
  }

  const normalizedRole =
    normalizeRole(role);

  const visibilityCondition =
    getProjectVisibilityCondition();

  /*
  |--------------------------------------------------------------------------
  | Projects
  |--------------------------------------------------------------------------
  */

  const projectResult =
    await pool.query(
      `
      SELECT
        p.id AS project_id,
        p.name AS project_name,
        p.project_code,
        p.status,
        p.budget,

        COALESCE(
          SUM(e.amount),
          0
        ) AS total_spent,

        COUNT(e.id)::INTEGER AS expense_count

      FROM projects p

      LEFT JOIN expenses e
        ON e.project_id = p.id
        AND e.company_id = p.company_id

      WHERE ${visibilityCondition}

      GROUP BY
        p.id,
        p.name,
        p.project_code,
        p.status,
        p.budget

      ORDER BY
        p.name ASC
      `,
      [
        companyId,
        userId,
        normalizedRole,
      ]
    );

  const projects =
    projectResult.rows.map(
      (row) => {
        const financials =
          calculateFinancials(
            row.budget,
            row.total_spent
          );

        return {
          id:
            row.project_id,

          projectId:
            row.project_id,

          name:
            row.project_name,

          projectName:
            row.project_name,

          projectCode:
            row.project_code,

          status:
            row.status,

          ...financials,

          expenseCount:
            Number(
              row.expense_count
            ) || 0,
        };
      }
    );

  /*
  |--------------------------------------------------------------------------
  | Company totals
  |--------------------------------------------------------------------------
  */

  const totalBudget =
    projects.reduce(
      (
        total,
        project
      ) =>
        total +
        (
          project.budget === null
            ? 0
            : Number(
                project.budget
              ) || 0
        ),
      0
    );

  const totalSpent =
    projects.reduce(
      (
        total,
        project
      ) =>
        total +
        (
          Number(
            project.totalSpent
          ) || 0
        ),
      0
    );

  const remainingBudget =
    totalBudget -
    totalSpent;

  let utilization = 0;

  if (
    totalBudget > 0
  ) {
    utilization =
      (
        totalSpent /
        totalBudget
      ) * 100;
  } else if (
    totalSpent > 0
  ) {
    utilization = 100;
  }

  const projectCount =
    projects.length;

  const activeProjects =
    projects.filter(
      (project) => {
        const status =
          String(
            project.status ||
            ""
          )
            .trim()
            .toLowerCase();

        return (
          status !== "completed" &&
          status !== "cancelled"
        );
      }
    ).length;

  const overBudgetProjects =
    projects.filter(
      (project) =>
        project.budget !== null &&
        project.totalSpent >
          project.budget
    ).length;

  /*
  |--------------------------------------------------------------------------
  | Category totals
  |--------------------------------------------------------------------------
  */

  const categoryResult =
    await pool.query(
      `
      SELECT
        LOWER(e.category) AS category,

        COALESCE(
          SUM(e.amount),
          0
        ) AS total,

        COUNT(*)::INTEGER AS count

      FROM expenses e

      INNER JOIN projects p
        ON p.id = e.project_id
        AND p.company_id = e.company_id

      WHERE ${visibilityCondition}

      GROUP BY
        LOWER(e.category)

      ORDER BY
        total DESC
      `,
      [
        companyId,
        userId,
        normalizedRole,
      ]
    );

  const categoryTotals =
    categoryResult.rows.map(
      (row) => {
        const total =
          Number(
            row.total
          ) || 0;

        const count =
          Number(
            row.count
          ) || 0;

        const percentage =
          totalSpent > 0
            ? Number(
                (
                  total /
                  totalSpent *
                  100
                ).toFixed(2)
              )
            : 0;

        return {
          category:
            row.category,

          total,

          totalAmount:
            total,

          amount:
            total,

          count,

          expenseCount:
            count,

          percentage,
        };
      }
    );

  /*
  |--------------------------------------------------------------------------
  | Recent expenses
  |--------------------------------------------------------------------------
  */

  const recentExpenseResult =
    await pool.query(
      `
      SELECT
        e.id,
        e.company_id,
        e.project_id,
        e.created_by,

        e.category,
        e.description,
        e.amount,
        e.expense_date,

        e.vendor_name,
        e.reference_number,
        e.notes,

        e.created_at,
        e.updated_at,

        p.name AS project_name,
        p.project_code,
        p.status AS project_status,

        creator.first_name AS creator_first_name,
        creator.last_name AS creator_last_name,
        creator.email AS creator_email

      FROM expenses e

      INNER JOIN projects p
        ON p.id = e.project_id
        AND p.company_id = e.company_id

      INNER JOIN users creator
        ON creator.id = e.created_by

      WHERE ${visibilityCondition}

      ORDER BY
        e.expense_date DESC,
        e.created_at DESC

      LIMIT 10
      `,
      [
        companyId,
        userId,
        normalizedRole,
      ]
    );

  const recentExpenses =
    recentExpenseResult.rows.map(
      normalizeExpenseRow
    );

  return {
    summary: {
      totalBudget,

      totalSpent,

      remainingBudget,

      utilization:
        Number(
          utilization.toFixed(2)
        ),

      projectCount,

      activeProjects,

      overBudgetProjects,
    },

    projects,

    categoryTotals,

    recentExpenses,
  };
}


/*
|--------------------------------------------------------------------------
| Get client budget dashboard
|--------------------------------------------------------------------------
*/

export async function getClientBudgetDashboard({
  companyId,
  userId,
}) {
  if (!companyId) {
    throw new Error(
      "Company ID is required."
    );
  }

  if (!userId) {
    throw new Error(
      "User ID is required."
    );
  }

  const projectResult =
    await pool.query(
      `
      SELECT
        p.id AS project_id,
        p.name AS project_name,
        p.project_code,
        p.status,
        p.progress,
        p.start_date,
        p.expected_end_date,
        p.actual_end_date,
        p.budget,

        COALESCE(
          SUM(e.amount),
          0
        ) AS total_spent

      FROM projects p

      INNER JOIN project_members pm
        ON pm.project_id = p.id

      INNER JOIN company_members cm
        ON cm.id = pm.company_member_id

      INNER JOIN users u
        ON u.id = cm.user_id

      LEFT JOIN expenses e
        ON e.project_id = p.id
        AND e.company_id = p.company_id

      WHERE p.company_id = $1
        AND cm.company_id = p.company_id
        AND cm.user_id = $2
        AND u.is_active = TRUE

      GROUP BY
        p.id,
        p.name,
        p.project_code,
        p.status,
        p.progress,
        p.start_date,
        p.expected_end_date,
        p.actual_end_date,
        p.budget

      ORDER BY
        p.name ASC
      `,
      [
        companyId,
        userId,
      ]
    );

  if (
    projectResult.rows.length === 0
  ) {
    return {
      summary: {
        projectCount: 0,
        totalBudget: 0,
        totalSpent: 0,
        remainingBudget: 0,
        utilization: 0,
      },

      projects: [],
    };
  }

  const projects =
    projectResult.rows.map(
      (row) => {
        const financials =
          calculateFinancials(
            row.budget,
            row.total_spent
          );

        let financialStatus =
          "not_set";

        if (
          financials.budget !== null
        ) {
          if (
            financials.totalSpent >
            financials.budget
          ) {
            financialStatus =
              "over_budget";
          } else if (
            financials.budget > 0 &&
            financials.totalSpent /
              financials.budget >=
              0.9
          ) {
            financialStatus =
              "near_limit";
          } else {
            financialStatus =
              "within_budget";
          }
        }

        return {
          id:
            row.project_id,

          projectId:
            row.project_id,

          name:
            row.project_name,

          projectName:
            row.project_name,

          projectCode:
            row.project_code,

          status:
            row.status,

          progress:
            row.progress === null
              ? 0
              : Number(
                  row.progress
                ),

          startDate:
            row.start_date,

          expectedEndDate:
            row.expected_end_date,

          actualEndDate:
            row.actual_end_date,

          ...financials,

          financialStatus,
        };
      }
    );

  const totalBudget =
    projects.reduce(
      (
        total,
        project
      ) =>
        total +
        (
          project.budget === null
            ? 0
            : Number(
                project.budget
              ) || 0
        ),
      0
    );

  const totalSpent =
    projects.reduce(
      (
        total,
        project
      ) =>
        total +
        (
          Number(
            project.totalSpent
          ) || 0
        ),
      0
    );

  const remainingBudget =
    totalBudget -
    totalSpent;

  let utilization = 0;

  if (
    totalBudget > 0
  ) {
    utilization =
      (
        totalSpent /
        totalBudget
      ) * 100;
  } else if (
    totalSpent > 0
  ) {
    utilization = 100;
  }

  const projectIds =
    projects.map(
      (project) =>
        project.projectId
    );

  /*
  |--------------------------------------------------------------------------
  | Client category totals
  |--------------------------------------------------------------------------
  */

  let categoryMap =
    new Map();

  if (
    projectIds.length > 0
  ) {
    const categoryResult =
      await pool.query(
        `
        SELECT
          e.project_id,
          LOWER(e.category) AS category,

          COALESCE(
            SUM(e.amount),
            0
          ) AS total

        FROM expenses e

        INNER JOIN projects p
          ON p.id = e.project_id
          AND p.company_id = e.company_id

        INNER JOIN project_members pm
          ON pm.project_id = p.id

        INNER JOIN company_members cm
          ON cm.id = pm.company_member_id

        INNER JOIN users u
          ON u.id = cm.user_id

        WHERE e.company_id = $1
          AND e.project_id = ANY($3::uuid[])
          AND cm.company_id = p.company_id
          AND cm.user_id = $2
          AND u.is_active = TRUE

        GROUP BY
          e.project_id,
          LOWER(e.category)

        ORDER BY
          e.project_id,
          total DESC
        `,
        [
          companyId,
          userId,
          projectIds,
        ]
      );

    for (
      const row of categoryResult.rows
    ) {
      if (
        !categoryMap.has(
          row.project_id
        )
      ) {
        categoryMap.set(
          row.project_id,
          []
        );
      }

      const total =
        Number(
          row.total
        ) || 0;

      categoryMap
        .get(row.project_id)
        .push({
          category:
            row.category,

          total,

          totalAmount:
            total,
        });
    }
  }

  const clientProjects =
    projects.map(
      (project) => ({
        ...project,

        categoryTotals:
          categoryMap.get(
            project.projectId
          ) || [],
      })
    );

  return {
    summary: {
      projectCount:
        clientProjects.length,

      totalBudget,

      totalSpent,

      remainingBudget,

      utilization:
        Number(
          utilization.toFixed(2)
        ),
    },

    projects:
      clientProjects,
  };
}