'use strict';

const express = require('express');
const { getRepository } = require('../repository');
const { requireAuth } = require('../middleware/auth');

const router = express.Router();
router.use(requireAuth);

router.get('/', async (req, res, next) => {
  try {
    const data = await getRepository().dashboard(req.user.id);
    res.json({ executive: req.user, ...data });
  } catch (err) {
    next(err);
  }
});

module.exports = router;
