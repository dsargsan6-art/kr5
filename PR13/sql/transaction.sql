-- Сценарий 1: успешная транзакция (COMMIT)
BEGIN;
INSERT INTO tasks (title, priority) VALUES ('Транзакция: успех', 2);
INSERT INTO task_logs (task_id, action)
VALUES (currval('tasks_id_seq'), 'created');
COMMIT;

-- Сценарий 2: ошибка во второй операции (ROLLBACK)
BEGIN;
INSERT INTO tasks (title, priority) VALUES ('Транзакция: ошибка', 3);
-- action = 'broken' нарушает CHECK-ограничение -> ошибка
INSERT INTO task_logs (task_id, action)
VALUES (currval('tasks_id_seq'), 'broken');
ROLLBACK;

-- Проверка: задачи 'Транзакция: ошибка' в таблице быть не должно
SELECT id, title FROM tasks ORDER BY id;
