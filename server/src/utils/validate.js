'use strict';

const { ApiError } = require('../middleware/errors');

function requireFields(body, fields) {
  const missing = fields.filter((field) => {
    const value = body ? body[field] : undefined;
    return value === undefined || value === null || String(value).trim() === '';
  });
  if (missing.length) {
    throw new ApiError(400, 'validation_error', 'Some required fields are missing.', { missing });
  }
}

function asInt(value, fallback, { min = 0, max = Number.MAX_SAFE_INTEGER } = {}) {
  const parsed = Number.parseInt(value, 10);
  if (Number.isNaN(parsed)) return fallback;
  return Math.min(Math.max(parsed, min), max);
}

module.exports = { requireFields, asInt };
