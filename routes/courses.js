const express = require('express');
const { getDB } = require('../db/database');
const { authenticateToken, requireAdmin } = require('../middleware/auth');

const router = express.Router();

function sanitize(str) {
  return String(str).trim().replace(/[<>"']/g, '');
}

// ── GET /api/courses  (público) ─────────────────────────────────────────────
router.get('/', (req, res) => {
  const db = getDB();
  const { category, level, search } = req.query;

  let query = `
    SELECT c.*, cat.name AS category_name
    FROM courses c
    JOIN categories cat ON c.category_id = cat.id
    WHERE 1=1
  `;
  const params = [];

  if (category) {
    query += ' AND cat.name = ?';
    params.push(sanitize(category));
  }
  if (level) {
    query += ' AND c.level = ?';
    params.push(sanitize(level));
  }
  if (search) {
    query += ' AND (c.title LIKE ? OR c.description LIKE ? OR c.instructor LIKE ?)';
    const term = `%${sanitize(search)}%`;
    params.push(term, term, term);
  }

  query += ' ORDER BY c.created_at DESC';

  const courses = db.prepare(query).all(...params);
  res.json({ courses, total: courses.length });
});

// ── GET /api/courses/categories (público) ───────────────────────────────────
router.get('/categories', (req, res) => {
  const db = getDB();
  const categories = db.prepare('SELECT * FROM categories ORDER BY name').all();
  res.json({ categories });
});

// ── GET /api/courses/:id (público) ──────────────────────────────────────────
router.get('/:id', (req, res) => {
  const db = getDB();
  const course = db
    .prepare(`
      SELECT c.*, cat.name AS category_name
      FROM courses c
      JOIN categories cat ON c.category_id = cat.id
      WHERE c.id = ?
    `)
    .get(req.params.id);

  if (!course) return res.status(404).json({ error: 'Curso no encontrado.' });
  res.json({ course });
});

// ── POST /api/courses  (solo admin) ─────────────────────────────────────────
router.post('/', authenticateToken, requireAdmin, (req, res) => {
  let { title, description, instructor, duration, level, category_id, image_url, price } = req.body;

  if (!title || !description || !instructor || !duration || !level || !category_id) {
    return res.status(400).json({ error: 'Todos los campos obligatorios deben enviarse.' });
  }

  const validLevels = ['Básico', 'Intermedio', 'Avanzado'];
  if (!validLevels.includes(level)) {
    return res.status(400).json({ error: 'Nivel inválido.' });
  }

  title = sanitize(title);
  description = sanitize(description);
  instructor = sanitize(instructor);
  duration = sanitize(duration);

  const db = getDB();
  const result = db
    .prepare(`
      INSERT INTO courses (title, description, instructor, duration, level, category_id, image_url, price)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?)
    `)
    .run(title, description, instructor, duration, level, category_id, image_url || '', price || 0);

  res.status(201).json({
    message: 'Curso creado exitosamente.',
    id: result.lastInsertRowid,
  });
});

// ── PUT /api/courses/:id  (solo admin) ──────────────────────────────────────
router.put('/:id', authenticateToken, requireAdmin, (req, res) => {
  const db = getDB();
  const course = db.prepare('SELECT id FROM courses WHERE id = ?').get(req.params.id);
  if (!course) return res.status(404).json({ error: 'Curso no encontrado.' });

  let { title, description, instructor, duration, level, category_id, image_url, price } = req.body;

  title = sanitize(title);
  description = sanitize(description);
  instructor = sanitize(instructor);
  duration = sanitize(duration);

  db.prepare(`
    UPDATE courses SET title=?, description=?, instructor=?, duration=?, level=?,
    category_id=?, image_url=?, price=? WHERE id=?
  `).run(title, description, instructor, duration, level, category_id, image_url || '', price || 0, req.params.id);

  res.json({ message: 'Curso actualizado correctamente.' });
});

// ── DELETE /api/courses/:id  (solo admin) ───────────────────────────────────
router.delete('/:id', authenticateToken, requireAdmin, (req, res) => {
  const db = getDB();
  const result = db.prepare('DELETE FROM courses WHERE id = ?').run(req.params.id);
  if (result.changes === 0) return res.status(404).json({ error: 'Curso no encontrado.' });
  res.json({ message: 'Curso eliminado correctamente.' });
});

// ── POST /api/courses/:id/enroll  (autenticado) ──────────────────────────────
router.post('/:id/enroll', authenticateToken, (req, res) => {
  const db = getDB();
  const course = db.prepare('SELECT id FROM courses WHERE id = ?').get(req.params.id);
  if (!course) return res.status(404).json({ error: 'Curso no encontrado.' });

  try {
    db.prepare('INSERT INTO enrollments (user_id, course_id) VALUES (?, ?)').run(
      req.user.id,
      req.params.id
    );
    res.json({ message: '¡Inscripción exitosa!' });
  } catch (err) {
    if (err.message.includes('UNIQUE')) {
      return res.status(409).json({ error: 'Ya estás inscrito en este curso.' });
    }
    throw err;
  }
});

// ── GET /api/courses/my/enrollments  (autenticado) ───────────────────────────
router.get('/my/enrollments', authenticateToken, (req, res) => {
  const db = getDB();
  const courses = db
    .prepare(`
      SELECT c.*, cat.name AS category_name, e.enrolled_at
      FROM enrollments e
      JOIN courses c ON e.course_id = c.id
      JOIN categories cat ON c.category_id = cat.id
      WHERE e.user_id = ?
      ORDER BY e.enrolled_at DESC
    `)
    .all(req.user.id);

  res.json({ courses });
});

module.exports = router;
