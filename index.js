'use strict';

const Sentry = require('@sentry/node');
Sentry.init({ dsn: process.env.SENTRY_DSN, sendDefaultPii: false, tracesSampleRate: 0 });
Sentry.setTag('fixture', 'backend-fastify');
Sentry.setTag('layer', 'server');

const path = require('node:path');
const { DatabaseSync } = require('node:sqlite');
const app = require('fastify')();
const staticFiles = require('@fastify/static');

function exercise(kind) {
  if (kind === 'server') {
    throw new Error('backend-fastify: server exception');
  }
  const db = new DatabaseSync(':memory:');
  try {
    db.prepare('SELECT id FROM gtip_missing_measurements').all();
  } finally {
    db.close();
  }
}

app.post('/api/errors/:kind', async (request, reply) => {
  const { kind } = request.params;
  if (kind !== 'database' && kind !== 'server') {
    return reply.code(404).send({ error: 'Unknown error case' });
  }
  try {
    exercise(kind);
    return reply.send({ kind, message: 'Expected failure did not occur' });
  } catch (error) {
    const eventId = Sentry.getClient()?.getOptions().dsn
      ? Sentry.captureException(error, { tags: { error_case: kind } })
      : null;
    process.stderr.write(error.stack + '\n');
    return reply.code(500).send({ kind, error: error.name, message: error.message, eventId });
  }
});

app.register(staticFiles, { root: path.join(__dirname, 'public') });
app.listen({ host: '0.0.0.0', port: Number(process.env.PORT || 8000) }).catch(error => {
  console.error(error);
  process.exitCode = 1;
});
