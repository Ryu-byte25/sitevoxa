import pool from '../src/config/database.js';
import { ensureGumroadSchema } from '../src/services/gumroadSchema.js';
try { await ensureGumroadSchema(pool); console.log('Gumroad billing schema ready'); }
catch(error) { process.exitCode=1; console.error(error.message); }
finally { await pool.end(); }
