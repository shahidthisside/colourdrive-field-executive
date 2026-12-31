'use strict';

const DEFAULT_SECRET = 'colourdrive-demo-secret-change-me';

const config = {
  port: Number(process.env.PORT || 4000),
  jwtSecret: process.env.JWT_SECRET || DEFAULT_SECRET,
  tokenTtlHours: Number(process.env.TOKEN_TTL_HOURS || 12),
  usingDefaultSecret: !process.env.JWT_SECRET,
};

module.exports = config;
