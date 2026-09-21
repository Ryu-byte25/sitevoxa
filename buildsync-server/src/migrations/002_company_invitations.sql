-- ============================================
-- SiteVoxa Company Invitations
-- Migration: 002_company_invitations
-- ============================================

CREATE TABLE company_invitations (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),

    company_id UUID NOT NULL,
    user_id UUID NOT NULL,
    role_id UUID NOT NULL,

    -- SHA-256 hash of the raw invitation token.
    -- The raw token is only sent by email and is never stored.
    token_hash TEXT NOT NULL UNIQUE,

    expires_at TIMESTAMPTZ NOT NULL,

    accepted_at TIMESTAMPTZ,
    revoked_at TIMESTAMPTZ,

    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),

    CONSTRAINT fk_company_invitations_company
        FOREIGN KEY (company_id)
        REFERENCES companies(id)
        ON DELETE CASCADE,

    CONSTRAINT fk_company_invitations_user
        FOREIGN KEY (user_id)
        REFERENCES users(id)
        ON DELETE CASCADE,

    CONSTRAINT fk_company_invitations_role
        FOREIGN KEY (role_id)
        REFERENCES roles(id)
        ON DELETE RESTRICT,

    CONSTRAINT company_invitations_valid_state
        CHECK (
            NOT (
                accepted_at IS NOT NULL
                AND revoked_at IS NOT NULL
            )
        )
);

CREATE INDEX idx_company_invitations_company
    ON company_invitations(company_id);

CREATE INDEX idx_company_invitations_user
    ON company_invitations(user_id);

CREATE INDEX idx_company_invitations_role
    ON company_invitations(role_id);

CREATE INDEX idx_company_invitations_expires_at
    ON company_invitations(expires_at);

CREATE INDEX idx_company_invitations_pending
    ON company_invitations(company_id, user_id)
    WHERE accepted_at IS NULL
      AND revoked_at IS NULL;

COMMENT ON TABLE company_invitations IS
    'One-time invitations for users to join a SiteVoxa company.';

COMMENT ON COLUMN company_invitations.token_hash IS
    'SHA-256 hash of the raw invitation token. Raw tokens must never be stored.';

COMMENT ON COLUMN company_invitations.expires_at IS
    'Invitation expiration timestamp.';

COMMENT ON COLUMN company_invitations.accepted_at IS
    'Timestamp when the invitation was successfully accepted.';

COMMENT ON COLUMN company_invitations.revoked_at IS
    'Timestamp when the invitation was manually or automatically revoked.';