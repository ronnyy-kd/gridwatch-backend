const express = require('express');
const pool = require('../db');

const router = express.Router();

// GET /api/advisories  (public: official safety advisories)
router.get('/', async (_req, res) => {
  const { rows } = await pool.query(
    `SELECT a.id, a.title, a.body, a.created_at, a.updated_at, u.name AS published_by
     FROM advisories a LEFT JOIN users u ON u.id = a.admin_id
     ORDER BY a.updated_at DESC`);
  res.json(rows);
});

module.exports = router;
