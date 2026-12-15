> **ПР14** развивает приложение из ПР13 (транзакции и тесты остались прежними) и добавляет контейнеризацию,
> healthcheck, JSON-логирование и CI. Эта папка полностью самодостаточна: `docker compose up --build`.

# ПР14 — Docker, healthcheck, логирование и CI

Дисциплина: Технологии индустриального программирования (3 семестр).
Студент: Саргсян Давид Марзпетуниевич  Группа: ЭФБО-13-25

## Описание проекта

Небольшое REST API для списка задач на Node.js (Express) с хранением данных в PostgreSQL.
На его примере выполнены четыре задания контрольной работы:

1. надёжность данных: SQL-транзакции (`BEGIN / COMMIT / ROLLBACK`);
2. сквозные интеграционные тесты API и базы данных;
3. контейнеризация приложения и базы в Docker (`Dockerfile`, `compose.yaml`);
4. эксплуатационная готовность: healthcheck, JSON-логирование, пайплайн CI (GitHub Actions).

## Технологии

Node.js 20, Express, node-postgres (`pg`), PostgreSQL 16, Jest + Supertest, Docker / Docker Compose, GitHub Actions.

## Структура проекта

| Путь | Назначение |
|---|---|
| `src/app.js` | Express-приложение: маршруты `/api/tasks`, `/api/health`, обработчик ошибок |
| `src/server.js` | Запуск сервера на порту 5505 |
| `src/db.js` | Пул соединений с PostgreSQL (строка подключения из `DATABASE_URL`) |
| `src/store.js` | Работа с БД; метод `createTaskWithLog` выполняет транзакцию |
| `src/task-service.js` | Слой бизнес-логики и валидации (проверка `title`) |
| `src/health.js` | Маршрут проверки здоровья `GET /api/health` |
| `src/logger.js` | JSON-логгер и middleware логирования HTTP-запросов |
| `sql/init.sql` | Схема БД: таблицы `tasks` и `task_logs` с ограничениями |
| `sql/transaction.sql` | SQL-примеры транзакции: успешной (COMMIT) и с откатом (ROLLBACK) |
| `scripts/demo-rollback.js` | Скрипт для демонстрации коммита и отката в консоли |
| `tests/postgres.test.js` | Интеграционные тесты хранилища и транзакций |
| `tests/api.test.js` | Сквозные тесты: HTTP-запрос + проверка таблиц БД |
| `Dockerfile` | Образ приложения |
| `compose.yaml` | Запуск приложения и PostgreSQL одной командой |
| `.dockerignore` | Исключения при сборке образа |
| `.github/workflows/quality.yml` | CI: тесты и сборка образа при каждом push/pull request |

## Схема базы данных

- `tasks (id, title, priority, created_at)`; `priority` ограничен значениями 1–5 (`CHECK`).
- `task_logs (id, task_id → tasks.id, action, created_at)`; `action` допускает только `created`, `updated`, `deleted` (`CHECK`), связь с `tasks` каскадная (`ON DELETE CASCADE`).

## API

| Метод и путь | Описание |
|---|---|
| `GET /api/health` | Состояние сервиса: статус, аптайм, память, доступность БД |
| `GET /api/tasks` | Список задач |
| `POST /api/tasks` | Создание задачи (`title`, `priority`) вместе с записью в журнал, одной транзакцией |

## Что сделано в каждом задании

### 1. SQL-транзакции
Метод `createTaskWithLog` (`src/store.js`) берёт отдельное соединение из пула и выполняет `BEGIN`,
вставку задачи, вставку записи в `task_logs`, затем `COMMIT`. При любой ошибке в блоке `catch`
выполняется `ROLLBACK`, а соединение возвращается в пул в `finally`.

Ошибка провоцируется во второй операции: в журнал передаётся недопустимое значение `action = 'broken'`,
что нарушает `CHECK`-ограничение. После этого откатывается и уже выполненная вставка задачи, то есть
данные остаются целостными. Проверка: `npm run demo:rollback` или сценарии из `sql/transaction.sql`.

### 2. Интеграционные тесты
Тесты работают с реальной PostgreSQL, а не с заглушками:
- `api.test.js` отправляет настоящий HTTP-запрос (Supertest) и затем напрямую запросом к БД проверяет,
  что записи появились в `tasks` и `task_logs`; проверяет, что при ошибке в журнале ответ 500 и в БД ничего
  не осталось; проверяет `/api/health`.
- `postgres.test.js` проверяет транзакцию на уровне хранилища: успешный COMMIT и откат при ошибке.

Перед каждым тестом таблицы очищаются (`TRUNCATE`), поэтому тесты независимы. Запуск: `npm run test:integration`.

### 3. Docker
- `Dockerfile`: образ `node:20-alpine`, сначала копируется `package.json` и ставятся зависимости (слой кэшируется),
  затем копируется код; процесс запускается под непривилегированным пользователем `node`.
- `compose.yaml`: два сервиса. `db`: PostgreSQL 16, схема создаётся автоматически из `sql/init.sql`,
  данные хранятся в томе `pgdata`, есть проверка готовности `pg_isready`. `app`: собирается из `Dockerfile`,
  подключается к БД по имени сервиса `db`, стартует только после того, как БД стала `healthy`
  (`depends_on` с `condition: service_healthy`), имеет собственный healthcheck.
- Запуск одной командой: `docker compose up --build`. Node.js на хост-машине при этом не нужен.

### 4. Healthcheck, логирование, CI/CD
- `GET /api/health` возвращает JSON со статусом `ok`, временем работы, использованием памяти и состоянием БД
  (проверяется запросом `SELECT 1`); при недоступной БД отвечает кодом 503. Этот маршрут используют
  системы оркестрации (Docker Compose, Kubernetes), чтобы понимать, жив ли сервис, перезапускать его
  и не направлять на него трафик, пока он не готов.
- `src/logger.js` выводит логи в виде одной JSON-строки (время, уровень, сообщение, метод, URL, статус,
  длительность) вместо `console.log`; такие логи легко разбираются системами сбора логов.
- `quality.yml`: при каждом push и pull request GitHub Actions поднимает PostgreSQL, применяет схему,
  запускает интеграционные тесты и собирает Docker-образ.

## Как запустить

Требуется: Node.js 20+, Docker Desktop.

```
npm install

# задания 1 и 2 (только база в Docker)
docker compose up -d db
npm run demo:rollback
npm run test:integration

# задания 3 и 4 (всё в контейнерах)
docker compose down
docker compose up --build
# в другом терминале:
docker ps
curl http://localhost:5505/api/health
```

Если приложение подключается к БД не по умолчанию, адрес задаётся переменной `DATABASE_URL`
(по умолчанию `postgres://app:app@localhost:5432/tasksdb`).

После работы: `docker compose down` (флаг `-v` дополнительно удаляет данные БД).
