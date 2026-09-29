import "dotenv/config";
import pool from "../config/database.js";

const DEMO_NAME = "ApexBuild Construction (Demo)";
const DEMO_EMAIL = "demo@sitevoxa.local";

async function columnNames(client, table) {
  const { rows } = await client.query(
    `SELECT column_name FROM information_schema.columns WHERE table_schema='public' AND table_name=$1`,
    [table]
  );
  return new Set(rows.map((row) => row.column_name));
}

async function insertDynamic(client, table, values, conflict = "") {
  const cols = await columnNames(client, table);
  if (!cols.size) return null;
  const entries = Object.entries(values).filter(([key, value]) => cols.has(key) && value !== undefined);
  if (!entries.length) return null;
  const names = entries.map(([key]) => `"${key}"`).join(", ");
  const params = entries.map((_, i) => `$${i + 1}`).join(", ");
  const sql = `INSERT INTO ${table} (${names}) VALUES (${params}) ${conflict} RETURNING *`;
  const { rows } = await client.query(sql, entries.map(([, value]) => value));
  return rows[0] || null;
}

async function main() {
  const ownerEmail = String(process.argv[2] || process.env.DEMO_OWNER_EMAIL || "").trim().toLowerCase();
  if (!ownerEmail) throw new Error("Pass your existing SiteVoxa owner email: node src/scripts/seedDemoWorkspace.js you@example.com");

  const client = await pool.connect();
  try {
    await client.query("BEGIN");

    const ownerResult = await client.query(`SELECT id, email FROM users WHERE LOWER(email)=LOWER($1) LIMIT 1`, [ownerEmail]);
    const owner = ownerResult.rows[0];
    if (!owner) throw new Error(`No SiteVoxa user found for ${ownerEmail}. Create/login to your account first.`);

    const roleResult = await client.query(`SELECT id FROM roles WHERE name='owner' LIMIT 1`);
    const ownerRole = roleResult.rows[0];
    if (!ownerRole) throw new Error("Owner role is missing.");

    let company = (await client.query(`SELECT * FROM companies WHERE LOWER(name)=LOWER($1) LIMIT 1`, [DEMO_NAME])).rows[0];
    if (!company) {
      company = await insertDynamic(client, "companies", {
        name: DEMO_NAME,
        email: DEMO_EMAIL,
        phone: "+234 800 000 0000",
        address: "Abuja, Nigeria",
      });
    }

    await client.query(
      `INSERT INTO company_members (company_id,user_id,role_id) VALUES ($1,$2,$3) ON CONFLICT (company_id,user_id) DO UPDATE SET role_id=EXCLUDED.role_id`,
      [company.id, owner.id, ownerRole.id]
    );

    const projectSeeds = [
      { code: "ABP-001", name: "Apex Heights Residences", location: "Maitama, Abuja", status: "active", budget: 485000000, progress: 68, description: "Premium 24-unit residential development with shared amenities and underground services.", start: "2026-02-10", end: "2027-01-30" },
      { code: "ABP-002", name: "Cedar Business Park", location: "Wuse 2, Abuja", status: "active", budget: 320000000, progress: 42, description: "Mixed-use commercial complex with retail, office and structured parking spaces.", start: "2026-05-04", end: "2027-05-28" },
      { code: "ABP-003", name: "Lugbe Logistics Hub", location: "Lugbe, Abuja", status: "planning", budget: 210000000, progress: 15, description: "Warehouse and logistics facility with loading bays, administration block and external works.", start: "2026-10-12", end: "2027-08-20" },
      { code: "ABP-004", name: "Riverstone Villas", location: "Jabi, Abuja", status: "completed", budget: 178000000, progress: 100, description: "Completed gated development of contemporary family villas.", start: "2025-03-03", end: "2026-06-18" },
    ];

    const projects = [];
    for (const seed of projectSeeds) {
      let project = (await client.query(`SELECT * FROM projects WHERE company_id=$1 AND project_code=$2 LIMIT 1`, [company.id, seed.code])).rows[0];
      if (!project) {
        project = await insertDynamic(client, "projects", {
          company_id: company.id,
          name: seed.name,
          project_code: seed.code,
          description: seed.description,
          location: seed.location,
          status: seed.status,
          budget: seed.budget,
          progress: seed.progress,
          start_date: seed.start,
          expected_end_date: seed.end,
          actual_end_date: seed.status === "completed" ? seed.end : null,
          created_by: owner.id,
        });
      }
      projects.push(project);
    }

    const taskSeeds = [
      ["ABP-001", "Complete Level 6 blockwork", "in_progress", "high", 72, "2026-09-22", "2026-10-08"],
      ["ABP-001", "Approve electrical first-fix inspection", "todo", "urgent", 10, "2026-09-29", "2026-10-03"],
      ["ABP-001", "Install façade brackets - east elevation", "in_progress", "medium", 55, "2026-09-18", "2026-10-15"],
      ["ABP-002", "Cast ground-floor columns", "completed", "high", 100, "2026-09-01", "2026-09-20"],
      ["ABP-002", "Procure reinforcement for first floor", "in_progress", "high", 60, "2026-09-20", "2026-10-05"],
      ["ABP-002", "Coordinate MEP sleeve drawings", "todo", "medium", 20, "2026-09-28", "2026-10-12"],
      ["ABP-003", "Finalize geotechnical review", "in_progress", "high", 45, "2026-09-25", "2026-10-09"],
      ["ABP-003", "Issue site mobilization plan", "todo", "medium", 0, "2026-10-01", "2026-10-10"],
    ];

    for (const [code, title, status, priority, progress, startDate, dueDate] of taskSeeds) {
      const project = projects.find((p) => p.project_code === code);
      if (!project) continue;
      const exists = await client.query(`SELECT 1 FROM tasks WHERE project_id=$1 AND title=$2 LIMIT 1`, [project.id, title]);
      if (exists.rowCount) continue;
      await insertDynamic(client, "tasks", {
        project_id: project.id,
        created_by: owner.id,
        title,
        description: "Demo operational task for the ApexBuild showcase workspace.",
        status,
        priority,
        progress,
        start_date: startDate,
        due_date: dueDate,
        completed_at: status === "completed" ? new Date().toISOString() : null,
      });
    }

    // Optional richer data: only seed tables/columns that exist in the deployed schema.
    const clientSeeds = [
      { name: "Northstar Properties Ltd", email: "projects@northstar.example", phone: "+234 803 555 0101", company_name: "Northstar Properties Ltd", status: "active" },
      { name: "Cedar Capital Partners", email: "development@cedar.example", phone: "+234 803 555 0102", company_name: "Cedar Capital Partners", status: "active" },
      { name: "FCT Logistics Group", email: "facilities@fctlogistics.example", phone: "+234 803 555 0103", company_name: "FCT Logistics Group", status: "lead" },
    ];
    const clientCols = await columnNames(client, "clients");
    if (clientCols.size) {
      for (const seed of clientSeeds) {
        const identityCol = clientCols.has("email") ? "email" : clientCols.has("name") ? "name" : null;
        if (!identityCol) break;
        const identity = seed[identityCol];
        const exists = await client.query(`SELECT 1 FROM clients WHERE company_id=$1 AND "${identityCol}"=$2 LIMIT 1`, [company.id, identity]);
        if (!exists.rowCount) await insertDynamic(client, "clients", { company_id: company.id, ...seed, created_by: owner.id });
      }
    }

    const eventCols = await columnNames(client, "calendar_events");
    if (eventCols.size) {
      const events = [
        ["ABP-001", "Weekly site coordination", "2026-10-02T09:00:00+01:00", "2026-10-02T10:00:00+01:00"],
        ["ABP-001", "Client progress inspection", "2026-10-06T11:00:00+01:00", "2026-10-06T13:00:00+01:00"],
        ["ABP-002", "Concrete pour - first floor", "2026-10-08T07:00:00+01:00", "2026-10-08T15:00:00+01:00"],
      ];
      for (const [code, title, startAt, endAt] of events) {
        const project = projects.find((p) => p.project_code === code);
        if (!project) continue;
        const titleCol = eventCols.has("title") ? "title" : null;
        if (!titleCol) break;
        const exists = await client.query(`SELECT 1 FROM calendar_events WHERE project_id=$1 AND title=$2 LIMIT 1`, [project.id, title]);
        if (!exists.rowCount) await insertDynamic(client, "calendar_events", {
          company_id: company.id, project_id: project.id, created_by: owner.id, title,
          description: "ApexBuild demo schedule event.", start_at: startAt, end_at: endAt,
          start_time: startAt, end_time: endAt, event_type: "meeting", status: "scheduled", priority: "medium",
        });
      }
    }

    await client.query("COMMIT");
    console.log("\n✅ ApexBuild demo workspace is ready.");
    console.log(`Company: ${DEMO_NAME}`);
    console.log(`Owner:   ${owner.email}`);
    console.log(`Projects: ${projects.length}`);
    console.log("Switch to ApexBuild Construction (Demo) from the SiteVoxa workspace selector.\n");
  } catch (error) {
    await client.query("ROLLBACK");
    console.error("❌ Demo seed failed:", error.message);
    process.exitCode = 1;
  } finally {
    client.release();
    await pool.end();
  }
}

main();
