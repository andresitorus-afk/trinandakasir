import fs from 'node:fs';
import crypto from 'node:crypto';
import { spawn, spawnSync } from 'node:child_process';
import { createRequire } from 'node:module';

const require = createRequire(import.meta.url);
const { createClient } = require('@supabase/supabase-js');

const env = {};
for (const line of fs.readFileSync('.env.local', 'utf8').split(/\r?\n/)) {
  const m = line.match(/^([A-Z0-9_]+)=(.*)$/);
  if (m) env[m[1]] = m[2];
}
const APP = 'http://localhost:3102';
const URL_DB = env.NEXT_PUBLIC_SUPABASE_URL;
const SECRET = env.SUPABASE_SERVICE_ROLE_KEY;
const SERVER_KEY = env.MIDTRANS_SERVER_KEY;
const stamp = Date.now();
const email = `e2e-${stamp}@trinanda.test`;
const password = 'Rahasia123!';

const admin = createClient(URL_DB, SECRET, { auth: { persistSession: false, autoRefreshToken: false } });
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const results = [];
const check = (name, cond, extra = '') => {
  results.push({ name, ok: Boolean(cond) });
  console.log(`${cond ? 'PASS' : 'FAIL'} ${name}${cond ? '' : ' :: ' + extra}`);
};
const sign = (orderId, statusCode, gross) =>
  crypto.createHash('sha512').update(`${orderId}${statusCode}${gross}${SERVER_KEY}`).digest('hex');

async function api(path, opts = {}) {
  const r = await fetch(APP + path, { ...opts, headers: { 'content-type': 'application/json', ...(opts.headers || {}) } });
  let j = null;
  try { j = await r.json(); } catch {}
  return { status: r.status, json: j };
}

let child;
let userId = null;
async function cleanup() {
  try {
    await admin.from('licenses').delete().eq('email', email);
    await admin.from('orders').delete().eq('email', email);
    if (userId) await admin.auth.admin.deleteUser(userId);
  } catch (e) {
    console.error('cleanup warn:', e.message);
  }
}

const main = async () => {
  // 1. Auth: signup auto-confirmed
  const anon = createClient(URL_DB, env.NEXT_PUBLIC_SUPABASE_ANON_KEY, { auth: { persistSession: false, autoRefreshToken: false } });
  const up = await anon.auth.signUp({ email, password });
  if (up.error) throw new Error('signUp: ' + up.error.message);
  userId = up.data.user?.id ?? null;
  let session = up.data.session;
  if (!session) {
    const li = await anon.auth.signInWithPassword({ email, password });
    if (li.error) throw new Error('signIn: ' + li.error.message);
    session = li.data.session;
  }
  check('supabase auth signup + login (autoconfirm)', Boolean(session?.access_token && userId));
  const token = session.access_token;

  child = spawn(process.execPath, ['node_modules/next/dist/bin/next', 'dev', '-p', '3102'], {
    cwd: process.cwd(),
    env: {
      ...process.env,
      ...env,
      NEXT_PUBLIC_SITE_URL: APP,
      NEXT_PUBLIC_SUPABASE_URL: URL_DB,
      NEXT_PUBLIC_SUPABASE_ANON_KEY: env.NEXT_PUBLIC_SUPABASE_ANON_KEY,
      SUPABASE_SERVICE_ROLE_KEY: SECRET,
      MIDTRANS_SERVER_KEY: SERVER_KEY,
      NEXT_PUBLIC_MIDTRANS_CLIENT_KEY: '',
    },
    stdio: 'ignore',
  });
  for (let i = 0; i < 120; i++) {
    try {
      const r = await fetch(APP + '/manifest.webmanifest');
      if (r.ok) break;
    } catch {}
    await sleep(500);
    if (i === 119) throw new Error('next dev not ready');
  }

  // 2. Checkout: real Supabase insert + real Midtrans Snap createTransaction
  const co = await api('/api/checkout', {
    method: 'POST',
    body: JSON.stringify({
      planId: 'annual',
      variant: 'apotek',
      storeName: 'Apotek E2E',
      ownerName: 'Owner E2E',
      email,
      whatsapp: '08123456789',
    }),
  });
  check('checkout creates real Snap transaction', co.status === 200 && co.json?.token && String(co.json?.redirectUrl).includes('midtrans.com'), JSON.stringify(co));
  const orderId = co.json?.orderId;
  if (!orderId) throw new Error('no orderId');

  // sanity: order row in Supabase
  let { data: row } = await admin.from('orders').select('*').eq('order_id', orderId).maybeSingle();
  check('order persisted in Supabase as pending', row?.status === 'pending' && row?.amount === 490000, JSON.stringify(row));

  // 3. Webhook settlement (simulated)
  let wh = await api('/api/midtrans/webhook', {
    method: 'POST',
    body: JSON.stringify({
      order_id: orderId,
      status_code: '200',
      gross_amount: '490000.00',
      signature_key: sign(orderId, '200', '490000.00'),
      transaction_status: 'settlement',
      fraud_status: 'accept',
      payment_type: 'qris',
    }),
  });
  check('webhook settlement -> 200', wh.status === 200 && wh.json?.ok === true, JSON.stringify(wh));

  const { data: paidOrder } = await admin.from('orders').select('*').eq('order_id', orderId).maybeSingle();
  const key = paidOrder?.license_key;
  check('order paid + license key issued in Supabase', paidOrder?.status === 'paid' && /^TRN8-APT\d-\d{4}-[A-Z0-9]{4}$/.test(key || ''), JSON.stringify(paidOrder));

  const { data: licRows } = await admin.from('licenses').select('*').eq('email', email);
  check('license row created (apotek, annual ~365d)', licRows?.length === 1 && licRows[0].variant === 'apotek' && new Date(licRows[0].expires_at).getTime() > Date.now() + 360 * 86400000, JSON.stringify(licRows));

  // 4. Lookup
  let lk = await api(`/api/license?order_id=${orderId}`);
  check('GET license by order_id', lk.status === 200 && lk.json?.order?.status === 'paid' && lk.json?.order?.license_key === key, JSON.stringify(lk));
  lk = await api(`/api/license?key=${key}`);
  check('GET license by key + orders list', lk.status === 200 && lk.json?.license?.key === key && lk.json?.orders?.length === 1, JSON.stringify(lk));

  // 5. RLS (authenticated owner reads own rows)
  const owner = createClient(URL_DB, env.NEXT_PUBLIC_SUPABASE_ANON_KEY, {
    auth: { persistSession: false, autoRefreshToken: false },
    global: { headers: { Authorization: `Bearer ${token}` } },
  });
  const ownLic = await owner.from('licenses').select('*').eq('email', email);
  const ownOrd = await owner.from('orders').select('*').eq('email', email);
  check('RLS owner can read own licenses + orders', ownLic.data?.length === 1 && ownOrd.data?.length === 1, JSON.stringify({ licErr: ownLic.error?.message, ordErr: ownOrd.error?.message, l: ownLic.data?.length, o: ownOrd.data?.length }));

  const fresh = createClient(URL_DB, env.NEXT_PUBLIC_SUPABASE_ANON_KEY, { auth: { persistSession: false, autoRefreshToken: false } });
  const stranger = await fresh.from('licenses').select('*').eq('email', email);
  check('RLS anon cannot read licenses', (stranger.data?.length ?? 0) === 0, JSON.stringify(stranger));

  // 6. Activation + reset via real auth token
  const hashA = 'a'.repeat(64);
  const hashB = 'b'.repeat(64);
  let act = await api('/api/license/activate', { method: 'POST', body: JSON.stringify({ key, deviceHash: hashA, deviceName: 'E2E Terminal' }) });
  check('activate binds device in Supabase', act.status === 200 && act.json?.license?.device_hash === hashA, JSON.stringify(act));
  act = await api('/api/license/activate', { method: 'POST', body: JSON.stringify({ key, deviceHash: hashB, deviceName: 'Evil' }) });
  check('activate other device -> 409', act.status === 409, JSON.stringify(act));

  let rs = await api('/api/license/reset', { method: 'POST', headers: { authorization: `Bearer ${token}` }, body: JSON.stringify({ key }) });
  check('reset via real Supabase session -> 200', rs.status === 200 && rs.json?.license?.reset_count === 1 && rs.json?.license?.device_hash === null, JSON.stringify(rs));
  act = await api('/api/license/activate', { method: 'POST', body: JSON.stringify({ key, deviceHash: hashB, deviceName: 'New Terminal' }) });
  check('re-activate after reset -> 200', act.status === 200 && act.json?.license?.device_hash === hashB, JSON.stringify(act));

  const failed = results.filter((x) => !x.ok);
  console.log(`\n${results.length - failed.length}/${results.length} real checks passed`);
  process.exitCode = failed.length ? 1 : 0;
};

main()
  .catch((e) => {
    console.error('E2E REAL FAILED:', e.message);
    process.exitCode = 1;
  })
  .finally(async () => {
    if (child) {
      if (process.platform === 'win32') spawnSync('taskkill', ['/pid', String(child.pid), '/T', '/F']);
      else child.kill('SIGKILL');
    }
    await cleanup();
    setTimeout(() => process.exit(process.exitCode || 0), 300);
  });
