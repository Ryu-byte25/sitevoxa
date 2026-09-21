import fs from "fs/promises";
import path from "path";
import { fileURLToPath } from "url";

import pool from "./config/database.js";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const migrationsDirectory = path.join(__dirname, "migrations");

function stripTransactionStatements(sql) {
  return sql
    // .replace(/^\s*BEGIN\s*;?\s*$/gim, "")
    .replace(/^\s*COMMIT\s*;?\s*$/gim, "")
    .replace(/^\s*ROLLBACK\s*;?\s*$/gim, "")
    .trim();
}

// These signatures let SiteVoxa safely adopt an existing database whose
// schema was created before the migrations table was kept in sync.
// A migration is baselined ONLY when every signature object already exists.
const migrationSignatures = {
  "001_initial_schema.sql": {
    tables: ["roles", "companies", "users", "company_members"],
  },
  "002_company_invitations.sql": {
    tables: ["company_invitations"],
    columns: {
      company_invitations: [
        "company_id",
        "user_id",
        "role_id",
        "token_hash",
        "expires_at",
        "accepted_at",
        "revoked_at",
      ],
    },
  },
  "002_projects_schema.sql": {
    tables: ["projects"],
    columns: {
      projects: [
        "company_id",
        "name",
        "project_code",
        "status",
        "budget",
        "start_date",
        "expected_end_date",
        "actual_end_date",
        "created_by",
      ],
    },
  },
  "003_company_invitation_constraints.sql": {
    indexes: ["idx_company_invitations_one_pending"],
  },
  "003_project_members_schema.sql": {
    tables: ["project_members"],
  },
  "004_tasks_schema.sql": {
    tables: ["tasks"],
  },
  "005_documents_schema.sql": {
    columns: {
      documents: [
        "storage_provider",
        "storage_key",
        "storage_url",
        "storage_content_type",
      ],
    },
  },
  "006_budget_schema.sql": {
    tables: ["expenses"],
  },
  "007_calendar_schema.sql": {
    tables: ["calendar_events"],
  },
  "008_reports_schema.sql": {
    tables: ["report_snapshots"],
  },
  "009_activity_schema.sql": {
    tables: ["activity_logs"],
  },
  "015_create_workers.sql": {
    tables: ["workers"],
  },
  "010_notifications_schema.sql": {
    tables: ["notifications"],
    columns: {
      notifications: [
        "company_id",
        "recipient_id",
        "project_id",
        "activity_id",
        "notification_type",
        "title",
        "message",
        "metadata",
        "is_read",
        "read_at",
      ],
    },
  },
  "011_messaging_schema.sql": {
    tables: ["conversations", "conversation_members", "messages"],
  },
  "012_clients_module.sql": {
    tables: [
      "clients",
      "client_contacts",
      "client_notes",
      "client_payments",
      "client_documents",
      "client_activity",
    ],
    columns: { projects: ["client_record_id"] },
  },
  "013_advanced_budgeting.sql": {
    tables: ["budget_categories", "budget_commitments", "budget_revisions"],
    columns: {
      expenses: ["budget_category_id", "commitment_id"],
      projects: ["contingency_amount", "budget_status"],
    },
  },
  "014_user_settings.sql": {
    tables: ["user_settings"],
    columns: { users: ["job_title"] },
  },
};

async function tableExists(client, tableName) {
  const { rows } = await client.query(
    `SELECT EXISTS (
       SELECT 1
       FROM information_schema.tables
       WHERE table_schema = 'public' AND table_name = $1
     ) AS exists`,
    [tableName]
  );
  return rows[0].exists;
}

async function columnExists(client, tableName, columnName) {
  const { rows } = await client.query(
    `SELECT EXISTS (
       SELECT 1
       FROM information_schema.columns
       WHERE table_schema = 'public'
         AND table_name = $1
         AND column_name = $2
     ) AS exists`,
    [tableName, columnName]
  );
  return rows[0].exists;
}

async function indexExists(client, indexName) {
  const { rows } = await client.query(
    `SELECT EXISTS (
       SELECT 1
       FROM pg_indexes
       WHERE schemaname = 'public' AND indexname = $1
     ) AS exists`,
    [indexName]
  );
  return rows[0].exists;
}

async function inspectSignature(client, signature) {
  const checks = [];

  for (const tableName of signature?.tables ?? []) {
    checks.push({
      label: `table ${tableName}`,
      exists: await tableExists(client, tableName),
    });
  }

  for (const [tableName, columnNames] of Object.entries(
    signature?.columns ?? {}
  )) {
    for (const columnName of columnNames) {
      checks.push({
        label: `column ${tableName}.${columnName}`,
        exists: await columnExists(client, tableName, columnName),
      });
    }
  }

  for (const indexName of signature?.indexes ?? []) {
    checks.push({
      label: `index ${indexName}`,
      exists: await indexExists(client, indexName),
    });
  }

  const existing = checks.filter((check) => check.exists);
  const missing = checks.filter((check) => !check.exists);

  return {
    hasChecks: checks.length > 0,
    complete: checks.length > 0 && missing.length === 0,
    partial: existing.length > 0 && missing.length > 0,
    existing,
    missing,
  };
}

async function recordMigration(client, filename) {
  await client.query(
    `INSERT INTO migrations (filename)
     VALUES ($1)
     ON CONFLICT (filename) DO NOTHING`,
    [filename]
  );
}

async function runMigrations() {
  const client = await pool.connect();

  try {
    console.log("🔄 Starting SiteVoxa database migrations...");

    await client.query(`
      CREATE TABLE IF NOT EXISTS migrations (
        id SERIAL PRIMARY KEY,
        filename VARCHAR(255) NOT NULL UNIQUE,
        executed_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
      );
    `);

    const { rows: appliedMigrations } = await client.query(
      "SELECT filename FROM migrations ORDER BY id"
    );
    const appliedFiles = new Set(
      appliedMigrations.map((migration) => migration.filename)
    );

    const migrationFiles = (await fs.readdir(migrationsDirectory))
      .filter((file) => file.endsWith(".sql"))
      .sort((a, b) => a.localeCompare(b, "en", { numeric: true }));

    for (const filename of migrationFiles) {
      if (appliedFiles.has(filename)) {
        console.log(`⏭️  Skipping ${filename} (already recorded)`);
        continue;
      }

      const signature = migrationSignatures[filename];
      const state = await inspectSignature(client, signature);

      if (state.complete) {
        // The schema is already present, so only repair migration history.
        await recordMigration(client, filename);
        appliedFiles.add(filename);
        console.log(`🧭 Baselined ${filename} (schema already exists)`);
        continue;
      }

      if (state.partial) {
        const missing = state.missing.map((item) => item.label).join(", ");
        throw new Error(
          `Refusing to run ${filename}: the database contains only part of ` +
            `this migration. Missing: ${missing}. This needs reconciliation ` +
            `instead of blindly recreating existing objects.`
        );
      }

      console.log(`▶️  Running ${filename}...`);
      const filePath = path.join(migrationsDirectory, filename);
      const rawSql = await fs.readFile(filePath, "utf8");
      const sql = stripTransactionStatements(rawSql);

      await client.query("BEGIN");
      try {
        await client.query(sql);
        await recordMigration(client, filename);
        await client.query("COMMIT");
        appliedFiles.add(filename);
        console.log(`✅ Completed ${filename}`);
      } catch (migrationError) {
        await client.query("ROLLBACK");
        console.error(`❌ Failed ${filename}`);
        throw migrationError;
      }
    }

    console.log("🎉 SiteVoxa migrations are synchronized.");
  } catch (error) {
    console.error("❌ Database migration stopped safely:");
    console.error(error.message ?? error);
    process.exitCode = 1;
  } finally {
    client.release();
    await pool.end();
  }
}

runMigrations();
