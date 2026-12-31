'use strict';

// Seeds (or re-seeds) the database from src/data/seed-data.js.
// Run with: npm run db:seed   (needs DATABASE_URL)
const { getRepository, usingDatabase } = require('../src/repository');

(async () => {
  if (!usingDatabase()) {
    console.error('DATABASE_URL is not set. Set it to a MySQL connection string first.');
    process.exit(1);
  }
  const result = await getRepository().reset();
  console.log(`Seeded ${result.customers} customers.`);
  process.exit(0);
})().catch((error) => {
  console.error(error);
  process.exit(1);
});
