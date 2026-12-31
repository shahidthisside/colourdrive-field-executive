'use strict';

const { createApp } = require('./app');
const { seed } = require('./db');
const { usingDatabase } = require('./repository');
const config = require('./config');

// The in-memory store only seeds when there is no database configured.
if (!usingDatabase()) {
  seed();
}

const app = createApp();

app.listen(config.port, '0.0.0.0', () => {
  console.log('');
  console.log('  ColourDrive Field Executive API');
  console.log(`  http://localhost:${config.port}`);
  console.log(`  Demo login: demo@colourdrive.in / demo1234`);
  console.log(`  Data store: ${usingDatabase() ? 'MySQL via Prisma' : 'in-memory seed data'}`);
  console.log('');
  if (config.usingDefaultSecret) {
    console.log('  JWT_SECRET is not set, using the demo secret. Fine for a local demo, not for production.');
    console.log('');
  }
});
