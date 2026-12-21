const express = require('express');
const pool = require('../db');
const { requireAuth, optionalAuth } = require('../middleware/auth');

const router = express.Router();

// GET /api/tips?category=&q=&bookmarked=true
router.get('/', optionalAuth, async (req, res) => {
  try {
    const { category, q, bookmarked } = req.query;
    const params = [req.user?.id || 0];
    const where = [];
    if (category) { params.push(category); where.push(`t.category = $${params.length}`); }
    if (q) {
      params.push(`%${q.toLowerCase()}%`);
      where.push(`(LOWER(t.title) LIKE $${params.length} OR LOWER(t.content) LIKE $${params.length})`);
    }
    if (bookmarked === 'true' && req.user) {
      where.push('EXISTS (SELECT 1 FROM bookmarks b WHERE b.tip_id = t.id AND b.user_id = $1)');
    }
    const { rows } = await pool.query(
      `SELECT t.*, EXISTS (SELECT 1 FROM bookmarks b WHERE b.tip_id = t.id AND b.user_id = $1) AS bookmarked
       FROM tips t ${where.length ? 'WHERE ' + where.join(' AND ') : ''}
       ORDER BY t.category, t.title`, params);
    res.json(rows);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Could not load tips.' });
  }
});

// GET /api/tips/categories
router.get('/categories', async (_req, res) => {
  const { rows } = await pool.query('SELECT DISTINCT category FROM tips ORDER BY category');
  res.json(rows.map((r) => r.category));
});

// POST /api/tips/:id/bookmark  (toggle)
router.post('/:id/bookmark', requireAuth, async (req, res) => {
  try {
    const id = parseInt(req.params.id, 10);
    const tip = await pool.query('SELECT 1 FROM tips WHERE id=$1', [id]);
    if (!tip.rowCount) return res.status(404).json({ error: 'Tip not found.' });
    const del = await pool.query('DELETE FROM bookmarks WHERE tip_id=$1 AND user_id=$2', [id, req.user.id]);
    let bookmarked = false;
    if (!del.rowCount) {
      await pool.query('INSERT INTO bookmarks (tip_id, user_id) VALUES ($1,$2)', [id, req.user.id]);
      bookmarked = true;
    }
    res.json({ bookmarked });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Could not update bookmark.' });
  }
});

module.exports = router;
