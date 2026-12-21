const express = require('express');
const pool = require('../db');
const { requireAuth, optionalAuth } = require('../middleware/auth');

const router = express.Router();
const STATUSES = ['Power On', 'Outage', 'Low Voltage'];

// recency -> interval (whitelisted, never concatenated from user input)
const RECENCY = { '1h': '1 hour', '6h': '6 hours', '24h': '24 hours', '7d': '7 days' };

// GET /api/reports?area=&status=&recency=&q=
router.get('/', optionalAuth, async (req, res) => {
  try {
    const { area, status, recency, q } = req.query;
    const where = [];
    const params = [];

    if (area) { params.push(`%${area.toLowerCase()}%`); where.push(`LOWER(r.area) LIKE $${params.length}`); }
    if (status && STATUSES.includes(status)) { params.push(status); where.push(`r.status = $${params.length}`); }
    if (recency && RECENCY[recency]) where.push(`r.created_at > NOW() - INTERVAL '${RECENCY[recency]}'`);
    if (q) {
      params.push(`%${q.toLowerCase()}%`);
      where.push(`(LOWER(r.notes) LIKE $${params.length} OR LOWER(r.area) LIKE $${params.length})`);
    }

    params.push(req.user?.id || 0);
    const meIdx = params.length;

    const sql = `
      SELECT r.id, r.area, r.status, r.duration, r.notes, r.verified, r.created_at,
             u.name AS reporter,
             (SELECT COUNT(*)::int FROM confirmations c WHERE c.report_id = r.id) AS confirmations,
             EXISTS (SELECT 1 FROM confirmations c WHERE c.report_id = r.id AND c.user_id = $${meIdx}) AS confirmed_by_me
      FROM reports r JOIN users u ON u.id = r.user_id
      ${where.length ? 'WHERE ' + where.join(' AND ') : ''}
      ORDER BY r.created_at DESC
      LIMIT 100`;
    const { rows } = await pool.query(sql, params);
    res.json(rows);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Could not load reports.' });
  }
});

// GET /api/reports/summary?area=East Legon   (summary of recent reports for an area, last 24h)
router.get('/summary', async (req, res) => {
  try {
    const { area } = req.query;
    if (!area) return res.status(400).json({ error: 'Area is required.' });
    const { rows } = await pool.query(
      `SELECT status, COUNT(*)::int AS count, MAX(created_at) AS latest
       FROM reports
       WHERE LOWER(area) LIKE $1 AND created_at > NOW() - INTERVAL '24 hours'
       GROUP BY status`, [`%${area.toLowerCase()}%`]);

    const latest = await pool.query(
      `SELECT status, created_at FROM reports
       WHERE LOWER(area) LIKE $1 ORDER BY created_at DESC LIMIT 1`, [`%${area.toLowerCase()}%`]);

    const total = rows.reduce((s, r) => s + r.count, 0);
    res.json({
      area,
      total_last_24h: total,
      breakdown: rows,
      current_status: latest.rows[0]?.status || 'No reports yet',
      last_report_at: latest.rows[0]?.created_at || null,
    });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Could not load summary.' });
  }
});

// POST /api/reports
router.post('/', requireAuth, async (req, res) => {
  try {
    const { area, status, duration, notes } = req.body;
    if (!area || !area.trim()) return res.status(400).json({ error: 'Area is required.' });
    if (!STATUSES.includes(status)) return res.status(400).json({ error: 'Invalid status.' });

    const { rows } = await pool.query(
      `INSERT INTO reports (user_id, area, status, duration, notes)
       VALUES ($1,$2,$3,$4,$5) RETURNING *`,
      [req.user.id, area.trim(), status, duration?.trim() || null, notes?.trim() || null]
    );
    res.status(201).json(rows[0]);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Could not post report.' });
  }
});

// POST /api/reports/:id/confirm  (toggle upvote)
router.post('/:id/confirm', requireAuth, async (req, res) => {
  try {
    const id = parseInt(req.params.id, 10);
    const exists = await pool.query('SELECT user_id FROM reports WHERE id = $1', [id]);
    if (!exists.rowCount) return res.status(404).json({ error: 'Report not found.' });
    if (exists.rows[0].user_id === req.user.id) {
      return res.status(400).json({ error: "You can't confirm your own report." });
    }
    const del = await pool.query('DELETE FROM confirmations WHERE report_id=$1 AND user_id=$2', [id, req.user.id]);
    let confirmed = false;
    if (!del.rowCount) {
      await pool.query('INSERT INTO confirmations (report_id, user_id) VALUES ($1,$2)', [id, req.user.id]);
      confirmed = true;
    }
    const count = await pool.query('SELECT COUNT(*)::int AS n FROM confirmations WHERE report_id=$1', [id]);
    res.json({ confirmed, confirmations: count.rows[0].n });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Could not confirm report.' });
  }
});

// DELETE /api/reports/:id  (owner can delete their own report)
router.delete('/:id', requireAuth, async (req, res) => {
  const id = parseInt(req.params.id, 10);
  const { rowCount } = await pool.query('DELETE FROM reports WHERE id=$1 AND user_id=$2', [id, req.user.id]);
  if (!rowCount) return res.status(404).json({ error: 'Report not found or not yours.' });
  res.json({ ok: true });
});

module.exports = router;
