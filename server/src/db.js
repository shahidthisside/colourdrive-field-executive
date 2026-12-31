'use strict';

const bcrypt = require('bcryptjs');
const { EXECUTIVES, CUSTOMERS } = require('./data/seed-data');

// The demo runs on an in-memory store that is rebuilt from the seed file on every
// start. That keeps the live demo reproducible: stop the server, start it again,
// and you are back to the same clean set of customers and visits.

const state = {
  executives: [],
  customers: [],
  visits: [],
};

function isoDate(offsetDays) {
  const d = new Date();
  d.setDate(d.getDate() + offsetDays);
  return d.toISOString().slice(0, 10);
}

function scheduledTimestamp(value) {
  // Seed values look like "TODAY_10:30" / "TOMORROW_09:00" / "YESTERDAY_11:00".
  const [day, time] = value.split('_');
  const offset = day === 'TODAY' ? 0 : day === 'TOMORROW' ? 1 : -1;
  return `${isoDate(offset)}T${time}:00`;
}

function nextId(prefix, collection) {
  return `${prefix}-${collection.length + 1}-${Date.now().toString(36).slice(-4)}`;
}

function seed() {
  state.executives = EXECUTIVES.map((exec) => ({
    id: exec.id,
    name: exec.name,
    email: exec.email.toLowerCase(),
    passwordHash: bcrypt.hashSync(exec.password, 10),
    phone: exec.phone,
    employeeCode: exec.employeeCode,
    region: exec.region,
    joinedOn: exec.joinedOn,
  }));

  state.customers = CUSTOMERS.map((customer) => ({
    ...customer,
    scheduledAt: scheduledTimestamp(customer.scheduledAt),
    createdAt: new Date().toISOString(),
  }));

  state.visits = [
    {
      id: 'visit-1',
      customerId: 'cust-3',
      executiveId: 'exec-1',
      outcome: 'quote_shared',
      notes: 'Measured the kitchen. Shared a 14,500 quote for 18 shutter fronts.',
      durationMinutes: 35,
      checkedInAt: `${isoDate(0)}T09:15:00`,
    },
    {
      id: 'visit-2',
      customerId: 'cust-12',
      executiveId: 'exec-1',
      outcome: 'converted',
      notes: 'Advance received, crew slot booked for next Monday.',
      durationMinutes: 50,
      checkedInAt: `${isoDate(-1)}T11:05:00`,
    },
    {
      id: 'visit-3',
      customerId: 'cust-6',
      executiveId: 'exec-1',
      outcome: 'converted',
      notes: 'Owner agreed to the 31,500 package. Advance to be collected this week.',
      durationMinutes: 40,
      checkedInAt: `${isoDate(0)}T16:50:00`,
    },
  ];
}

function findExecutiveByEmail(email) {
  return state.executives.find((exec) => exec.email === String(email).toLowerCase());
}

function findExecutiveById(id) {
  return state.executives.find((exec) => exec.id === id);
}

function publicExecutive(exec) {
  if (!exec) return null;
  const { passwordHash, ...rest } = exec;
  return rest;
}

module.exports = {
  state,
  seed,
  nextId,
  isoDate,
  findExecutiveByEmail,
  findExecutiveById,
  publicExecutive,
};
