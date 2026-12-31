'use strict';

const express = require('express');
const { state, isoDate } = require('../db');
const { requireAuth } = require('../middleware/auth');

const router = express.Router();
router.use(requireAuth);

router.get('/', (req, res) => {
  const date = String(req.query.date || isoDate(0));
  const visits = state.visits
    .filter((visit) => visit.executiveId === req.user.id && visit.checkedInAt.startsWith(date))
    .sort((a, b) => b.checkedInAt.localeCompare(a.checkedInAt))
    .map((visit) => {
      const customer = state.customers.find((item) => item.id === visit.customerId);
      return {
        ...visit,
        customerName: customer ? customer.name : 'Unknown customer',
        customerArea: customer ? customer.area : '',
      };
    });

  res.json({ date, count: visits.length, visits });
});

module.exports = router;
