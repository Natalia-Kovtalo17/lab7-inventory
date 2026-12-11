const express = require('express');
const fs = require('fs');
const { upload } = require('../upload');
const { HttpError } = require('../errors');
const { methodNotAllowed } = require('../methodNotAllowed');
const path = require('path');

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

// Перевіряє, що id у шляху є цілим додатним числом
function parseId(value) {
  const id = Number(value);
  if (!/^\d+$/.test(value) || id > 2147483647) {
    throw new HttpError(400, 'Ідентифікатор має бути цілим додатним числом');
  }
  return id;
}

// Інформація про одну річ
router.get('/:id', async (req, res) => {
  const pool = req.app.locals.pool;
  const id = parseId(req.params.id);

  const result = await pool.query('SELECT * FROM items WHERE id = $1', [id]);
  if (result.rowCount === 0) {
    throw new HttpError(404, 'Річ не знайдено');
  }

  res.json(toItem(result.rows[0]));
});

// Зміна назви та/або опису речі
router.patch('/:id', async (req, res) => {
  const pool = req.app.locals.pool;
  const id = parseId(req.params.id);
  const body = req.body;

  if (!body || typeof body !== 'object' || Array.isArray(body)) {
    throw new HttpError(400, 'Тіло запиту має бути JSON-об\'єктом');
  }

  const hasName = 'name' in body;
  const hasDescription = 'description' in body;

  if (!hasName && !hasDescription) {
    throw new HttpError(400, 'Передайте name і/або description');
  }

  let name = null;
  let description = null;

  if (hasName) {
    if (typeof body.name !== 'string' || !body.name.trim() || body.name.trim().length > 255) {
      throw new HttpError(400, 'Назва має бути непорожнім рядком (до 255 символів)');
    }
    name = body.name.trim();
  }

  if (hasDescription) {
    if (typeof body.description !== 'string') {
      throw new HttpError(400, 'Опис має бути рядком');
    }
    description = body.description;
  }

  // COALESCE залишає старе значення, якщо поле не передано (NULL)
  const result = await pool.query(
    `UPDATE items
     SET name = COALESCE($1, name),
         description = COALESCE($2, description)
     WHERE id = $3
     RETURNING *`,
    [name, description, id]
  );

  if (result.rowCount === 0) {
    throw new HttpError(404, 'Річ не знайдено');
  }

  res.json(toItem(result.rows[0]));
});
// Фото речі: віддаємо файл так, щоб браузер показав його як зображення
router.get('/:id/photo', async (req, res, next) => {
  const pool = req.app.locals.pool;
  const id = parseId(req.params.id);

  const result = await pool.query(
    'SELECT photo_filename, photo_mimetype FROM items WHERE id = $1',
    [id]
  );
  if (result.rowCount === 0) {
    throw new HttpError(404, 'Річ не знайдено');
  }

  const { photo_filename, photo_mimetype } = result.rows[0];
  if (!photo_filename) {
    throw new HttpError(404, 'У цієї речі немає фото');
  }

  const filePath = path.resolve(req.app.locals.photosDir, photo_filename);

  res.set('Content-Type', photo_mimetype);
  res.set('Content-Disposition', 'inline');
  res.set('X-Content-Type-Options', 'nosniff');

  res.sendFile(filePath, (err) => {
    if (err) {
      next(err.code === 'ENOENT' ? new HttpError(404, 'Файл фото не знайдено') : err);
    }
  });
});

// Інші методи для /items/:id/photo (список доповнимо, коли додамо PUT)
router.all('/:id/photo', methodNotAllowed(['GET']));
// Інші методи для /items/:id. Список методів доповнюватимемо
// у міру додавання PATCH і DELETE.
router.all('/:id', methodNotAllowed(['GET', 'PATCH']));
module.exports = router;