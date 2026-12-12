const express = require('express');
const path = require('path');
const { upload } = require('../upload');
const { HttpError } = require('../errors');
const { methodNotAllowed } = require('../methodNotAllowed');
const { toItem, parseId, removeFile, removePhoto } = require('../helpers');

const router = express.Router();

// ---------- /items ----------

// Реєстрація нової речі (multipart/form-data: name, description, photo)
router.post('/', upload.single('photo'), async (req, res) => {
  const pool = req.app.locals.pool;
  const body = req.body || {};

  const name = typeof body.name === 'string' ? body.name.trim() : '';
  const description = typeof body.description === 'string' ? body.description : '';

  if (!name || name.length > 255) {
    await removeFile(req.file);
    throw new HttpError(400, "Назва обов'язкова (до 255 символів)");
  }

  let result;
  try {
    result = await pool.query(
      `INSERT INTO items (name, description, photo_filename, photo_mimetype)
       VALUES ($1, $2, $3, $4)
       RETURNING *`,
      [
        name,
        description,
        req.file ? req.file.filename : null,
        req.file ? req.file.mimetype : null,
      ]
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

// ---------- /items/:id ----------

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

// Зміна назви та/або опису речі (application/json)
router.patch('/:id', async (req, res) => {
  const pool = req.app.locals.pool;
  const id = parseId(req.params.id);
  const body = req.body;

  if (!body || typeof body !== 'object' || Array.isArray(body)) {
    throw new HttpError(400, "Тіло запиту має бути JSON-об'єктом");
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

// Видалення речі разом із файлом її фото
router.delete('/:id', async (req, res) => {
  const pool = req.app.locals.pool;
  const id = parseId(req.params.id);

  const result = await pool.query(
    'DELETE FROM items WHERE id = $1 RETURNING photo_filename',
    [id]
  );
  if (result.rowCount === 0) {
    throw new HttpError(404, 'Річ не знайдено');
  }

  await removePhoto(req.app.locals.photosDir, result.rows[0].photo_filename);
  res.status(204).end();
});

router.all('/:id', methodNotAllowed(['GET', 'PATCH', 'DELETE']));

// ---------- /items/:id/photo ----------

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

// Заміна фото речі (multipart/form-data: photo)
router.put('/:id/photo', upload.single('photo'), async (req, res) => {
  const pool = req.app.locals.pool;
  let oldFilename = null;
  let row;

  try {
    const id = parseId(req.params.id);

    if (!req.file) {
      throw new HttpError(400, 'Передайте файл зображення у полі photo');
    }

    const current = await pool.query(
      'SELECT photo_filename FROM items WHERE id = $1',
      [id]
    );
    if (current.rowCount === 0) {
      throw new HttpError(404, 'Річ не знайдено');
    }
    oldFilename = current.rows[0].photo_filename;

    const result = await pool.query(
      `UPDATE items
       SET photo_filename = $1, photo_mimetype = $2
       WHERE id = $3
       RETURNING *`,
      [req.file.filename, req.file.mimetype, id]
    );
    row = result.rows[0];
  } catch (err) {
    // multer уже зберіг файл, а річ не оновилась: прибираємо його
    await removeFile(req.file);
    throw err;
  }

  // Старе фото більше не потрібне
  await removePhoto(req.app.locals.photosDir, oldFilename);

  res.json(toItem(row));
});

router.all('/:id/photo', methodNotAllowed(['GET', 'PUT']));

module.exports = router;