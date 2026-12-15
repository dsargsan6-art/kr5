const pool = require('../src/db');
const { createTaskWithLog } = require('../src/store');

beforeEach(async () => {
  await pool.query('TRUNCATE tasks, task_logs RESTART IDENTITY CASCADE');
});
afterAll(() => pool.end());

describe('PostgreSQL: транзакции', () => {
  test('COMMIT: задача и запись журнала созданы вместе', async () => {
    const task = await createTaskWithLog('Тест', 2, 'created');
    const t = await pool.query('SELECT * FROM tasks WHERE id = $1', [task.id]);
    const l = await pool.query('SELECT * FROM task_logs WHERE task_id = $1', [task.id]);
    expect(t.rowCount).toBe(1);
    expect(l.rowCount).toBe(1);
  });

  test('ROLLBACK: ошибка в журнале откатывает и создание задачи', async () => {
    await expect(createTaskWithLog('Не должна сохраниться', 2, 'broken')).rejects.toThrow();
    const t = await pool.query('SELECT * FROM tasks');
    expect(t.rowCount).toBe(0);
  });
});
