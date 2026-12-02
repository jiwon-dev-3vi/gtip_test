'use strict';

const path = require('node:path');
const { randomUUID } = require('node:crypto');
const app = require('fastify')();
const staticFiles = require('@fastify/static');
const { createClient } = require('redis');
const measurements = [{ id: 'temperature', label: '온도' }];

app.post('/api/errors/:kind', async (request, reply) => {
  const { kind } = request.params;
  if (kind === 'server') {
    const measurement = measurements.find(item => item.id === request.query.metric);
    return { label: measurement.label };
  }
  if (kind !== 'database') return reply.code(404).send({ error: 'Unknown action' });
  if (!process.env.REDIS_URL) return reply.code(503).send({ error: 'Redis connection is not configured' });

  const client = createClient({ url: process.env.REDIS_URL, socket: { connectTimeout: 5000, reconnectStrategy: false } });
  client.on('error', error => app.log.error(error));
  const key = 'measurements:recent:' + randomUUID();
  await client.connect();
  try {
    await client.set(key, JSON.stringify(['temperature']), { EX: 30 });
    return { measurements: await client.lRange(key, 0, 9) };
  } finally {
    try { await client.del(key); } catch {}
    try { await client.quit(); } catch {}
  }
});

app.register(staticFiles, { root: path.join(__dirname, 'public') });
app.listen({ host: '0.0.0.0', port: Number(process.env.PORT || 8000) }).catch(error => {
  console.error(error);
  process.exitCode = 1;
});
