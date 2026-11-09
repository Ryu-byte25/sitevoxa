import fs from 'node:fs/promises';
export async function ensureGumroadSchema(pool) {
  const db=await pool.connect();
  try {
    await db.query('BEGIN');
    await db.query('SELECT pg_advisory_xact_lock(91826091)');
    for (const file of ['090_gumroad_lifecycle_observations.sql','091_gumroad_billing_automation.sql','092_gumroad_activation.sql','093_paystack_activation.sql']) {
      await db.query(await fs.readFile(new URL(`../migrations/${file}`,import.meta.url),'utf8'));
    }
    await db.query('COMMIT');
  } catch(error) { await db.query('ROLLBACK'); throw error; }
  finally { db.release(); }
}
