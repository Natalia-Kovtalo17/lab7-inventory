const express = require('express');
const { HttpError } = require('../errors');
const { methodNotAllowed } = require('../methodNotAllowed');
const { toItem, parseId } = require('../helpers');

const router = express.Router();

// Пошук речі за id (дані з форми пошуку в query-рядку).
// Прапорець photo: увімкнений чекбокс браузер надсилає як photo=on,
// вимкнений не надсилає зовсім.
router
  .route('/')
  .get(async (req, res) => {
    const pool = req.app.locals.pool;

    const rawId = req.query.id;
    if (typeof rawId !== 'string' || rawId.trim() === '') {
      throw new HttpError(400, 'Передайте ідентифікатор у параметрі id');
    }
    const id = parseId(rawId.trim());

    const withPhoto = ['on', 'true', '1'].includes(String(req.query.photo));

    const result = await pool.query('SELECT * FROM items WHERE id = $1', [id]);
    if (result.rowCount === 0) {
      throw new HttpError(404, 'Річ не знайдено');
    }

    const item = toItem(result.rows[0]);
    if (!withPhoto) {
      delete item.photo_url;
    }
    res.json(item);
  })
  .all(methodNotAllowed(['GET']));

module.exports = router;