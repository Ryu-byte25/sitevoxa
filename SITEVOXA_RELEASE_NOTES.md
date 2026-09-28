# SiteVoxa ERP Expansion

## Added
- ERP Operations workspace (`/erp`) with responsive module tabs.
- Daily site reports.
- Supplier directory and procurement purchase orders.
- Materials/inventory tracking with reorder levels.
- Equipment/assets register with maintenance dates and project assignment.
- Workforce timesheets with overtime and labour-rate fields.
- Finance receivables/payables invoice register.
- CRM/tender opportunity pipeline.
- ERP portfolio summary metrics.
- CSV export from every ERP operational dataset.
- Company-scoped backend CRUD API with role restrictions.
- PostgreSQL migration `018_erp_core.sql`.
- New SiteVoxa favicon and scalable logo asset.

## Deployment
1. Keep production secrets in Render environment variables; never commit `.env`.
2. Run `npm run migrate` on the backend before/with the release.
3. Build the frontend with `npm ci && npm run build`.
4. Start the backend with `npm start` and verify `/api/health`.
5. Smoke-test login, company switching, ERP create/list/update/delete permissions, documents/R2, messaging, and mobile navigation.

## Important
The archive intentionally excludes `node_modules`, build output, Git history and environment secrets. Dependencies must be installed locally/CI from the lockfiles.
