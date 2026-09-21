-- ============================================
-- SiteVoxa Company Invitation Constraints
-- Migration: 003_company_invitation_constraints
-- ============================================

/*
|--------------------------------------------------------------------------
| Only one pending invitation may exist for a
| company/user combination at any time.
|--------------------------------------------------------------------------
|
| Accepted and revoked invitations remain in the
| database as historical records.
|
*/

CREATE UNIQUE INDEX IF NOT EXISTS
    idx_company_invitations_one_pending
ON company_invitations (
    company_id,
    user_id
)
WHERE accepted_at IS NULL
  AND revoked_at IS NULL;