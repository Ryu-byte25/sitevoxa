-- ============================================
-- SiteVoxa Initial Database Schema
-- Migration: 001_initial_schema
-- ============================================

-- UUID support
CREATE EXTENSION IF NOT EXISTS pgcrypto;

-- ============================================
-- Roles
-- ============================================

CREATE TABLE roles (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),

    name VARCHAR(50) NOT NULL UNIQUE,

    description TEXT,

    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- ============================================
-- Companies
-- ============================================

CREATE TABLE companies (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),

    name VARCHAR(150) NOT NULL,

    email VARCHAR(255),

    phone VARCHAR(50),

    address TEXT,

    logo_url TEXT,

    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),

    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_companies_name
ON companies(name);

-- ============================================
-- Users
-- ============================================

CREATE TABLE users (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),

    first_name VARCHAR(100) NOT NULL,

    last_name VARCHAR(100) NOT NULL,

    email VARCHAR(255) NOT NULL UNIQUE,

    password_hash TEXT NOT NULL,

    phone VARCHAR(50),

    avatar_url TEXT,

    is_active BOOLEAN NOT NULL DEFAULT TRUE,

    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),

    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_users_email
ON users(email);

-- ============================================
-- Company Members
-- ============================================

CREATE TABLE company_members (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),

    company_id UUID NOT NULL,

    user_id UUID NOT NULL,

    role_id UUID NOT NULL,

    joined_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),

    FOREIGN KEY (company_id)
        REFERENCES companies(id)
        ON DELETE CASCADE,

    FOREIGN KEY (user_id)
        REFERENCES users(id)
        ON DELETE CASCADE,

    FOREIGN KEY (role_id)
        REFERENCES roles(id)
        ON DELETE RESTRICT,

    CONSTRAINT unique_company_member
        UNIQUE (company_id, user_id)
);

CREATE INDEX idx_company_members_company
ON company_members(company_id);

CREATE INDEX idx_company_members_user
ON company_members(user_id);

CREATE INDEX idx_company_members_role
ON company_members(role_id);

-- ============================================
-- Default Roles
-- ============================================

INSERT INTO roles (name, description)
VALUES
    (
        'owner',
        'Company owner with full access to the organization.'
    ),
    (
        'admin',
        'Company administrator who manages users and company settings.'
    ),
    (
        'project_manager',
        'Manages projects, tasks, budgets, documents, and project teams.'
    ),
    (
        'site_engineer',
        'Manages and monitors construction activities on project sites.'
    ),
    (
        'worker',
        'Team member assigned to construction project activities.'
    ),
    (
        'client',
        'Client with access to assigned project information.'
    )
ON CONFLICT (name) DO NOTHING;