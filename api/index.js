import * as Sentry from '@sentry/node';
import express from 'express';
import mysql from 'mysql2/promise';

Sentry.init({ dsn: process.env.SENTRY_DSN, sendDefaultPii: false, tracesSampleRate: 0 });
Sentry.setTag('fixture', 'db-vite-mysql');
Sentry.setTag('layer', 'server');

const app = express();

app.post('/api/errors/:kind', async (request, response) => {
  const { kind } = request.params;
  if (kind !== 'database' && kind !== 'server') {
    return response.status(404).json({ error: 'Unknown error case' });
  }
  if (kind === 'database' && !process.env.MYSQL_URL) {
    return response.status(503).json({ kind, error: 'DatabaseConfigurationError', message: 'Set MYSQL_URL before triggering the MySQL error.' });
  }
  let connection;
  try {
    if (kind === 'server') throw new Error('db-vite-mysql: server exception');
    connection = await mysql.createConnection(process.env.MYSQL_URL);
    await connection.execute('SELECT id FROM gtip_missing_measurements');
    return response.json({ kind, message: 'Expected failure did not occur' });
  } catch (error) {
    const eventId = process.env.SENTRY_DSN ? Sentry.captureException(error, { tags: { error_case: kind } }) : null;
    process.stderr.write(error.stack + '\n');
    return response.status(500).json({ kind, error: error.name, message: error.message, eventId });
  } finally {
    if (connection) {
      try { await connection.end(); } catch {}
    }
  }
});

app.listen(Number(process.env.PORT || 8000), '0.0.0.0');
