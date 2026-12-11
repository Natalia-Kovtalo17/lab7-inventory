const express = require('express');
const fs = require('fs');
const { upload } = require('../upload');
const { HttpError } = require('../errors');
const { methodNotAllowed } = require('../methodNotAllowed');

const router = express.Router();

// Перетворює рядок з бази на об'єкт для відповіді
function toItem(row) {
  return {
    id: row.id,
    name: row.name,
    description: row.description,
    photo_url: row.photo_filename ? `/items/${row.id}/photo` : null,
    created_at: row.created_at,
  };
}

// Видаляє файл, який multer уже зберіг, якщо річ не вдалося створити
async function removeFile(file) {
  if (file) {
    await fs.promises.unlink(file.path).catch(() => {});
  }
}

// Реєстрація нової речі
router.post('/', upload.single('photo'), async (req, res) => {
  const pool = req.app.locals.pool;
  const body = req.body || {};

  const name = typeof body.name === 'string' ? body.name.trim() : '';
  const description = typeof body.description === 'string' ? body.description : '';

  if (!name || name.length > 255) {
    await removeFile(req.file);
    throw new HttpError(400, 'Назва обов\'язкова (до 255 символів)');
  }

  let result;
  try {
    result = await pool.query(
      `INSERT INTO items (name, description, photo_filename, photo_mimetype)
       VALUES ($1, $2, $3, $4)
       RETURNING *`,
      [name, description, req.file ? req.file.filename : null, req.file ? req.file.mimetype : null]
    );
  } catch (err) {
    await removeFile(req.file);
    throw err;
  }

  const item = toItem(result.rows[0]);
  res.status(201).location(`/items/${item.id}`).json(item);
});
// Список усіх речей
router.get('/', async (req, res) => {
  const pool = req.app.locals.pool;
  const result = await pool.query('SELECT * FROM items ORDER BY id');
  res.json(result.rows.map(toItem));
});

// Усі інші методи для /items: 405 з переліком дозволених
router.all('/', methodNotAllowed(['GET', 'POST']));
module.exports = router;