require('dotenv').config();
const express = require('express');
const cors = require('cors');

const app = express();

const origins = (process.env.FRONTEND_ORIGIN || '*').split(',').map((s) => s.trim());
app.use(cors({ origin: origins.includes('*') ? true : origins }));
app.use(express.json());

app.get('/', (_req, res) => res.json({ name: 'GridWatch GH API', status: 'ok' }));

app.use('/api/auth', require('./routes/auth'));
app.use('/api/reports', require('./routes/reports'));
app.use('/api/tips', require('./routes/tips'));
app.use('/api/advisories', require('./routes/advisories'));
app.use('/api/admin', require('./routes/admin'));

app.use((_req, res) => res.status(404).json({ error: 'Route not found.' }));

const PORT = process.env.PORT || 5000;
if (!process.env.JWT_SECRET) {
  console.error('JWT_SECRET is missing. Copy .env.example to .env and set it.');
  process.exit(1);
}
app.listen(PORT, () => console.log(`GridWatch API running on port ${PORT}`));
