const express = require('express');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const pool = require('../db');
const { requireAuth } = require('../middleware/auth');

const router = express.Router();
const BACKUPS = ['inverter', 'solar', 'power bank', 'generator', 'none'];

const publicUser = (u) => ({
  id: u.id, name: u.name, email: u.email, role: u.role,
  city: u.city, neighborhood: u.neighborhood, backup_setup: u.backup_setup,
});

const makeToken = (u) =>
  jwt.sign({ id: u.id, role: u.role }, process.env.JWT_SECRET, { expiresIn: '7d' });

// POST /api/auth/register
router.post('/register', async (req, res) => {
  try {
    const { name, email, password, city, neighborhood, backup_setup } = req.body;
    if (!name || !email || !password) {
      return res.status(400).json({ error: 'Name, email and password are required.' });
    }
    if (password.length < 6) {
      return res.status(400).json({ error: 'Password must be at least 6 characters.' });
    }
    const backup = BACKUPS.includes(backup_setup) ? backup_setup : 'none';

    const exists = await pool.query('SELECT 1 FROM users WHERE email = $1', [email.toLowerCase()]);
    if (exists.rowCount) return res.status(409).json({ error: 'Email already registered.' });

    const hash = await bcrypt.hash(password, 10);
    const { rows } = await pool.query(
      `INSERT INTO users (name, email, password_hash, city, neighborhood, backup_setup)
       VALUES ($1,$2,$3,$4,$5,$6) RETURNING *`,
      [name.trim(), email.toLowerCase().trim(), hash, city || null, neighborhood || null, backup]
    );
    res.status(201).json({ token: makeToken(rows[0]), user: publicUser(rows[0]) });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Registration failed.' });
  }
});

// POST /api/auth/login
router.post('/login', async (req, res) => {
  try {
    const { email, password } = req.body;
    if (!email || !password) return res.status(400).json({ error: 'Email and password are required.' });

    const { rows } = await pool.query('SELECT * FROM users WHERE email = $1', [email.toLowerCase().trim()]);
    const user = rows[0];
    if (!user || !(await bcrypt.compare(password, user.password_hash))) {
      return res.status(401).json({ error: 'Invalid email or password.' });
    }
    res.json({ token: makeToken(user), user: publicUser(user) });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Login failed.' });
  }
});

// GET /api/auth/me
router.get('/me', requireAuth, async (req, res) => {
  const { rows } = await pool.query('SELECT * FROM users WHERE id = $1', [req.user.id]);
  if (!rows[0]) return res.status(404).json({ error: 'User not found.' });
  res.json(publicUser(rows[0]));
});

// PUT /api/auth/me  (edit profile)
router.put('/me', requireAuth, async (req, res) => {
  try {
    const { name, city, neighborhood, backup_setup, password } = req.body;
    if (backup_setup && !BACKUPS.includes(backup_setup)) {
      return res.status(400).json({ error: 'Invalid backup setup.' });
    }
    if (name !== undefined && !name.trim()) {
      return res.status(400).json({ error: 'Name cannot be empty.' });
    }
    let hash = null;
    if (password) {
      if (password.length < 6) return res.status(400).json({ error: 'Password must be at least 6 characters.' });
      hash = await bcrypt.hash(password, 10);
    }
    const { rows } = await pool.query(
      `UPDATE users SET
         name = COALESCE($1, name),
         city = COALESCE($2, city),
         neighborhood = COALESCE($3, neighborhood),
         backup_setup = COALESCE($4, backup_setup),
         password_hash = COALESCE($5, password_hash)
       WHERE id = $6 RETURNING *`,
      [name?.trim() || null, city ?? null, neighborhood ?? null, backup_setup || null, hash, req.user.id]
    );
    res.json(publicUser(rows[0]));
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Could not update profile.' });
  }
});

module.exports = router;
