'use strict';

const Sentry = require('@sentry/node');
Sentry.init({ dsn: process.env.SENTRY_DSN, sendDefaultPii: false, tracesSampleRate: 0 });
Sentry.setTag('fixture', 'db-node-postgres');
Sentry.setTag('layer', 'server');

const path = require('node:path');
const { Client } = require('pg');
const express = require('express');
const app = express();

app.post('/api/errors/:kind', async (request, response) => {
  const { kind } = request.params;
  if (kind !== 'database' && kind !== 'server') {
    return response.status(404).json({ error: 'Unknown error case' });
  }
  if (kind === 'database' && !process.env.POSTGRES_URL) {
    return response.status(503).json({ kind, error: 'DatabaseConfigurationError', message: 'Set POSTGRES_URL before triggering the PostgreSQL error.' });
  }
  let client;
  try {
    if (kind === 'server') throw new Error('db-node-postgres: server exception');
    client = new Client({ connectionString: process.env.POSTGRES_URL, connectionTimeoutMillis: 5000 });
    await client.connect();
    await client.query('SELECT id FROM gtip_missing_measurements');
    return response.json({ kind, message: 'Expected failure did not occur' });
  } catch (error) {
    const eventId = process.env.SENTRY_DSN
      ? Sentry.captureException(error, { tags: { error_case: kind } })
      : null;
    process.stderr.write(error.stack + '\n');
    return response.status(500).json({ kind, error: error.name, message: error.message, eventId });
  } finally {
    if (client) {
      try { await client.end(); } catch {}
    }
  }
});

app.use(express.static(path.join(__dirname, 'public')));
app.listen(Number(process.env.PORT || 8000), '0.0.0.0');
