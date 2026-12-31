'use strict';

const express = require('express');
const { getRepository } = require('../repository');
const { requireAuth } = require('../middleware/auth');
const { ApiError } = require('../middleware/errors');
const { requireFields, asInt } = require('../utils/validate');

const router = express.Router();
router.use(requireAuth);

const ALLOWED_OUTCOMES = ['quote_shared', 'follow_up', 'not_interested', 'converted'];

async function findOwnedCustomer(req) {
  const customer = await getRepository().customerById(req.params.id);
  if (!customer) {
    throw new ApiError(404, 'customer_not_found', 'No customer with that id.');
  }
  // A field executive only ever sees their own assigned customers.
  if (customer.assignedTo !== req.user.id) {
    throw new ApiError(403, 'forbidden', 'This customer is not assigned to you.');
  }
  return customer;
}

router.get('/', async (req, res, next) => {
  try {
    const query = String(req.query.q || '').trim();
    const status = String(req.query.status || 'all').toLowerCase();
    const limit = asInt(req.query.limit, 100, { min: 1, max: 100 });
    const offset = asInt(req.query.offset, 0, { min: 0 });

    const { total, items } = await getRepository().customerList(req.user.id, {
      q: query,
      status,
      limit,
      offset,
    });

    res.json({ total, count: items.length, customers: items });
  } catch (err) {
    next(err);
  }
});

router.get('/:id', async (req, res, next) => {
  try {
    const customer = await findOwnedCustomer(req);
    const visits = await getRepository().visitsByCustomer(customer.id);
    res.json({ customer, visits });
  } catch (err) {
    next(err);
  }
});

router.post('/:id/visits', async (req, res, next) => {
  try {
    const customer = await findOwnedCustomer(req);
    requireFields(req.body, ['outcome']);

    const outcome = String(req.body.outcome);
    if (!ALLOWED_OUTCOMES.includes(outcome)) {
      throw new ApiError(400, 'validation_error', 'Unknown visit outcome.', {
        allowed: ALLOWED_OUTCOMES,
      });
    }

    const { visit, customer: updated } = await getRepository().createVisit({
      customerId: customer.id,
      executiveId: req.user.id,
      outcome,
      notes: String(req.body.notes || '').slice(0, 500) || null,
      durationMinutes: asInt(req.body.durationMinutes, 30, { min: 1, max: 600 }),
    });

    res.status(201).json({ visit, customer: updated });
  } catch (err) {
    next(err);
  }
});

module.exports = router;
