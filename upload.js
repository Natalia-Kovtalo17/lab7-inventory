const multer = require('multer');
const { randomUUID } = require('crypto');
const { HttpError } = require('./errors');

// Дозволені типи і розширення, яке ми самі додаємо до імені файлу
const EXTENSIONS = {
  'image/jpeg': '.jpg',
  'image/png': '.png',
  'image/gif': '.gif',
  'image/webp': '.webp',
};

const storage = multer.diskStorage({
  destination: (req, file, cb) => cb(null, req.app.locals.photosDir),
  // Ім'я файлу формуємо самі, ім'я від клієнта не використовуємо
  filename: (req, file, cb) => cb(null, randomUUID() + EXTENSIONS[file.mimetype]),
});

const upload = multer({
  storage,
  limits: { fileSize: 5 * 1024 * 1024 },
  fileFilter: (req, file, cb) => {
    if (EXTENSIONS[file.mimetype]) {
      cb(null, true);
    } else {
      cb(new HttpError(400, 'Файл має бути зображенням (JPEG, PNG, GIF або WebP)'));
    }
  },
});

module.exports = { upload };