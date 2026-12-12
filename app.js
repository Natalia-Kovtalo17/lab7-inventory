const express = require('express');
const fs = require('fs');
const path = require('path');
const swaggerUi = require('swagger-ui-express');
const YAML = require('yaml');
const { HttpError } = require('./errors');
const itemsRouter = require('./routes/items');
const formsRouter = require('./routes/forms');
const searchRouter = require('./routes/search');

function createApp({ pool, photosDir }) {
  const app = express();

  app.disable('x-powered-by');

  app.locals.pool = pool;
  app.locals.photosDir = photosDir;

  // Розбір тіла запиту: JSON і дані форм без файлів.
  // Для multipart/form-data (файли) використовується multer у самих маршрутах.
  app.use(express.json());
  app.use(express.urlencoded({ extended: false }));

  // Swagger UI читає опис API з openapi.yaml
  const openapi = YAML.parse(fs.readFileSync(path.join(__dirname, 'openapi.yaml'), 'utf8'));
  app.use('/api-docs', swaggerUi.serve, swaggerUi.setup(openapi));

  app.use('/items', itemsRouter);
  app.use('/forms', formsRouter);
  app.use('/search', searchRouter);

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

    if (err.name === 'MulterError') {
      status = 400;
      message =
        err.code === 'LIMIT_FILE_SIZE'
          ? 'Файл завеликий (максимум 5 МБ)'
          : 'Некоректні дані форми';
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