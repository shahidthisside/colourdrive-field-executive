'use strict';

const express = require('express');
const { getRepository } = require('../repository');
const { requireAuth } = require('../middleware/auth');

const router = express.Router();
router.use(requireAuth);

function todayString() {
  const now = new Date();
  const pad = (n) => String(n).padStart(2, '0');
  return `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}`;
}

router.get('/', async (req, res, next) => {
  try {
    const date = String(req.query.date || todayString());
    const visits = await getRepository().visitsByDate(req.user.id, date);
    res.json({ date, count: visits.length, visits });
  } catch (err) {
    next(err);
  }
});

module.exports = router;
