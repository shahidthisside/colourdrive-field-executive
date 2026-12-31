'use strict';

// One repository interface, two implementations:
//   Prisma (MySQL) when DATABASE_URL is set,
//   the in-memory seed store otherwise, so `npm start` still works on a bare clone.
const memory = require('./memory');
const { createPrismaRepository } = require('./prisma');

let active;

function getRepository() {
  if (active) return active;

  if (process.env.DATABASE_URL) {
    active = createPrismaRepository();
  } else {
    active = memory;
  }
  return active;
}

function usingDatabase() {
  return Boolean(process.env.DATABASE_URL);
}

module.exports = { getRepository, usingDatabase };
