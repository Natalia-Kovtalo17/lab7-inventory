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

## API

Усі помилки мають однаковий формат (`Content-Type: application/json`):

```json
{ "error": { "status": 404, "message": "Річ не знайдено" } }
```

Об'єкт речі (`Item`):

| Поле | Тип | Хто задає | Опис |
|---|---|---|---|
| id | integer | сервер | унікальний ідентифікатор, змінити не можна |
| name | string | клієнт | назва, обов'язкова, не порожня, до 255 символів |
| description | string | клієнт | опис, необов'язковий |
| photo_url | string або null | сервер | `/items/{id}/photo`, або `null`, якщо фото немає |
| created_at | string (ISO 8601) | сервер | час створення, змінити не можна |

### Операції

| Дія | Метод і шлях | Тіло запиту (Content-Type) | Успішна відповідь | Помилки |
|---|---|---|---|---|
| Форма реєстрації | GET /forms/register | — | 200 `text/html` | 405 |
| Форма пошуку | GET /forms/search | — | 200 `text/html` | 405 |
| Зареєструвати річ | POST /items | `multipart/form-data`: `name` (обов'язкове), `description`, `photo` (файл, необов'язковий) | 201 `application/json` (Item), заголовок `Location: /items/{id}` | 400 (немає назви; файл не зображення або більший за 5 МБ), 405 |
| Список речей | GET /items | — | 200 `application/json` (масив Item) | 405 |
| Одна річ | GET /items/{id} | — | 200 `application/json` (Item) | 400 (id не число), 404, 405 |
| Змінити назву/опис | PATCH /items/{id} | `application/json`: `name`, `description` (хоча б одне з них) | 200 `application/json` (Item) | 400 (порожнє тіло; порожня назва), 404, 405 |
| Отримати фото | GET /items/{id}/photo | — | 200 `image/jpeg`, `image/png`, `image/gif` або `image/webp` (`Content-Disposition: inline`) | 400 (id не число), 404 (речі або фото немає), 405 |
| Замінити фото | PUT /items/{id}/photo | `multipart/form-data`: `photo` (файл, обов'язковий) | 200 `application/json` (Item) | 400 (немає файлу; не зображення; більше 5 МБ), 404, 405 |
| Видалити річ | DELETE /items/{id} | — | 204, без тіла | 400 (id не число), 404, 405 |
| Пошук за id (форма) | GET /search?id={id}&photo=on | query-параметри: `id` (обов'язковий), `photo` (прапорець: якщо є, у відповіді буде `photo_url`) | 200 `application/json` (Item, `photo_url` лише з прапорцем) | 400 (немає id або не число), 404, 405 |

Для будь-якого існуючого шляху з непідтримуваним методом сервер повертає
`405 Method Not Allowed` із заголовком `Allow` (перелік дозволених методів).
Для неіснуючого шляху повертається `404`.
Документація Swagger UI: `GET /api-docs`.