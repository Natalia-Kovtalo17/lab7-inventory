const fs = require('fs');
const path = require('path');
const { HttpError } = require('./errors');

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

// Перевіряє, що id є цілим додатним числом, яке вміщається в тип integer
function parseId(value) {
  const id = Number(value);
  if (!/^\d+$/.test(value) || id > 2147483647) {
    throw new HttpError(400, 'Ідентифікатор має бути цілим додатним числом');
  }
  return id;
}

// Видаляє файл, який multer уже зберіг (якщо операція не вдалася)
async function removeFile(file) {
  if (file) {
    await fs.promises.unlink(file.path).catch(() => {});
  }
}

// Видаляє файл фото за його іменем у директорії фото
async function removePhoto(photosDir, filename) {
  if (filename) {
    await fs.promises.unlink(path.resolve(photosDir, filename)).catch(() => {});
  }
}

module.exports = { toItem, parseId, removeFile, removePhoto };