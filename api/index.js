import { fileURLToPath } from 'node:url';
import express from 'express';
import mysql from 'mysql2/promise';

const app = express();
const measurements = [{ id: 'temperature', label: '온도' }];

app.post('/api/errors/:kind', async (request, response) => {
  const { kind } = request.params;
  if (kind === 'server') {
    const measurement = measurements.find(item => item.id === request.query.metric);
    return response.json({ label: measurement.label });
  }
  if (kind !== 'database') return response.status(404).json({ error: 'Unknown action' });

  const connectionString = process.env.DATABASE_URL || process.env.MYSQL_URL;
  if (!connectionString) return response.status(503).json({ error: 'Database connection is not configured' });
  const connection = await mysql.createConnection(connectionString);
  try {
    const [rows] = await connection.execute('SELECT COUNT(*) AS total FROM measurments');
    return response.json(rows[0]);
  } finally {
    await connection.end();
  }
});

app.use(express.static(fileURLToPath(new URL('../dist/', import.meta.url))));
app.listen(Number(process.env.PORT || 8000), '0.0.0.0');
