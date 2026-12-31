'use strict';

const { state, seed, nextId, isoDate } = require('../db');

function publicExecutive(exec) {
  if (!exec) return null;
  const { passwordHash, ...rest } = exec;
  return rest;
}

function customerView(customer) {
  return { ...customer };
}

function visitView(visit) {
  return { ...visit };
}

async function executiveByEmail(email) {
  return state.executives.find((exec) => exec.email === String(email).toLowerCase()) || null;
}

async function executiveById(id) {
  return state.executives.find((exec) => exec.id === id) || null;
}

async function dashboard(executiveId) {
  const today = isoDate(0);
  const mine = state.customers.filter((customer) => customer.assignedTo === executiveId);
  const todaysVisits = mine
    .filter((customer) => customer.scheduledAt.startsWith(today))
    .sort((a, b) => a.scheduledAt.localeCompare(b.scheduledAt));

  const visitsToday = state.visits.filter(
    (visit) => visit.executiveId === executiveId && visit.checkedInAt.startsWith(today)
  );

  const stats = {
    scheduledToday: todaysVisits.length,
    completedToday: todaysVisits.filter((customer) => customer.status !== 'pending').length,
    pendingToday: todaysVisits.filter((customer) => customer.status === 'pending').length,
    totalCustomers: mine.length,
    converted: mine.filter((customer) => customer.status === 'converted').length,
    quotesSharedToday: visitsToday.filter((visit) => visit.outcome === 'quote_shared').length,
  };

  const recentVisits = state.visits
    .filter((visit) => visit.executiveId === executiveId)
    .sort((a, b) => b.checkedInAt.localeCompare(a.checkedInAt))
    .slice(0, 5)
    .map((visit) => {
      const customer = state.customers.find((item) => item.id === visit.customerId);
      return {
        ...visitView(visit),
        customerName: customer ? customer.name : 'Unknown customer',
        customerArea: customer ? customer.area : '',
        requirement: customer ? customer.requirement : '',
      };
    });

  return {
    date: today,
    stats,
    todaysVisits: todaysVisits.map((customer) => ({
      id: customer.id,
      name: customer.name,
      area: customer.area,
      requirement: customer.requirement,
      status: customer.status,
      priority: customer.priority,
      scheduledAt: customer.scheduledAt,
      quoteAmount: customer.quoteAmount,
    })),
    recentVisits,
  };
}

async function customerList(executiveId, { q, status, limit, offset }) {
  let items = state.customers.filter((customer) => customer.assignedTo === executiveId);

  if (q) {
    const needle = q.toLowerCase();
    items = items.filter((customer) =>
      [customer.name, customer.area, customer.requirement, customer.phone, customer.address]
        .join(' ')
        .toLowerCase()
        .includes(needle)
    );
  }
  if (status && status !== 'all') {
    items = items.filter((customer) => customer.status === status);
  }

  items = items.sort((a, b) => a.name.localeCompare(b.name));
  return { total: items.length, items: items.slice(offset, offset + limit).map(customerView) };
}

async function customerById(id) {
  return state.customers.find((customer) => customer.id === id) || null;
}

async function visitsByCustomer(customerId) {
  return state.visits
    .filter((visit) => visit.customerId === customerId)
    .sort((a, b) => b.checkedInAt.localeCompare(a.checkedInAt))
    .map(visitView);
}

async function createVisit({ customerId, executiveId, outcome, notes, durationMinutes, latitude, longitude, locationAccuracy }) {
  const customer = state.customers.find((item) => item.id === customerId);
  const visit = {
    id: nextId('visit', state.visits),
    customerId,
    executiveId,
    outcome,
    notes,
    durationMinutes,
    latitude: latitude ?? null,
    longitude: longitude ?? null,
    locationAccuracy: locationAccuracy ?? null,
    checkedInAt: new Date().toISOString(),
  };
  state.visits.push(visit);

  const statusByOutcome = {
    quote_shared: 'visited',
    follow_up: 'follow_up',
    not_interested: 'visited',
    converted: 'converted',
  };
  customer.status = statusByOutcome[outcome];
  customer.lastVisitAt = visit.checkedInAt;

  return { visit: visitView(visit), customer: customerView(customer) };
}

async function visitsByDate(executiveId, date) {
  return state.visits
    .filter((visit) => visit.executiveId === executiveId && visit.checkedInAt.startsWith(date))
    .sort((a, b) => b.checkedInAt.localeCompare(a.checkedInAt))
    .map((visit) => {
      const customer = state.customers.find((item) => item.id === visit.customerId);
      return {
        ...visitView(visit),
        customerName: customer ? customer.name : 'Unknown customer',
        customerArea: customer ? customer.area : '',
      };
    });
}

async function reset() {
  seed();
  return { customers: state.customers.length, visits: state.visits.length };
}

module.exports = {
  kind: 'memory',
  publicExecutive,
  executiveByEmail,
  executiveById,
  dashboard,
  customerList,
  customerById,
  visitsByCustomer,
  createVisit,
  visitsByDate,
  reset,
};
