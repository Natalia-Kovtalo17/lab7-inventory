const express = require('express');
const { HttpError } = require('./errors');

function createApp({ pool, photosDir }) {
  const app = express();

  app.locals.pool = pool;
  app.locals.photosDir = photosDir;

  // Розбір тіла запиту: JSON і дані форм без файлів.
  // Для multipart/form-data (файли) використаємо multer у самих маршрутах.
  app.use(express.json());
  app.use(express.urlencoded({ extended: false }));

  // Тут пізніше з'являться маршрути.

  // Неіснуючий шлях
  app.use((req, res, next) => {
    next(new HttpError(404, 'Ресурс не знайдено'));
  });

  // Єдина обробка помилок: завжди однаковий JSON
  app.use((err, req, res, next) => {
    let status = err.status || 500;
    let message = err.message;

    if (err.type === 'entity.parse.failed') {
      status = 400;
      message = 'Некоректний JSON у тілі запиту';
    }

    if (status >= 500) {
      console.error(err);
      status = 500;
      message = 'Внутрішня помилка сервера';
    }

    res.status(status).json({ error: { status, message } });
  });

  return app;
}

module.exports = { createApp };