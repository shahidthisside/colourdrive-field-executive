'use strict';

const jwt = require('jsonwebtoken');
const config = require('../config');
const { findExecutiveById, publicExecutive } = require('../db');

// Tokens are revoked by keeping their jti in memory. A real deployment would put
// this in Redis or a token_version column; for the demo an in-process set is enough.
const revokedTokens = new Set();

function issueToken(executive) {
  const jti = `${executive.id}-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
  const token = jwt.sign({ sub: executive.id, jti }, config.jwtSecret, {
    expiresIn: `${config.tokenTtlHours}h`,
  });
  return { token, jti };
}

function revokeToken(jti) {
  if (jti) revokedTokens.add(jti);
}

function requireAuth(req, res, next) {
  const header = req.headers.authorization || '';
  const [scheme, token] = header.split(' ');

  if (scheme !== 'Bearer' || !token) {
    return res.status(401).json({
      error: { code: 'unauthorized', message: 'Missing or malformed Authorization header.' },
    });
  }

  let payload;
  try {
    payload = jwt.verify(token, config.jwtSecret);
  } catch (err) {
    return res.status(401).json({
      error: { code: 'unauthorized', message: 'Session expired or invalid. Please sign in again.' },
    });
  }

  if (revokedTokens.has(payload.jti)) {
    return res.status(401).json({
      error: { code: 'unauthorized', message: 'You have signed out. Please sign in again.' },
    });
  }

  const executive = findExecutiveById(payload.sub);
  if (!executive) {
    return res.status(401).json({
      error: { code: 'unauthorized', message: 'This account no longer exists.' },
    });
  }

  req.user = publicExecutive(executive);
  req.tokenId = payload.jti;
  return next();
}

module.exports = { requireAuth, issueToken, revokeToken };
