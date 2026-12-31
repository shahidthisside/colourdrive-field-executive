'use strict';

const express = require('express');
const { seed, state } = require('../db');

const router = express.Router();

// Puts the demo back to the state in data/seed-data.js.
// The store is in memory, so this is a re-seed, not a database wipe.
// Kept out of the app on purpose: it is for whoever is running the demo.
router.post('/reset', (req, res) => {
  seed();
  res.json({
    ok: true,
    resetAt: new Date().toISOString(),
    customers: state.customers.length,
    visits: state.visits.length,
  });
});

module.exports = router;
