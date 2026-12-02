'use strict';

const path = require('node:path');
const { Client } = require('pg');
const express = require('express');
const app = express();
const measurements = [{ id: 'temperature', label: '온도' }];

app.post('/api/errors/:kind', async (request, response) => {
  const { kind } = request.params;
  if (kind === 'server') {
    const measurement = measurements.find(item => item.id === request.query.metric);
    return response.json({ label: measurement.label });
  }
  if (kind !== 'database') return response.status(404).json({ error: 'Unknown action' });

  const connectionString = process.env.DATABASE_URL || process.env.POSTGRES_URL;
  if (!connectionString) return response.status(503).json({ error: 'Database connection is not configured' });
  const client = new Client({ connectionString, connectionTimeoutMillis: 5000 });
  await client.connect();
  try {
    const { rows } = await client.query('SELECT COUNT(*) AS total FROM measurments');
    return response.json(rows[0]);
  } finally {
    await client.end();
  }
});

app.use(express.static(path.join(__dirname, '..', 'frontend', 'dist')));
app.get('/', (_request, response) => {
  response.status(503).type('text').send('Build the frontend with npm run build, or start its Vite dev server.');
});
app.listen(Number(process.env.PORT || 8000), '0.0.0.0');
