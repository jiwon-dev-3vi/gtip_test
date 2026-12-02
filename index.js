'use strict';

const Sentry = require('@sentry/node');
Sentry.init({ dsn: process.env.SENTRY_DSN, sendDefaultPii: false, tracesSampleRate: 0 });
Sentry.setTag('fixture', 'backend-fastify-redis');
Sentry.setTag('layer', 'server');

const path = require('node:path');
const { randomUUID } = require('node:crypto');
const app = require('fastify')();
const staticFiles = require('@fastify/static');
const { createClient } = require('redis');

async function exercise(kind) {
  if (kind === 'server') {
    throw new Error('backend-fastify: server exception');
  }
  const client = createClient({ url: process.env.REDIS_URL, socket: { connectTimeout: 5000, reconnectStrategy: false } });
  client.on('error', () => {});
  const key = 'gtip-test:backend-fastify:' + randomUUID();
  let connected = false;
  try {
    await client.connect();
    connected = true;
    await client.set(key, 'fixture-value', { EX: 30 });
    await client.lPush(key, 'fixture-value');
  } finally {
    if (connected) {
      try { await client.del(key); } catch {}
      try { await client.quit(); } catch {}
    }
  }
}

app.post('/api/errors/:kind', async (request, reply) => {
  const { kind } = request.params;
  if (kind !== 'database' && kind !== 'server') {
    return reply.code(404).send({ error: 'Unknown error case' });
  }
  if (kind === 'database' && !process.env.REDIS_URL) {
    return reply.code(503).send({ kind, error: 'DatabaseConfigurationError', message: 'Set REDIS_URL before triggering the Redis error.' });
  }
  try {
    await exercise(kind);
    return reply.send({ kind, message: 'Expected failure did not occur' });
  } catch (error) {
    const eventId = process.env.SENTRY_DSN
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
