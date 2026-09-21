CREATE TABLE expenses (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),

    company_id UUID NOT NULL
        REFERENCES companies(id)
        ON DELETE CASCADE,

    project_id UUID NOT NULL
        REFERENCES projects(id)
        ON DELETE CASCADE,

    created_by UUID NOT NULL
        REFERENCES users(id)
        ON DELETE RESTRICT,

    category VARCHAR(50) NOT NULL DEFAULT 'other',

    description TEXT NOT NULL,

    amount NUMERIC(15, 2) NOT NULL,

    expense_date DATE NOT NULL DEFAULT CURRENT_DATE,

    vendor_name VARCHAR(255),

    reference_number VARCHAR(100),

    notes TEXT,

    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),

    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),

    CONSTRAINT expenses_amount_positive
        CHECK (amount > 0)
);

CREATE INDEX idx_expenses_company_id
    ON expenses(company_id);

CREATE INDEX idx_expenses_project_id
    ON expenses(project_id);

CREATE INDEX idx_expenses_category
    ON expenses(category);

CREATE INDEX idx_expenses_expense_date
    ON expenses(expense_date DESC);

CREATE INDEX idx_expenses_created_by
    ON expenses(created_by);