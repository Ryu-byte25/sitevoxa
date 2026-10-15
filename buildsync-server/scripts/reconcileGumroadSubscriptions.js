import pool from '../src/config/database.js';
import { reconcileGumroadSubscriptions } from '../src/services/gumroadSyncService.js';
try {
  if (!process.env.GUMROAD_ACCESS_TOKEN || !process.env.GUMROAD_ENTERPRISE_PRODUCT_ID) throw new Error('GUMROAD_NOT_CONFIGURED');
  const result = await reconcileGumroadSubscriptions(pool);
  console.log(JSON.stringify(result));
  if (result.failed) process.exitCode=1;
} catch(error) { console.error(error.message); process.exitCode=1; }
finally { await pool.end(); }
