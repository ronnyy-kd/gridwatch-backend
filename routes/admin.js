const express = require('express');
const pool = require('../db');
const { requireAuth, requireAdmin } = require('../middleware/auth');

const router = express.Router();
router.use(requireAuth, requireAdmin); // every route below is admin-only

// GET /api/admin/metrics
router.get('/metrics', async (_req, res) => {
  try {
    const [reports, users, areas, advisories] = await Promise.all([
      pool.query('SELECT COUNT(*)::int AS n FROM reports'),
      pool.query('SELECT COUNT(*)::int AS n FROM users'),
      // an area counts as "active outage" if its latest report in the last 24h is an Outage
      pool.query(`
        SELECT COUNT(*)::int AS n FROM (
          SELECT DISTINCT ON (LOWER(area)) LOWER(area) AS a, status
          FROM reports WHERE created_at > NOW() - INTERVAL '24 hours'
          ORDER BY LOWER(area), created_at DESC
        ) latest WHERE status = 'Outage'`),
      pool.query('SELECT COUNT(*)::int AS n FROM advisories'),
    ]);
    res.json({
      total_reports: reports.rows[0].n,
      registered_users: users.rows[0].n,
      active_outage_areas: areas.rows[0].n,
      advisories_published: advisories.rows[0].n,
    });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Could not load metrics.' });
  }
});

// PATCH /api/admin/reports/:id/verify  (toggle verified)
router.patch('/reports/:id/verify', async (req, res) => {
  const { rows } = await pool.query(
    'UPDATE reports SET verified = NOT verified WHERE id = $1 RETURNING id, verified',
    [parseInt(req.params.id, 10)]);
  if (!rows[0]) return res.status(404).json({ error: 'Report not found.' });
  res.json(rows[0]);
});

// DELETE /api/admin/reports/:id  (remove false/spam report)
router.delete('/reports/:id', async (req, res) => {
  const { rowCount } = await pool.query('DELETE FROM reports WHERE id = $1', [parseInt(req.params.id, 10)]);
  if (!rowCount) return res.status(404).json({ error: 'Report not found.' });
  res.json({ ok: true });
});

// POST /api/admin/advisories
router.post('/advisories', async (req, res) => {
  const { title, body } = req.body;
  if (!title?.trim() || !body?.trim()) return res.status(400).json({ error: 'Title and body are required.' });
  const { rows } = await pool.query(
    'INSERT INTO advisories (admin_id, title, body) VALUES ($1,$2,$3) RETURNING *',
    [req.user.id, title.trim(), body.trim()]);
  res.status(201).json(rows[0]);
});

// PUT /api/admin/advisories/:id
router.put('/advisories/:id', async (req, res) => {
  const { title, body } = req.body;
  if (!title?.trim() || !body?.trim()) return res.status(400).json({ error: 'Title and body are required.' });
  const { rows } = await pool.query(
    'UPDATE advisories SET title=$1, body=$2, updated_at=NOW() WHERE id=$3 RETURNING *',
    [title.trim(), body.trim(), parseInt(req.params.id, 10)]);
  if (!rows[0]) return res.status(404).json({ error: 'Advisory not found.' });
  res.json(rows[0]);
});

// DELETE /api/admin/advisories/:id
router.delete('/advisories/:id', async (req, res) => {
  const { rowCount } = await pool.query('DELETE FROM advisories WHERE id=$1', [parseInt(req.params.id, 10)]);
  if (!rowCount) return res.status(404).json({ error: 'Advisory not found.' });
  res.json({ ok: true });
});

// Tips management (admin can add/edit/delete guides too)
router.post('/tips', async (req, res) => {
  const { title, category, content } = req.body;
  if (!title?.trim() || !category?.trim() || !content?.trim()) {
    return res.status(400).json({ error: 'Title, category and content are required.' });
  }
  const { rows } = await pool.query(
    'INSERT INTO tips (title, category, content) VALUES ($1,$2,$3) RETURNING *',
    [title.trim(), category.trim(), content.trim()]);
  res.status(201).json(rows[0]);
});

router.put('/tips/:id', async (req, res) => {
  const { title, category, content } = req.body;
  const { rows } = await pool.query(
    'UPDATE tips SET title=$1, category=$2, content=$3 WHERE id=$4 RETURNING *',
    [title, category, content, parseInt(req.params.id, 10)]);
  if (!rows[0]) return res.status(404).json({ error: 'Tip not found.' });
  res.json(rows[0]);
});

router.delete('/tips/:id', async (req, res) => {
  const { rowCount } = await pool.query('DELETE FROM tips WHERE id=$1', [parseInt(req.params.id, 10)]);
  if (!rowCount) return res.status(404).json({ error: 'Tip not found.' });
  res.json({ ok: true });
});

module.exports = router;
