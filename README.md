# Сервіс інвентаризації (Лабораторна робота № 7)

Веб-сервіс обліку речей на Express.js 5 з базою PostgreSQL. Працює в Docker.

## Запуск

1. Склонуйте репозиторій:

   ```bash
   git clone https://github.com/Natalia-Kovtalo17/lab7-inventory.git
   cd lab7-inventory
   ```

2. Створіть файл `.env` за зразком і вкажіть свої значення (особливо пароль):

   ```bash
   cp .env.sample .env
   ```

3. Запустіть сервер і базу даних:

   ```bash
   docker compose up --build
   ```

Сервер буде доступний на http://localhost:3000 (порт задається в `.env`).

## Зупинка

```bash
docker compose down
```

Дані та фото зберігаються в томах Docker і не зникають після `docker compose down`.
Команда `docker compose down --volumes` видаляє і томи, тобто всі дані та фото.

## Розробка

- Сервер запускається через `nodemon`: зміна файлу на диску перезапускає сервер без перезбирання образу.
- Відлагодження: відкрийте `chrome://inspect` у Chrome, натисніть Configure, додайте `localhost:9229`, потім Inspect.