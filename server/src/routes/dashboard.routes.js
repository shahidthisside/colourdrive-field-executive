'use strict';

const express = require('express');
const { state, isoDate } = require('../db');
const { requireAuth } = require('../middleware/auth');

const router = express.Router();
router.use(requireAuth);

function customersFor(executiveId) {
  return state.customers.filter((customer) => customer.assignedTo === executiveId);
}

function withCustomer(visit) {
  const customer = state.customers.find((item) => item.id === visit.customerId);
  return {
    ...visit,
    customerName: customer ? customer.name : 'Unknown customer',
    customerArea: customer ? customer.area : '',
    requirement: customer ? customer.requirement : '',
  };
}

router.get('/', (req, res) => {
  const today = isoDate(0);
  const mine = customersFor(req.user.id);
  const todaysVisits = mine
    .filter((customer) => customer.scheduledAt.startsWith(today))
    .sort((a, b) => a.scheduledAt.localeCompare(b.scheduledAt));

  const visitsToday = state.visits.filter(
    (visit) => visit.executiveId === req.user.id && visit.checkedInAt.startsWith(today)
  );

  const stats = {
    scheduledToday: todaysVisits.length,
    completedToday: todaysVisits.filter((customer) => customer.status !== 'pending').length,
    pendingToday: todaysVisits.filter((customer) => customer.status === 'pending').length,
    totalCustomers: mine.length,
    converted: mine.filter((customer) => customer.status === 'converted').length,
    quotesSharedToday: visitsToday.filter((visit) => visit.outcome === 'quote_shared').length,
  };

  res.json({
    executive: req.user,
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
    recentVisits: state.visits
      .filter((visit) => visit.executiveId === req.user.id)
      .sort((a, b) => b.checkedInAt.localeCompare(a.checkedInAt))
      .slice(0, 5)
      .map(withCustomer),
  });
});

module.exports = router;
