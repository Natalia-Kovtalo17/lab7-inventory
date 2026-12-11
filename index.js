require('dotenv').config();

const { Command } = require('commander');
const fs = require('fs');
const { createApp } = require('./app');
const { Pool } = require('pg');

const program = new Command();

program
  .requiredOption('-h, --host <address>', 'адреса сервера')
  .requiredOption('-p, --port <number>', 'порт сервера')
  .requiredOption('-c, --photos <path>', 'директорія для фото');

program.helpOption('--help', 'показати довідку');
program.parse();

const { host, port, photos } = program.opts();

fs.mkdirSync(photos, { recursive: true });

const pool = new Pool({
  host: process.env.DB_HOST,
  port: process.env.DB_PORT,
  user: process.env.POSTGRES_USER,
  password: process.env.POSTGRES_PASSWORD,
  database: process.env.POSTGRES_DB,
});

const app = createApp({ pool, photosDir: photos });

pool
  .query('SELECT 1')
  .then(() => console.log('Підключення до бази даних успішне'))
  .catch((err) => {
    console.error('Не вдалося підключитися до бази даних:', err.message);
    process.exit(1);
  });

app.listen(port, host, () => {
  console.log(`Сервер працює на http://${host}:${port}`);
  console.log(`Директорія для фото: ${photos}`);
});