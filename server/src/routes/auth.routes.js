'use strict';

const express = require('express');
const bcrypt = require('bcryptjs');
const { requireFields } = require('../utils/validate');
const { getRepository } = require('../repository');
const { issueToken, revokeToken, requireAuth } = require('../middleware/auth');
const { ApiError } = require('../middleware/errors');

const router = express.Router();

// Simple brute-force guard: 8 failed attempts per email per 10 minutes.
const attempts = new Map();
const WINDOW_MS = 10 * 60 * 1000;
const MAX_ATTEMPTS = 8;

function tooManyAttempts(email) {
  const record = attempts.get(email);
  if (!record) return false;
  if (Date.now() - record.firstAt > WINDOW_MS) {
    attempts.delete(email);
    return false;
  }
  return record.count >= MAX_ATTEMPTS;
}

function recordFailure(email) {
  const record = attempts.get(email);
  if (!record || Date.now() - record.firstAt > WINDOW_MS) {
    attempts.set(email, { count: 1, firstAt: Date.now() });
    return;
  }
  record.count += 1;
}

router.post('/login', async (req, res, next) => {
  try {
    requireFields(req.body, ['email', 'password']);
    const email = String(req.body.email).trim().toLowerCase();

    if (tooManyAttempts(email)) {
      throw new ApiError(429, 'too_many_attempts', 'Too many failed sign-in attempts. Try again in a few minutes.');
    }

    const repo = getRepository();
    const executive = await repo.executiveByEmail(email);
    const passwordOk = executive && bcrypt.compareSync(String(req.body.password), executive.passwordHash);

    if (!passwordOk) {
      recordFailure(email);
      // Same message for unknown email and wrong password on purpose.
      throw new ApiError(401, 'invalid_credentials', 'Email or password is incorrect.');
    }

    attempts.delete(email);
    const { token } = issueToken(executive);
    res.json({ token, user: repo.publicExecutive(executive) });
  } catch (err) {
    next(err);
  }
});

router.get('/me', requireAuth, (req, res) => {
  res.json({ user: req.user });
});

router.post('/logout', requireAuth, (req, res) => {
  revokeToken(req.tokenId);
  res.json({ ok: true });
});

module.exports = router;
