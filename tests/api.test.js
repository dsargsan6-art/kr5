const request = require('supertest');
const app = require('../src/app');
const pool = require('../src/db');

beforeEach(async () => {
  await pool.query('TRUNCATE tasks, task_logs RESTART IDENTITY CASCADE');
});
afterAll(() => pool.end());

describe('API + БД: сквозные сценарии', () => {
  test('POST /api/tasks создаёт запись в таблицах tasks и task_logs', async () => {
    const res = await request(app)
      .post('/api/tasks')
      .send({ title: 'Интеграционная задача', priority: 3 });

    expect(res.status).toBe(201);

    // проверяем фактическое состояние БД
    const t = await pool.query('SELECT * FROM tasks WHERE id = $1', [res.body.id]);
    const l = await pool.query('SELECT * FROM task_logs WHERE task_id = $1', [res.body.id]);
    expect(t.rows[0].title).toBe('Интеграционная задача');
    expect(l.rows[0].action).toBe('created');
  });

  test('POST с ошибкой в журнале -> 500 и в БД ничего не осталось', async () => {
    const res = await request(app)
      .post('/api/tasks')
      .send({ title: 'Сломанная', logAction: 'broken' });

    expect(res.status).toBe(500);
    const t = await pool.query('SELECT count(*)::int AS n FROM tasks');
    expect(t.rows[0].n).toBe(0);
  });

  test('GET /api/health возвращает status ok и метрики', async () => {
    const res = await request(app).get('/api/health');
    expect(res.status).toBe(200);
    expect(res.body.status).toBe('ok');
    expect(res.body).toHaveProperty('uptimeSeconds');
    expect(res.body).toHaveProperty('memoryMb');
  });
});
