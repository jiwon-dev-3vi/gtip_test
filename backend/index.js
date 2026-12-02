'use strict';

const Sentry = require('@sentry/node');
Sentry.init({ dsn: process.env.SENTRY_DSN, sendDefaultPii: false, tracesSampleRate: 0 });
Sentry.setTag('fixture', 'fullstack-react-express');
Sentry.setTag('layer', 'server');

const path = require('node:path');
const { DatabaseSync } = require('node:sqlite');
const express = require('express');
const app = express();

function exercise(kind) {
  if (kind === 'server') {
    throw new Error('fullstack-react-express: server exception');
  }
  const db = new DatabaseSync(':memory:');
  try {
    db.prepare('SELECT id FROM gtip_missing_measurements').all();
  } finally {
    db.close();
  }
}

app.post('/api/errors/:kind', (request, response) => {
  const { kind } = request.params;
  if (kind !== 'database' && kind !== 'server') {
    return response.status(404).json({ error: 'Unknown error case' });
  }
  try {
    exercise(kind);
    return response.json({ kind, message: 'Expected failure did not occur' });
  } catch (error) {
    const eventId = Sentry.getClient()?.getOptions().dsn
      ? Sentry.captureException(error, { tags: { error_case: kind } })
      : null;
    process.stderr.write(error.stack + '\n');
    return response.status(500).json({ kind, error: error.name, message: error.message, eventId });
  }
});

app.use(express.static(path.join(__dirname, '..', 'frontend', 'dist')));
app.get('/', (_request, response) => {
  response.status(503).type('text').send('Build the frontend with npm run build, or start its Vite dev server.');
});
app.listen(Number(process.env.PORT || 8000), '0.0.0.0');
