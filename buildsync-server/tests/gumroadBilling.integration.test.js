import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import express from 'express';
import { Server } from 'socket.io';
import { io as socketClient } from 'socket.io-client';
import applicationPool from '../src/config/database.js';
import { PGlite } from '@electric-sql/pglite';
import { syncGumroadSubscription } from '../src/services/gumroadSyncService.js';
import { createGumroadRouter } from '../src/routes/gumroadRoutes.js';
import { normalizeGumroadSale, fetchVerifiedGumroadSale } from '../src/services/gumroadService.js';
import { fetchVerifiedGumroadSubscriber } from '../src/services/gumroadSubscriberService.js';
import { loadCompanyAccess, companyAccess } from '../src/services/companyAccess.js';
import { ensureGumroadSchema } from '../src/services/gumroadSchema.js';
import { addBillingMonths } from '../src/services/gumroadBilling.js';

const company='00000000-0000-4000-8000-000000000001';
const other='00000000-0000-4000-8000-000000000002';
const user='00000000-0000-4000-8000-000000000003';
const plan='00000000-0000-4000-8000-000000000004';
const subscription='00000000-0000-4000-8000-000000000005';
const now=new Date('2026-10-15T12:00:00Z');
function sale(id,created_at,extra={}) {
  return {id,created_at,product_id:'enterprise==',subscription_id:'member==',email:'buyer@example.com',
    price:49900,currency:'usd',subscription_duration:'monthly',paid:true,...extra};
}

test('billing HTTP → authenticated Gumroad API → PostgreSQL → company access', async t => {
  t.mock.method(Date,'now',()=>+now);
  const pg=new PGlite();
  // PGlite is a real single-session PostgreSQL engine. Queue clients to emulate
  // the application transaction boundary; CI also runs this suite against pg.
  let queue=Promise.resolve();
  let useServer=process.env.BILLING_TEST_DATABASE_URL;
  let native;
  if (useServer) {
    if (new URL(useServer).pathname !== '/sitevoxa_billing_test') throw new Error('Refusing to reset a non-test database');
    const { Pool }=await import('pg');
    native=new Pool({connectionString:useServer});
    await native.query('DROP SCHEMA public CASCADE; CREATE SCHEMA public');
  }
  const pgQuery=(sql,params)=>!params && sql.includes(';') ? pg.exec(sql).then(r=>r.at(-1)) : pg.query(sql,params);
  const query=(sql,params)=>native?native.query(sql,params):pgQuery(sql,params);
  const db=native || {query,connect:async()=>{
    const previous=queue; let release;queue=new Promise(r=>release=r);await previous;
    return {query:pgQuery,release};
  }};
  const initial=await fs.readFile(new URL('../src/migrations/001_initial_schema.sql',import.meta.url),'utf8');
  await query(initial.replace('CREATE EXTENSION IF NOT EXISTS pgcrypto;',''));
  const foundation=await fs.readFile(new URL('../src/migrations/022_subscription_payments.sql',import.meta.url),'utf8');
  await query(foundation.replace('CREATE EXTENSION IF NOT EXISTS pgcrypto;',''));
  await query(await fs.readFile(new URL('../src/migrations/026_gumroad_purchase_claims.sql',import.meta.url),'utf8'));
  await ensureGumroadSchema(db);
  await ensureGumroadSchema(db);
  await query("INSERT INTO companies(id,name) VALUES ($1,'Paid company'),($2,'Demo company')",[company,other]);
  await query("INSERT INTO users(id,first_name,last_name,email,password_hash) VALUES ($1,'Test','Owner','buyer@example.com','unused')",[user]);
  await query("INSERT INTO company_members(company_id,user_id,role_id) SELECT $1,$2,id FROM roles WHERE name='owner'",[company,user]);
  await query("INSERT INTO company_members(company_id,user_id,role_id) SELECT $1,$2,id FROM roles WHERE name='owner'",[other,user]);
  await query("INSERT INTO subscription_plans(id,code,name) VALUES ($1,'enterprise','Enterprise')",[plan]);
  await query(`INSERT INTO subscriptions(id,company_id,plan_id,market,billing_cycle,currency,status,provider,
    provider_subscription_code,current_period_start,current_period_end)
    VALUES ($1,$2,$3,'international','monthly','USD','active','gumroad','member==','2026-09-01','2026-10-01')`,[subscription,company,plan]);
  await query(`INSERT INTO gumroad_purchase_claims(sale_id,company_id,claimed_by,buyer_email,product_id,amount_minor,currency,subscription_id,status)
    VALUES ('first==',$1,$2,'buyer@example.com','enterprise==',49900,'USD','member==','approved')`,[company,user]);
  let sales=[sale('first==','2026-09-01T00:00:00Z'),sale('renewal==','2026-10-01T00:00:00Z')];
  let subscriber={id:'member==',product_id:'enterprise==',email:'buyer@example.com',recurrence:'monthly',
    status:'alive',purchase_ids:sales.map(s=>s.id),cancelled_at:null,failed_at:null,ended_at:null,user_requested_cancellation_at:null};
  let apiFailure=false;
  const api=express();
  api.get('/sales/:id',(req,res)=>{
    if (req.headers.authorization!=='Bearer test-secret') return res.sendStatus(401);
    if (apiFailure) return res.sendStatus(503);
    const s=sales.find(s=>s.id===req.params.id);return res.json({success:Boolean(s),sale:s});
  });
  api.get('/subscribers/:id',(req,res)=>{
    if (req.headers.authorization!=='Bearer test-secret') return res.sendStatus(401);
    if (apiFailure) return res.sendStatus(503);
    res.json({success:true,subscriber});
  });
  const apiServer=api.listen(0,'127.0.0.1');await new Promise(r=>apiServer.once('listening',r));
  const apiBase=`http://127.0.0.1:${apiServer.address().port}`;
  const fetchImpl=(url,options)=>fetch(apiBase+url.pathname.replace('/v2',''),options);
  const fetchSale=id=>fetchVerifiedGumroadSale(id,{token:'test-secret',fetchImpl});
  const fetchSubscriber=id=>fetchVerifiedGumroadSubscriber(id,{token:'test-secret',fetchImpl});
  const options={fetchSale,fetchSubscriber,productId:'enterprise==',now};
  const sync=(db,id)=>syncGumroadSubscription(db,id,options);
  process.env.JWT_SECRET='integration-tests-only-not-a-production-secret';
  const { authenticate }=await import('../src/middleware/authMiddleware.js');
  const { authenticateSocket }=await import('../src/socket/socketAuth.js');
  const { generateAccessToken }=await import('../src/utils/jwt.js');
  const originalQuery=applicationPool.query;
  applicationPool.query=query;
  const token=generateAccessToken({userId:user,companyId:company});
  const demoToken=generateAccessToken({userId:user,companyId:other});
  const app=express();app.use(express.json());
  app.get('/api/projects',authenticate,(_req,res)=>res.sendStatus(200));
  app.post('/api/projects',authenticate,(_req,res)=>res.sendStatus(200));
  app.get('/api/payments/subscription',authenticate,(_req,res)=>res.sendStatus(200));
  app.post('/api/companies/switch',authenticate,(_req,res)=>res.sendStatus(200));
  app.use('/gumroad',createGumroadRouter({db,fetchSale,sync,productId:'enterprise=='}));
  app.get('/company/:id',async(req,res)=>res.status((await loadCompanyAccess(db,req.params.id,+now)).allowed?200:402).end());
  const server=app.listen(0,'127.0.0.1');await new Promise(r=>server.once('listening',r));
  const base=`http://127.0.0.1:${server.address().port}`;
  const sockets=new Server(server);sockets.use(authenticateSocket);
  const socketAllowed=()=>new Promise((resolve,reject)=>{
    const client=socketClient(base,{auth:{token},transports:['websocket'],reconnection:false});
    const timeout=setTimeout(()=>{client.disconnect();reject(new Error('Socket test timeout'));},3000);
    client.on('connect',()=>{clearTimeout(timeout);client.disconnect();resolve(true);});
    client.on('connect_error',error=>{clearTimeout(timeout);client.disconnect();resolve(error.data?.code || error.message);});
  });
  const protectedRequest=(path,method='GET',accessToken=token)=>fetch(base+path,{method,headers:{Authorization:`Bearer ${accessToken}`}});
  const ping=async(body)=>fetch(base+'/gumroad/webhook',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(body)});
  t.after(async()=>{applicationPool.query=originalQuery;await new Promise(r=>sockets.close(r));await new Promise(r=>apiServer.close(r));if(native)await native.end();await pg.close();});
  const state=async()=> (await query('SELECT * FROM subscriptions WHERE id=$1',[subscription])).rows[0];

  await t.test('renewal is verified and concurrent/duplicate delivery grants exactly one term',async()=>{
    const responses=await Promise.all([ping({sale_id:'renewal=='}),ping({sale_id:'renewal=='}),ping({subscription_id:'member=='})]);
    assert.deepEqual(responses.map(r=>r.status),[200,200,200]);
    assert.equal(new Date((await state()).current_period_end).toISOString(),'2026-11-01T00:00:00.000Z');
    assert.equal((await query('SELECT count(*)::int AS n FROM payment_transactions')).rows[0].n,2);
    assert.equal((await fetch(base+'/company/'+company)).status,200);
    assert.equal((await fetch(base+'/company/'+other)).status,200); // existing demo policy
  });
  await t.test('cancellation persists, retains paid access, blocks at the boundary',async()=>{
    subscriber={...subscriber,status:'pending_cancellation',user_requested_cancellation_at:'2026-10-10T00:00:00Z',cancelled_at:'2026-11-01T00:00:00Z'};
    assert.equal((await ping({subscription_id:'member==',resource_name:'cancellation'})).status,200);
    assert.equal((await state()).cancel_at_period_end,true);
    assert.equal((await loadCompanyAccess(db,company,+now)).allowed,true);
    assert.equal((await loadCompanyAccess(db,company,+new Date('2026-11-01T00:00:00Z'))).allowed,false);
  });
  await t.test('failed renewal persists and cannot restore expired access',async()=>{
    subscriber={...subscriber,status:'failed_payment',failed_at:'2026-10-14T00:00:00Z',cancelled_at:null,user_requested_cancellation_at:null};
    assert.equal((await ping({subscription_id:'member=='})).status,200);
    assert.equal((await state()).status,'past_due');
    assert.ok((await state()).payment_failed_at);
    assert.equal((await fetch(base+'/company/'+company)).status,402);
    assert.equal((await protectedRequest('/api/projects')).status,402);
    assert.equal((await protectedRequest('/api/projects','POST')).status,402);
    assert.equal((await protectedRequest('/api/payments/subscription')).status,200);
    assert.equal((await protectedRequest('/api/companies/switch','POST')).status,200);
    assert.equal((await protectedRequest('/api/projects','GET',demoToken)).status,200);
    assert.equal(await socketAllowed(),'SUBSCRIPTION_REQUIRED');
  });
  await t.test('successful recovery clears failure without fabricating a payment',async()=>{
    sales.push(sale('recovered==','2026-10-15T00:00:00Z'));
    subscriber={...subscriber,status:'alive',failed_at:null,purchase_ids:sales.map(s=>s.id)};
    assert.equal((await ping({sale_id:'recovered=='})).status,200);
    assert.equal((await state()).payment_failed_at,null);
    assert.equal((await protectedRequest('/api/projects')).status,200);
    assert.equal(await socketAllowed(),true);
    assert.equal((await fetch(base+'/company/'+company)).status,200);
  });
  await t.test('refund and chargeback persist and remove the corresponding paid coverage',async()=>{
    sales=sales.map(s=>({...s,refunded:true}));
    assert.equal((await ping({sale_id:'recovered==',resource_name:'refund'})).status,200);
    assert.equal((await fetch(base+'/company/'+company)).status,402);
    assert.equal((await query("SELECT count(*)::int AS n FROM payment_transactions WHERE status='refunded'")).rows[0].n,3);
  });
  await t.test('untrusted labels cannot cancel a verified healthy membership',async()=>{
    sales=sales.map(s=>({...s,refunded:false}));
    assert.equal((await ping({subscription_id:'member==',resource_name:'refund',failed_at:'2020-01-01'})).status,200);
    assert.equal((await state()).status,'active');
  });
  await t.test('wrong product and buyer mismatch roll back all changes',async()=>{
    const before=await state();
    sales[0]={...sales[0],product_id:'wrong'};
    assert.equal((await ping({subscription_id:'member=='})).status,422);
    assert.equal(+new Date((await state()).current_period_end),+new Date(before.current_period_end));
    sales[0]={...sales[0],product_id:'enterprise=='};
    subscriber={...subscriber,email:'attacker@example.com'};
    assert.equal((await ping({subscription_id:'member=='})).status,422);
    subscriber={...subscriber,email:'buyer@example.com'};
  });
  await t.test('cross-company payment reassignment is rejected without mutation',async()=>{
    await query("UPDATE payment_transactions SET company_id=$1 WHERE provider_reference='renewal=='",[other]);
    assert.equal((await ping({subscription_id:'member=='})).status,422);
    assert.equal((await query("SELECT company_id FROM payment_transactions WHERE provider_reference='renewal=='")).rows[0].company_id,other);
    await query("UPDATE payment_transactions SET company_id=$1 WHERE provider_reference='renewal=='",[company]);
  });
  await t.test('missing paid timestamps fail closed without extending coverage',async()=>{
    const before=await state();
    const created=sales[1].created_at;delete sales[1].created_at;
    assert.equal((await ping({subscription_id:'member=='})).status,422);
    assert.equal(+new Date((await state()).current_period_end),+new Date(before.current_period_end));
    sales[1].created_at=created;
  });
  await t.test('provider outage does not mutate entitlement and retry succeeds',async()=>{
    const before=await state();apiFailure=true;
    assert.equal((await ping({subscription_id:'member=='})).status,502);
    assert.equal(+new Date((await state()).current_period_end),+new Date(before.current_period_end));
    apiFailure=false;
    assert.equal((await ping({subscription_id:'member=='})).status,200);
  });
  await t.test('unlinked company cannot obtain an entitlement from a notification',async()=>{
    assert.equal((await ping({subscription_id:'unknown=='})).status,200);
    assert.equal((await query('SELECT count(*)::int AS n FROM subscriptions')).rows[0].n,1);
  });
  await t.test('database failure rolls back payment, observations and subscription atomically',async()=>{
    sales.push(sale('atomic==','2026-10-15T01:00:00Z'));subscriber={...subscriber,purchase_ids:sales.map(s=>s.id)};
    await query("ALTER TABLE subscriptions ADD CONSTRAINT test_rollback CHECK (provider_status IS NULL OR provider_status <> 'pending_failure')");
    subscriber={...subscriber,status:'pending_failure'};
    assert.equal((await ping({subscription_id:'member=='})).status,502);
    assert.equal((await query("SELECT count(*)::int AS n FROM payment_transactions WHERE provider_reference='atomic=='")).rows[0].n,0);
    await query('ALTER TABLE subscriptions DROP CONSTRAINT test_rollback');
    subscriber={...subscriber,status:'alive'};
    assert.equal((await ping({subscription_id:'member=='})).status,200);
  });
});

test('access fails closed for malformed dates, revoked and expired commercial records',()=>{
  for(const end of [null,'nonsense','2026-10-15T12:00:00Z']) assert.equal(companyAccess({status:'active',current_period_end:end},+now).allowed,false);
  assert.equal(companyAccess({status:'cancelled',current_period_end:'2027-01-01'},+now).allowed,false);
  assert.equal(companyAccess(null,+now).kind,'demo');
});
test('month-end and leap-year intervals do not overflow',()=>{
  assert.equal(addBillingMonths(new Date('2026-01-31T12:00:00Z'),1).toISOString(),'2026-02-28T12:00:00.000Z');
  assert.equal(addBillingMonths(new Date('2024-02-29T12:00:00Z'),12).toISOString(),'2025-02-28T12:00:00.000Z');
});
test('Sales API field names and Gumroad base64 IDs are normalized',()=>{
  const normalized=normalizeGumroadSale({success:true,sale:sale('test==','2026-10-01T00:00:00Z',{chargedback:true})});
  assert.equal(normalized.chargebacked,true);
  assert.equal(normalizeGumroadSale({success:true,sale:sale('test==','2026-10-01T00:00:00Z',{disputed:true,dispute_won:true})}).disputed,false);
});
