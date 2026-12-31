'use strict';

const express = require('express');
const { state, nextId } = require('../db');
const { requireAuth } = require('../middleware/auth');
const { ApiError } = require('../middleware/errors');
const { requireFields, asInt } = require('../utils/validate');

const router = express.Router();
router.use(requireAuth);

const ALLOWED_OUTCOMES = ['quote_shared', 'follow_up', 'not_interested', 'converted'];

function findOwnedCustomer(req) {
  const customer = state.customers.find((item) => item.id === req.params.id);
  if (!customer) {
    throw new ApiError(404, 'customer_not_found', 'No customer with that id.');
  }
  // A field executive only ever sees their own assigned customers.
  if (customer.assignedTo !== req.user.id) {
    throw new ApiError(403, 'forbidden', 'This customer is not assigned to you.');
  }
  return customer;
}

router.get('/', (req, res) => {
  const query = String(req.query.q || '').trim().toLowerCase();
  const status = String(req.query.status || 'all').toLowerCase();
  const limit = asInt(req.query.limit, 100, { min: 1, max: 100 });
  const offset = asInt(req.query.offset, 0, { min: 0 });

  let items = state.customers.filter((customer) => customer.assignedTo === req.user.id);

  if (query) {
    items = items.filter((customer) =>
      [customer.name, customer.area, customer.requirement, customer.phone, customer.address]
        .join(' ')
        .toLowerCase()
        .includes(query)
    );
  }

  if (status !== 'all') {
    items = items.filter((customer) => customer.status === status);
  }

  items = items.sort((a, b) => a.name.localeCompare(b.name));
  const total = items.length;

  res.json({
    total,
    count: items.slice(offset, offset + limit).length,
    customers: items.slice(offset, offset + limit),
  });
});

router.get('/:id', (req, res, next) => {
  try {
    const customer = findOwnedCustomer(req);
    const visits = state.visits
      .filter((visit) => visit.customerId === customer.id)
      .sort((a, b) => b.checkedInAt.localeCompare(a.checkedInAt));
    res.json({ customer, visits });
  } catch (err) {
    next(err);
  }
});

router.post('/:id/visits', (req, res, next) => {
  try {
    const customer = findOwnedCustomer(req);
    requireFields(req.body, ['outcome']);

    const outcome = String(req.body.outcome);
    if (!ALLOWED_OUTCOMES.includes(outcome)) {
      throw new ApiError(400, 'validation_error', 'Unknown visit outcome.', {
        allowed: ALLOWED_OUTCOMES,
      });
    }

    const visit = {
      id: nextId('visit', state.visits),
      customerId: customer.id,
      executiveId: req.user.id,
      outcome,
      notes: String(req.body.notes || '').slice(0, 500),
      durationMinutes: asInt(req.body.durationMinutes, 30, { min: 1, max: 600 }),
      checkedInAt: new Date().toISOString(),
    };

    state.visits.push(visit);

    // A logged visit moves the customer along the pipeline.
    const statusByOutcome = {
      quote_shared: 'visited',
      follow_up: 'follow_up',
      not_interested: 'visited',
      converted: 'converted',
    };
    customer.status = statusByOutcome[outcome];
    customer.lastVisitAt = visit.checkedInAt;

    res.status(201).json({ visit, customer });
  } catch (err) {
    next(err);
  }
});

module.exports = router;
