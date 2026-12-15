# ПР13 — PostgreSQL, транзакции и интеграционные тесты

Студент: Саргсян Давид Марзпетуниевич  Группа: ЭФБО-13-25

## Что реализовано
REST API списка задач (Node.js, Express) с хранением в PostgreSQL.

- **Транзакции.** `createTaskWithLog` (`src/store.js`) в одной транзакции (`BEGIN`/`COMMIT`/`ROLLBACK`)
  создаёт задачу и запись в журнал `task_logs`. Если вторая операция падает (например, из-за `CHECK`-ограничения),
  откатывается и вставка задачи. SQL-примеры: `sql/transaction.sql`; демонстрация: `npm run demo:rollback`.
- **Схема БД** (`sql/init.sql`): `tasks (id, title, priority, created_at)`, `task_logs (id, task_id, action, created_at)`
  с ограничениями `CHECK` и внешним ключом `ON DELETE CASCADE`.
- **Интеграционные тесты** (`tests/`): работают с реальной PostgreSQL.
  `api.test.js` отправляет HTTP-запрос (Supertest) и проверяет фактические данные в таблицах;
  `postgres.test.js` проверяет COMMIT и ROLLBACK на уровне хранилища.

Основа ПР13 — транзакции (`store.js`, `transaction.sql`) и тесты (`tests/`). Модули `health.js` и `logger.js`
присутствуют в коде приложения; их назначение, а также Docker и CI разобраны в ПР14.

## API
| Метод и путь | Описание |
|---|---|
| `GET /api/tasks` | Список задач |
| `POST /api/tasks` | Создание задачи (`title`, `priority`) вместе с записью в журнал, одной транзакцией |
| `GET /api/health` | Проверка состояния сервиса (подробно разбирается в ПР14) |

## Структура
```
src/      app.js, server.js, db.js, store.js, task-service.js, health.js, logger.js
sql/      init.sql, transaction.sql
tests/    api.test.js, postgres.test.js
scripts/  demo-rollback.js
```

## Запуск
Нужны Node.js 20+ и PostgreSQL. Самый простой способ получить базу — контейнер (подробнее Docker разобран в ПР14):
```
docker run -d --name pr13-db -e POSTGRES_USER=app -e POSTGRES_PASSWORD=app -e POSTGRES_DB=tasksdb \
  -p 5432:5432 -v "$(pwd)/sql/init.sql:/docker-entrypoint-initdb.d/init.sql:ro" postgres:16-alpine

npm install
npm run demo:rollback
npm run test:integration
```
Адрес БД задаётся переменной `DATABASE_URL` (по умолчанию `postgres://app:app@localhost:5432/tasksdb`).
Остановка базы: `docker rm -f pr13-db`.
