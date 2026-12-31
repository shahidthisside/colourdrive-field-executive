'use strict';

const test = require('node:test');
const assert = require('node:assert');
const { createApp } = require('../src/app');
const { getRepository } = require('../src/repository');

let server;
let baseUrl;
let token;

async function api(path, { method = 'GET', body, auth = true } = {}) {
  const res = await fetch(`${baseUrl}${path}`, {
    method,
    headers: {
      'Content-Type': 'application/json',
      ...(auth && token ? { Authorization: `Bearer ${token}` } : {}),
    },
    ...(body ? { body: JSON.stringify(body) } : {}),
  });
  const json = await res.json().catch(() => ({}));
  return { status: res.status, json };
}

test.before(async () => {
  await getRepository().reset();
  const app = createApp();
  await new Promise((resolve) => {
    server = app.listen(0, '127.0.0.1', resolve);
  });
  baseUrl = `http://127.0.0.1:${server.address().port}`;
});

test.after(() => {
  if (server) server.close();
});

test('health check responds', async () => {
  const { status, json } = await api('/api/health', { auth: false });
  assert.equal(status, 200);
  assert.equal(json.status, 'ok');
});

test('login rejects a wrong password', async () => {
  const { status, json } = await api('/api/auth/login', {
    method: 'POST',
    auth: false,
    body: { email: 'demo@colourdrive.in', password: 'nope' },
  });
  assert.equal(status, 401);
  assert.equal(json.error.code, 'invalid_credentials');
});

test('login validates required fields', async () => {
  const { status, json } = await api('/api/auth/login', {
    method: 'POST',
    auth: false,
    body: { email: 'demo@colourdrive.in' },
  });
  assert.equal(status, 400);
  assert.deepEqual(json.error.details.missing, ['password']);
});

test('login returns a token and a safe user object', async () => {
  const { status, json } = await api('/api/auth/login', {
    method: 'POST',
    auth: false,
    body: { email: 'demo@colourdrive.in', password: 'demo1234' },
  });
  assert.equal(status, 200);
  assert.ok(json.token);
  assert.equal(json.user.name, 'Rohit Verma');
  assert.equal(json.user.passwordHash, undefined);
  token = json.token;
});

test('customer list requires a token', async () => {
  const { status, json } = await api('/api/customers', { auth: false });
  assert.equal(status, 401);
  assert.equal(json.error.code, 'unauthorized');
});

test('dashboard returns today stats and visits', async () => {
  const { status, json } = await api('/api/dashboard');
  assert.equal(status, 200);
  assert.equal(json.stats.totalCustomers, 12);
  assert.ok(Array.isArray(json.todaysVisits));
  assert.ok(json.todaysVisits.length > 0);
});

test('customer list returns all assigned customers', async () => {
  const { status, json } = await api('/api/customers');
  assert.equal(status, 200);
  assert.equal(json.total, 12);
});

test('customer list filters by search text', async () => {
  const { json } = await api('/api/customers?q=gomti');
  assert.equal(json.total, 3);
  assert.ok(json.customers.every((c) => `${c.area} ${c.address}`.toLowerCase().includes('gomti')));
});

test('customer list filters by status', async () => {
  const { json } = await api('/api/customers?status=converted');
  assert.equal(json.total, 2);
  assert.ok(json.customers.every((c) => c.status === 'converted'));
});

test('customer detail includes visit history', async () => {
  const { status, json } = await api('/api/customers/cust-3');
  assert.equal(status, 200);
  assert.equal(json.customer.name, 'Sandeep Yadav');
  assert.equal(json.visits.length, 1);
});

test('unknown customer returns 404', async () => {
  const { status, json } = await api('/api/customers/does-not-exist');
  assert.equal(status, 404);
  assert.equal(json.error.code, 'customer_not_found');
});

test('logging a visit moves the customer forward', async () => {
  const { status, json } = await api('/api/customers/cust-1/visits', {
    method: 'POST',
    body: { outcome: 'quote_shared', notes: 'Measured all rooms.', durationMinutes: 45 },
  });
  assert.equal(status, 201);
  assert.equal(json.visit.outcome, 'quote_shared');
  assert.equal(json.customer.status, 'visited');

  const detail = await api('/api/customers/cust-1');
  assert.equal(detail.json.visits.length, 1);
  assert.equal(detail.json.customer.status, 'visited');
});

test('visit rejects an unknown outcome', async () => {
  const { status, json } = await api('/api/customers/cust-2/visits', {
    method: 'POST',
    body: { outcome: 'made_coffee' },
  });
  assert.equal(status, 400);
  assert.ok(json.error.details.allowed.includes('quote_shared'));
});

test('visit requires an outcome', async () => {
  const { status, json } = await api('/api/customers/cust-2/visits', {
    method: 'POST',
    body: { notes: 'no outcome' },
  });
  assert.equal(status, 400);
  assert.deepEqual(json.error.details.missing, ['outcome']);
});

test('logout revokes the token', async () => {
  const login = await api('/api/auth/login', {
    method: 'POST',
    auth: false,
    body: { email: 'demo@colourdrive.in', password: 'demo1234' },
  });
  token = login.json.token;

  const out = await api('/api/auth/logout', { method: 'POST' });
  assert.equal(out.status, 200);

  const after = await api('/api/customers');
  assert.equal(after.status, 401);
});

test('demo reset puts the data back to seed state', async () => {
  // Dirty the data first: log a visit, so the customer moves off pending.
  const login = await api('/api/auth/login', {
    method: 'POST',
    auth: false,
    body: { email: 'demo@colourdrive.in', password: 'demo1234' },
  });
  token = login.json.token;

  await api('/api/customers/cust-4/visits', {
    method: 'POST',
    body: { outcome: 'converted', notes: 'reset test' },
  });
  const dirty = await api('/api/customers/cust-4');
  assert.equal(dirty.json.customer.status, 'converted');
  assert.equal(dirty.json.visits.length, 1);

  const reset = await api('/api/demo/reset', { method: 'POST' });
  assert.equal(reset.status, 200);
  assert.equal(reset.json.customers, 12);
  assert.equal(reset.json.visits, 3);

  const clean = await api('/api/customers/cust-4');
  assert.equal(clean.json.customer.status, 'pending');
  assert.equal(clean.json.visits.length, 0);
});

test('logging a visit stores the location when the app sends one', async () => {
  const login = await api('/api/auth/login', {
    method: 'POST',
    auth: false,
    body: { email: 'demo@colourdrive.in', password: 'demo1234' },
  });
  token = login.json.token;

  const created = await api('/api/customers/cust-9/visits', {
    method: 'POST',
    body: {
      outcome: 'quote_shared',
      notes: 'with location',
      durationMinutes: 25,
      latitude: 26.8467,
      longitude: 80.9462,
      locationAccuracy: 12.5,
    },
  });
  assert.equal(created.status, 201);
  assert.equal(created.json.visit.latitude, 26.8467);
  assert.equal(created.json.visit.longitude, 80.9462);
  assert.equal(created.json.visit.locationAccuracy, 12.5);
});

test('visit rejects coordinates outside the valid range', async () => {
  const { status, json } = await api('/api/customers/cust-9/visits', {
    method: 'POST',
    body: { outcome: 'quote_shared', latitude: 120, longitude: 80 },
  });
  assert.equal(status, 400);
  assert.equal(json.error.code, 'validation_error');
});
