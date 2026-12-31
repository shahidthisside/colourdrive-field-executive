'use strict';

const express = require('express');
const { getRepository } = require('../repository');

const router = express.Router();

// Puts the demo back to the state in data/seed-data.js.
// With DATABASE_URL set this is a delete-and-reseed in MySQL; without it, an in-memory re-seed.
// Kept out of the app on purpose: it is for whoever is running the demo.
router.post('/reset', async (req, res, next) => {
  try {
    const result = await getRepository().reset();
    res.json({ ok: true, resetAt: new Date().toISOString(), ...result });
  } catch (err) {
    next(err);
  }
});

module.exports = router;
