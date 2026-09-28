-- 
-- ============================================================
-- SiteVoxa Procurement Workflow
-- Migration: 020_procurement_workflow
--
-- Adds:
--   - Purchase requests
--   - Purchase request line items
--   - Purchase order line items
--   - Goods receipts
--   - Goods receipt line items
--   - Budget commitment integration
--   - Purchase request -> purchase order 
-- relationship
-- 
-- ============================================================

CREATE EXTENSION IF NOT EXISTS pgcrypto;


-- 
-- ============================================================
-- PURCHASE REQUESTS
-- 
-- ============================================================

CREATE TABLE IF NOT EXISTS purchase_requests (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),

    company_id UUID NOT NULL
        REFERENCES companies(id)
        ON DELETE CASCADE,

    project_id UUID NOT NULL
        REFERENCES projects(id)
        ON DELETE CASCADE,

    budget_category_id UUID
        REFERENCES budget_categories(id)
        ON DELETE SET NULL,

    requested_by UUID NOT NULL
        REFERENCES users(id)
        ON DELETE RESTRICT,

    request_number VARCHAR(80) NOT NULL,

    title VARCHAR(255) NOT NULL,

    description TEXT,

    priority VARCHAR(30) NOT NULL
        DEFAULT 'normal',

    status VARCHAR(40) NOT NULL
        DEFAULT 'draft',

    required_date DATE,

    estimated_total NUMERIC(15, 2)
        NOT NULL DEFAULT 0,

    submitted_at TIMESTAMPTZ,

    approved_by UUID
        REFERENCES users(id)
        ON DELETE SET NULL,

    approved_at TIMESTAMPTZ,

    rejected_by UUID
        REFERENCES users(id)
        ON DELETE SET NULL,

    rejected_at TIMESTAMPTZ,

    rejection_reason TEXT,

    notes TEXT,

    created_at TIMESTAMPTZ
        NOT NULL DEFAULT NOW(),

    updated_at TIMESTAMPTZ
        NOT NULL DEFAULT NOW(),

    CONSTRAINT 
unique_company_purchase_request_number
        UNIQUE (
            company_id,
            request_number
        ),

    CONSTRAINT purchase_request_priority_check
        CHECK (
            priority IN (
                'low',
                'normal',
                'high',
                'urgent'
            )
        ),

    CONSTRAINT purchase_request_status_check
        CHECK (
            status IN (
                'draft',
                'pending_approval',
                'approved',
                'rejected',
                'converted',
                'cancelled'
            )
        ),

    CONSTRAINT 
purchase_request_estimated_total_check
        CHECK (
            estimated_total >= 0
        )
);


CREATE INDEX IF NOT EXISTS 
idx_purchase_requests_company
ON purchase_requests(company_id);


CREATE INDEX IF NOT EXISTS 
idx_purchase_requests_project
ON purchase_requests(project_id);


CREATE INDEX IF NOT EXISTS 
idx_purchase_requests_budget_category
ON purchase_requests(budget_category_id);


CREATE INDEX IF NOT EXISTS 
idx_purchase_requests_requested_by
ON purchase_requests(requested_by);


CREATE INDEX IF NOT EXISTS 
idx_purchase_requests_status
ON purchase_requests(company_id, status);


CREATE INDEX IF NOT EXISTS 
idx_purchase_requests_required_date
ON purchase_requests(required_date);


-- 
-- ============================================================
-- PURCHASE REQUEST ITEMS
-- 
-- ============================================================

CREATE TABLE IF NOT EXISTS purchase_request_items (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),

    purchase_request_id UUID NOT NULL
        REFERENCES purchase_requests(id)
        ON DELETE CASCADE,

    inventory_item_id UUID
        REFERENCES inventory_items(id)
        ON DELETE SET NULL,

    item_name VARCHAR(255) NOT NULL,

    description TEXT,

    quantity NUMERIC(15, 3)
        NOT NULL DEFAULT 1,

    unit VARCHAR(50)
        NOT NULL DEFAULT 'unit',

    estimated_unit_cost NUMERIC(15, 2)
        NOT NULL DEFAULT 0,

    estimated_total NUMERIC(15, 2)
        NOT NULL DEFAULT 0,

    notes TEXT,

    created_at TIMESTAMPTZ
        NOT NULL DEFAULT NOW(),

    updated_at TIMESTAMPTZ
        NOT NULL DEFAULT NOW(),

    CONSTRAINT purchase_request_item_quantity_check
        CHECK (
            quantity > 0
        ),

    CONSTRAINT 
purchase_request_item_unit_cost_check
        CHECK (
            estimated_unit_cost >= 0
        ),

    CONSTRAINT purchase_request_item_total_check
        CHECK (
            estimated_total >= 0
        )
);


CREATE INDEX IF NOT EXISTS 
idx_purchase_request_items_request
ON purchase_request_items(
    purchase_request_id
);


CREATE INDEX IF NOT EXISTS 
idx_purchase_request_items_inventory
ON purchase_request_items(
    inventory_item_id
);


-- 
-- ============================================================
-- EXTEND EXISTING PURCHASE ORDERS
-- 
-- ============================================================

ALTER TABLE purchase_orders
ADD COLUMN IF NOT EXISTS purchase_request_id UUID;


ALTER TABLE purchase_orders
ADD COLUMN IF NOT EXISTS budget_category_id UUID;


ALTER TABLE purchase_orders
ADD COLUMN IF NOT EXISTS budget_commitment_id UUID;


ALTER TABLE purchase_orders
ADD COLUMN IF NOT EXISTS approved_by UUID;


ALTER TABLE purchase_orders
ADD COLUMN IF NOT EXISTS approved_at TIMESTAMPTZ;


ALTER TABLE purchase_orders
ADD COLUMN IF NOT EXISTS issued_at TIMESTAMPTZ;


ALTER TABLE purchase_orders
ADD COLUMN IF NOT EXISTS delivered_at TIMESTAMPTZ;


ALTER TABLE purchase_orders
ADD COLUMN IF NOT EXISTS delivery_status 
VARCHAR(40)
DEFAULT 'not_received';


-- 
-- ============================================================
-- PURCHASE ORDER FOREIGN KEYS
-- 
-- ============================================================

DO $$
BEGIN
    IF NOT EXISTS (
        SELECT 1
        FROM pg_constraint
        WHERE conname =
            'fk_purchase_orders_purchase_request'
    ) THEN
        ALTER TABLE purchase_orders
        ADD CONSTRAINT
            fk_purchase_orders_purchase_request
        FOREIGN KEY (
            purchase_request_id
        )
        REFERENCES purchase_requests(id)
        ON DELETE SET NULL;
    END IF;
END;
$$;


DO $$
BEGIN
    IF NOT EXISTS (
        SELECT 1
        FROM pg_constraint
        WHERE conname =
            'fk_purchase_orders_budget_category'
    ) THEN
        ALTER TABLE purchase_orders
        ADD CONSTRAINT
            fk_purchase_orders_budget_category
        FOREIGN KEY (
            budget_category_id
        )
        REFERENCES budget_categories(id)
        ON DELETE SET NULL;
    END IF;
END;
$$;


DO $$
BEGIN
    IF NOT EXISTS (
        SELECT 1
        FROM pg_constraint
        WHERE conname =
            'fk_purchase_orders_budget_commitment'
    ) THEN
        ALTER TABLE purchase_orders
        ADD CONSTRAINT
            fk_purchase_orders_budget_commitment
        FOREIGN KEY (
            budget_commitment_id
        )
        REFERENCES budget_commitments(id)
        ON DELETE SET NULL;
    END IF;
END;
$$;


DO $$
BEGIN
    IF NOT EXISTS (
        SELECT 1
        FROM pg_constraint
        WHERE conname =
            'fk_purchase_orders_approved_by'
    ) THEN
        ALTER TABLE purchase_orders
        ADD CONSTRAINT
            fk_purchase_orders_approved_by
        FOREIGN KEY (
            approved_by
        )
        REFERENCES users(id)
        ON DELETE SET NULL;
    END IF;
END;
$$;


-- 
-- ============================================================
-- PURCHASE ORDER DELIVERY STATUS CONSTRAINT
-- 
-- ============================================================

DO $$
BEGIN
    IF NOT EXISTS (
        SELECT 1
        FROM pg_constraint
        WHERE conname =
            'purchase_orders_delivery_status_check'
    ) THEN
        ALTER TABLE purchase_orders
        ADD CONSTRAINT
            purchase_orders_delivery_status_check
        CHECK (
            delivery_status IN (
                'not_received',
                'partially_received',
                'received'
            )
        );
    END IF;
END;
$$;


CREATE INDEX IF NOT EXISTS 
idx_purchase_orders_purchase_request
ON purchase_orders(
    purchase_request_id
);


CREATE INDEX IF NOT EXISTS 
idx_purchase_orders_budget_category
ON purchase_orders(
    budget_category_id
);


CREATE INDEX IF NOT EXISTS 
idx_purchase_orders_budget_commitment
ON purchase_orders(
    budget_commitment_id
);


-- 
-- ============================================================
-- PURCHASE ORDER ITEMS
-- 
-- ============================================================

CREATE TABLE IF NOT EXISTS purchase_order_items (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),

    purchase_order_id UUID NOT NULL
        REFERENCES purchase_orders(id)
        ON DELETE CASCADE,

    inventory_item_id UUID
        REFERENCES inventory_items(id)
        ON DELETE SET NULL,

    purchase_request_item_id UUID
        REFERENCES purchase_request_items(id)
        ON DELETE SET NULL,

    item_name VARCHAR(255) NOT NULL,

    description TEXT,

    quantity NUMERIC(15, 3)
        NOT NULL DEFAULT 1,

    unit VARCHAR(50)
        NOT NULL DEFAULT 'unit',

    unit_price NUMERIC(15, 2)
        NOT NULL DEFAULT 0,

    line_total NUMERIC(15, 2)
        NOT NULL DEFAULT 0,

    quantity_received NUMERIC(15, 3)
        NOT NULL DEFAULT 0,

    notes TEXT,

    created_at TIMESTAMPTZ
        NOT NULL DEFAULT NOW(),

    updated_at TIMESTAMPTZ
        NOT NULL DEFAULT NOW(),

    CONSTRAINT purchase_order_item_quantity_check
        CHECK (
            quantity > 0
        ),

    CONSTRAINT purchase_order_item_unit_price_check
        CHECK (
            unit_price >= 0
        ),

    CONSTRAINT purchase_order_item_total_check
        CHECK (
            line_total >= 0
        ),

    CONSTRAINT purchase_order_item_received_check
        CHECK (
            quantity_received >= 0
            AND quantity_received <= quantity
        )
);


CREATE INDEX IF NOT EXISTS 
idx_purchase_order_items_order
ON purchase_order_items(
    purchase_order_id
);


CREATE INDEX IF NOT EXISTS 
idx_purchase_order_items_inventory
ON purchase_order_items(
    inventory_item_id
);


CREATE INDEX IF NOT EXISTS 
idx_purchase_order_items_request_item
ON purchase_order_items(
    purchase_request_item_id
);


-- 
-- ============================================================
-- GOODS RECEIPTS
-- 
-- ============================================================

CREATE TABLE IF NOT EXISTS goods_receipts (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),

    company_id UUID NOT NULL
        REFERENCES companies(id)
        ON DELETE CASCADE,

    project_id UUID
        REFERENCES projects(id)
        ON DELETE SET NULL,

    purchase_order_id UUID NOT NULL
        REFERENCES purchase_orders(id)
        ON DELETE CASCADE,

    receipt_number VARCHAR(80)
        NOT NULL,

    received_by UUID NOT NULL
        REFERENCES users(id)
        ON DELETE RESTRICT,

    received_date DATE
        NOT NULL DEFAULT CURRENT_DATE,

    delivery_reference VARCHAR(150),

    status VARCHAR(30)
        NOT NULL DEFAULT 'received',

    notes TEXT,

    created_at TIMESTAMPTZ
        NOT NULL DEFAULT NOW(),

    updated_at TIMESTAMPTZ
        NOT NULL DEFAULT NOW(),

    CONSTRAINT unique_company_goods_receipt_number
        UNIQUE (
            company_id,
            receipt_number
        ),

    CONSTRAINT goods_receipt_status_check
        CHECK (
            status IN (
                'draft',
                'received',
                'cancelled'
            )
        )
);


CREATE INDEX IF NOT EXISTS 
idx_goods_receipts_company
ON goods_receipts(company_id);


CREATE INDEX IF NOT EXISTS 
idx_goods_receipts_project
ON goods_receipts(project_id);


CREATE INDEX IF NOT EXISTS 
idx_goods_receipts_purchase_order
ON goods_receipts(
    purchase_order_id
);


CREATE INDEX IF NOT EXISTS idx_goods_receipts_date
ON goods_receipts(
    received_date DESC
);


-- 
-- ============================================================
-- GOODS RECEIPT ITEMS
-- 
-- ============================================================

CREATE TABLE IF NOT EXISTS goods_receipt_items (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),

    goods_receipt_id UUID NOT NULL
        REFERENCES goods_receipts(id)
        ON DELETE CASCADE,

    purchase_order_item_id UUID NOT NULL
        REFERENCES purchase_order_items(id)
        ON DELETE CASCADE,

    inventory_item_id UUID
        REFERENCES inventory_items(id)
        ON DELETE SET NULL,

    quantity_received NUMERIC(15, 3)
        NOT NULL,

    accepted_quantity NUMERIC(15, 3)
        NOT NULL DEFAULT 0,

    rejected_quantity NUMERIC(15, 3)
        NOT NULL DEFAULT 0,

    rejection_reason TEXT,

    notes TEXT,

    created_at TIMESTAMPTZ
        NOT NULL DEFAULT NOW(),

    CONSTRAINT goods_receipt_item_quantity_check
        CHECK (
            quantity_received > 0
        ),

    CONSTRAINT goods_receipt_item_accepted_check
        CHECK (
            accepted_quantity >= 0
        ),

    CONSTRAINT goods_receipt_item_rejected_check
        CHECK (
            rejected_quantity >= 0
        ),

    CONSTRAINT goods_receipt_item_balance_check
        CHECK (
            accepted_quantity
            + rejected_quantity
            <= quantity_received
        )
);


CREATE INDEX IF NOT EXISTS 
idx_goods_receipt_items_receipt
ON goods_receipt_items(
    goods_receipt_id
);


CREATE INDEX IF NOT EXISTS 
idx_goods_receipt_items_po_item
ON goods_receipt_items(
    purchase_order_item_id
);


CREATE INDEX IF NOT EXISTS 
idx_goods_receipt_items_inventory
ON goods_receipt_items(
    inventory_item_id
);


-- 
-- ============================================================
-- UPDATED_AT TRIGGER FUNCTION
-- 
-- ============================================================

CREATE OR REPLACE FUNCTION 
update_procurement_updated_at()
RETURNS TRIGGER
LANGUAGE plpgsql
AS $$
BEGIN
    NEW.updated_at := NOW();
    RETURN NEW;
END;
$$;


-- 
-- ============================================================
-- PURCHASE REQUEST UPDATED_AT TRIGGER
-- 
-- ============================================================

DROP TRIGGER IF EXISTS
    trg_purchase_requests_updated_at
ON purchase_requests;


CREATE TRIGGER
    trg_purchase_requests_updated_at
BEFORE UPDATE
ON purchase_requests
FOR EACH ROW
EXECUTE FUNCTION
    update_procurement_updated_at();


-- 
-- ============================================================
-- PURCHASE REQUEST ITEMS UPDATED_AT TRIGGER
-- 
-- ============================================================

DROP TRIGGER IF EXISTS
    trg_purchase_request_items_updated_at
ON purchase_request_items;


CREATE TRIGGER
    trg_purchase_request_items_updated_at
BEFORE UPDATE
ON purchase_request_items
FOR EACH ROW
EXECUTE FUNCTION
    update_procurement_updated_at();


-- 
-- ============================================================
-- PURCHASE ORDER ITEMS UPDATED_AT TRIGGER
-- 
-- ============================================================

DROP TRIGGER IF EXISTS
    trg_purchase_order_items_updated_at
ON purchase_order_items;


CREATE TRIGGER
    trg_purchase_order_items_updated_at
BEFORE UPDATE
ON purchase_order_items
FOR EACH ROW
EXECUTE FUNCTION
    update_procurement_updated_at();


-- 
-- ============================================================
-- GOODS RECEIPTS UPDATED_AT TRIGGER
-- 
-- ============================================================

DROP TRIGGER IF EXISTS
    trg_goods_receipts_updated_at
ON goods_receipts;


CREATE TRIGGER
    trg_goods_receipts_updated_at
BEFORE UPDATE
ON goods_receipts
FOR EACH ROW
EXECUTE FUNCTION
    update_procurement_updated_at();


-- 
-- ============================================================
-- COMPLETE
-- 
-- ============================================================
