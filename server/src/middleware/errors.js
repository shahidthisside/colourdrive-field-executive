'use strict';

function notFound(req, res) {
  res.status(404).json({
    error: { code: 'not_found', message: `No route matches ${req.method} ${req.originalUrl}.` },
  });
}

// eslint-disable-next-line no-unused-vars
function errorHandler(err, req, res, next) {
  const status = err.status || 500;
  if (status >= 500) {
    console.error('[error]', err);
  }
  res.status(status).json({
    error: {
      code: err.code || 'internal_error',
      message: status >= 500 ? 'Something went wrong on the server.' : err.message,
      ...(err.details ? { details: err.details } : {}),
    },
  });
}

class ApiError extends Error {
  constructor(status, code, message, details) {
    super(message);
    this.status = status;
    this.code = code;
    this.details = details;
  }
}

module.exports = { notFound, errorHandler, ApiError };
