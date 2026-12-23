import http from 'node:http';
import crypto from 'node:crypto';
import { spawn, spawnSync } from 'node:child_process';

const PORT_MOCK = 3999;
const PORT_APP = 3101;
const SERVER_KEY = 'SB-Mid-server-TESTKEY';
const APP = `http://127.0.0.1:${PORT_APP}`;

const tables = { orders: [], licenses: [] };
let idSeq = 1;

function parseFilters(searchParams) {
  const filters = [];
  for (const [k, v] of searchParams.entries()) {
    if (['select', 'order', 'limit', 'columns'].includes(k)) continue;
    const m = v.match(/^(eq|is|ilike)\.(.*)$/);
    if (m) filters.push({ col: k, op: m[1], val: m[2] });
  }
  return filters;
}

function rowMatches(row, filters) {
  return filters.every((f) => {
    const val = row[f.col];
    if (f.op === 'eq') return String(val) === f.val;
    if (f.op === 'is') return f.val === 'null' ? val === null || val === undefined : String(val) === f.val;
    if (f.op === 'ilike') return String(val ?? '').toLowerCase() === f.val.toLowerCase();
    return true;
  });
}

function send(res, status, body) {
  res.writeHead(status, { 'content-type': 'application/json' });
  res.end(body === undefined ? '' : JSON.stringify(body));
}

function acceptsObject(req) {
  return (req.headers.accept || '').includes('application/vnd.pgrst.object+json');
}

function respondRows(req, res, status, rows, preferRep) {
  if (!preferRep) return send(res, status, undefined);
  if (acceptsObject(req)) {
    if (rows.length !== 1) {
      return send(res, 406, { code: 'PGRST116', message: 'Expected single row', details: `got ${rows.length}` });
    }
    return send(res, 200, rows[0]);
  }
  return send(res, status, rows);
}

const mock = http.createServer((req, res) => {
  const url = new URL(req.url, `http://127.0.0.1:${PORT_MOCK}`);
  let raw = '';
  req.on('data', (c) => (raw += c));
  req.on('end', () => {
    try {
      if (url.pathname === '/auth/v1/user') {
        if ((req.headers.authorization || '') === 'Bearer valid-token') {
          return send(res, 200, { id: 'u-1', email: 'owner@test.id', aud: 'authenticated', role: 'authenticated' });
        }
        return send(res, 401, { message: 'invalid token' });
      }
      const tableMatch = url.pathname.match(/^\/rest\/v1\/(\w+)$/);
      if (!tableMatch) return send(res, 404, { message: 'not found' });
      const table = tables[tableMatch[1]];
      if (!table) return send(res, 404, { message: `unknown table ${tableMatch[1]}` });
      const filters = parseFilters(url.searchParams);
      const prefer = req.headers.prefer || '';
      const rep = prefer.includes('return=representation');
      const body = raw ? JSON.parse(raw) : null;

      if (req.method === 'GET') {
        const rows = table.filter((r) => rowMatches(r, filters));
        return respondRows(req, res, 200, rows, true);
      }
      if (req.method === 'POST') {
        const rows = Array.isArray(body) ? body : [body];
        const created = rows.map((r) => {
          if (table === tables.orders && !r.created_at) r.created_at = new Date().toISOString();
          if (table === tables.licenses) {
            if (!r.created_at) r.created_at = new Date().toISOString();
            if (r.max_devices === undefined) r.max_devices = 1;
            if (r.reset_count === undefined) r.reset_count = 0;
            if (r.device_hash === undefined) r.device_hash = null;
          }
          return { ...r };
        });
        table.push(...created);
        idSeq++;
        return respondRows(req, res, 201, created, rep);
      }
      if (req.method === 'PATCH') {
        const rows = table.filter((r) => rowMatches(r, filters));
        for (const r of rows) Object.assign(r, body);
        return respondRows(req, res, 200, rows, rep);
      }
      return send(res, 405, { message: 'method not allowed' });
    } catch (e) {
      return send(res, 500, { message: String(e) });
    }
  });
});

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

async function waitApp() {
  for (let i = 0; i < 120; i++) {
    try {
      const r = await fetch(APP + '/manifest.webmanifest');
      if (r.ok) return;
    } catch {}
    await sleep(500);
  }
  throw new Error('Next dev server did not start');
}

async function api(path, opts = {}) {
  const r = await fetch(APP + path, {
    ...opts,
    headers: { 'content-type': 'application/json', ...(opts.headers || {}) },
  });
  let j = null;
  try {
    j = await r.json();
  } catch {}
  return { status: r.status, json: j };
}

function sign(orderId, statusCode, gross) {
  return crypto.createHash('sha512').update(`${orderId}${statusCode}${gross}${SERVER_KEY}`).digest('hex');
}

const results = [];
function check(name, cond, extra = '') {
  results.push({ name, ok: Boolean(cond) });
  console.log(`${cond ? 'PASS' : 'FAIL'} ${name}${cond ? '' : ' :: ' + extra}`);
}

const main = async () => {
  await new Promise((r) => mock.listen(PORT_MOCK, '127.0.0.1', r));

  const child = spawn(
    process.execPath,
    ['node_modules/next/dist/bin/next', 'dev', '-p', String(PORT_APP)],
    {
      cwd: process.cwd(),
      env: {
        ...process.env,
        NEXT_PUBLIC_SUPABASE_URL: `http://127.0.0.1:${PORT_MOCK}`,
        NEXT_PUBLIC_SUPABASE_ANON_KEY: 'anon-test',
        SUPABASE_SERVICE_ROLE_KEY: 'service-test',
        MIDTRANS_SERVER_KEY: SERVER_KEY,
        NEXT_PUBLIC_MIDTRANS_CLIENT_KEY: 'SB-Mid-client-TEST',
        MIDTRANS_IS_PRODUCTION: 'false',
        NEXT_PUBLIC_SITE_URL: APP,
      },
      stdio: 'ignore',
    },
  );

  try {
    await waitApp();

    const orderId = 'TRN-TEST-0001';
    tables.orders.push({
      order_id: orderId,
      plan_id: 'annual',
      variant: 'material',
      store_name: 'Toko Jaya',
      owner_name: 'Owner',
      email: 'owner@test.id',
      whatsapp: '08123',
      amount: 490000,
      status: 'pending',
      license_key: null,
      created_at: new Date().toISOString(),
      paid_at: null,
    });

    let r = await api('/api/midtrans/webhook', {
      method: 'POST',
      body: JSON.stringify({
        order_id: orderId,
        status_code: '200',
        gross_amount: '490000.00',
        signature_key: 'deadbeef',
        transaction_status: 'settlement',
      }),
    });
    check('webhook rejects bad signature (403)', r.status === 403, JSON.stringify(r));

    const sig = sign(orderId, '200', '490000.00');
    r = await api('/api/midtrans/webhook', {
      method: 'POST',
      body: JSON.stringify({
        order_id: orderId,
        status_code: '200',
        gross_amount: '490000.00',
        signature_key: sig,
        transaction_status: 'settlement',
        fraud_status: 'accept',
      }),
    });
    check('webhook accepts valid signature', r.status === 200 && r.json?.ok === true, JSON.stringify(r));

    const paid = tables.orders.find((o) => o.order_id === orderId);
    const key = paid.license_key;
    check('order marked paid with 16-char license key', paid.status === 'paid' && /^TRN8-MAT\d-\d{4}-[A-Z0-9]{4}$/.test(key || ''), JSON.stringify(paid));
    check('license row created with expiry ~365d', tables.licenses.length === 1 && tables.licenses[0].plan_id === 'annual' && new Date(tables.licenses[0].expires_at).getTime() > Date.now() + 360 * 86400000);

    r = await api('/api/midtrans/webhook', {
      method: 'POST',
      body: JSON.stringify({
        order_id: orderId,
        status_code: '200',
        gross_amount: '490000.00',
        signature_key: sig,
        transaction_status: 'settlement',
      }),
    });
    check('webhook idempotent (no duplicate license)', r.status === 200 && tables.licenses.length === 1);

    r = await api(`/api/license?order_id=${orderId}`);
    check('GET license by order_id returns paid + key', r.status === 200 && r.json?.order?.status === 'paid' && r.json?.order?.license_key === key, JSON.stringify(r));

    r = await api(`/api/license?key=${key}`);
    check('GET license by key returns license + orders', r.status === 200 && r.json?.license?.key === key && Array.isArray(r.json?.orders) && r.json.orders.length === 1, JSON.stringify(r));

    r = await api('/api/license?key=TRN8-MAT7-0000-AAAA');
    check('GET unknown license key -> 404', r.status === 404, JSON.stringify(r));

    r = await api('/api/license/activate', { method: 'POST', body: JSON.stringify({ key, deviceHash: 'abc', deviceName: 'X' }) });
    check('activate rejects bad device hash (400)', r.status === 400, JSON.stringify(r));

    const hashA = 'a'.repeat(64);
    const hashB = 'b'.repeat(64);
    r = await api('/api/license/activate', { method: 'POST', body: JSON.stringify({ key, deviceHash: hashA, deviceName: 'Terminal 1' }) });
    check('activate binds device (200)', r.status === 200 && r.json?.license?.device_hash === hashA, JSON.stringify(r));

    r = await api('/api/license/activate', { method: 'POST', body: JSON.stringify({ key, deviceHash: hashA, deviceName: 'Terminal 1' }) });
    check('activate same device again ok (200)', r.status === 200, JSON.stringify(r));

    r = await api('/api/license/activate', { method: 'POST', body: JSON.stringify({ key, deviceHash: hashB, deviceName: 'Terminal 2' }) });
    check('activate other device blocked (409)', r.status === 409, JSON.stringify(r));

    r = await api('/api/license/reset', { method: 'POST', body: JSON.stringify({ key }) });
    check('reset without token -> 401', r.status === 401, JSON.stringify(r));

    r = await api('/api/license/reset', { method: 'POST', headers: { authorization: 'Bearer bad-token' }, body: JSON.stringify({ key }) });
    check('reset bad token -> 401', r.status === 401, JSON.stringify(r));

    r = await api('/api/license/reset', { method: 'POST', headers: { authorization: 'Bearer valid-token' }, body: JSON.stringify({ key }) });
    check('reset by owner -> 200, reset_count 1, unbound', r.status === 200 && r.json?.license?.reset_count === 1 && r.json?.license?.device_hash === null, JSON.stringify(r));

    r = await api('/api/license/activate', { method: 'POST', body: JSON.stringify({ key, deviceHash: hashB, deviceName: 'Terminal 2' }) });
    check('re-activate on new device after reset (200)', r.status === 200 && r.json?.license?.device_hash === hashB, JSON.stringify(r));

    await api('/api/license/reset', { method: 'POST', headers: { authorization: 'Bearer valid-token' }, body: JSON.stringify({ key }) });
    await api('/api/license/reset', { method: 'POST', headers: { authorization: 'Bearer valid-token' }, body: JSON.stringify({ key }) });
    r = await api('/api/license/reset', { method: 'POST', headers: { authorization: 'Bearer valid-token' }, body: JSON.stringify({ key }) });
    check('4th reset blocked (429)', r.status === 429, JSON.stringify(r));

    tables.licenses.push({
      key: 'TRN8-BKS1-1111-ZZZZ',
      plan_id: 'monthly',
      variant: 'bengkel',
      email: 'x@test.id',
      store_name: 'Bengkel X',
      expires_at: new Date(Date.now() - 86400000).toISOString(),
      max_devices: 1,
      reset_count: 0,
      device_hash: null,
      device_name: null,
      bound_at: null,
      created_at: new Date().toISOString(),
    });
    r = await api('/api/license/activate', { method: 'POST', body: JSON.stringify({ key: 'TRN8-BKS1-1111-ZZZZ', deviceHash: hashA, deviceName: 'T' }) });
    check('expired license rejected (410)', r.status === 410, JSON.stringify(r));

    r = await api('/api/checkout', { method: 'POST', body: JSON.stringify({ planId: 'nope', variant: 'material' }) });
    check('checkout invalid plan -> 400', r.status === 400, JSON.stringify(r));

    r = await api('/api/checkout', { method: 'POST', body: JSON.stringify({ planId: 'monthly', variant: 'material', storeName: 'A', ownerName: 'B', email: 'bad', whatsapp: '1' }) });
    check('checkout invalid email -> 400', r.status === 400, JSON.stringify(r));

    const failed = results.filter((x) => !x.ok);
    console.log(`\n${results.length - failed.length}/${results.length} checks passed`);
    process.exitCode = failed.length ? 1 : 0;
  } finally {
    if (process.platform === 'win32') spawnSync('taskkill', ['/pid', String(child.pid), '/T', '/F']);
    else child.kill('SIGKILL');
    mock.close();
    setTimeout(() => process.exit(process.exitCode || 0), 300);
  }
};

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
