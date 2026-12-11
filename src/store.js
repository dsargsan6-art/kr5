const pool = require('./db');

// Создание задачи + запись в журнал — ОДНА транзакция.
// Если вторая операция падает, откатывается и первая.
async function createTaskWithLog(title, priority = 1, action = 'created') {
  const client = await pool.connect();
  try {
    await client.query('BEGIN');

    const { rows } = await client.query(
      'INSERT INTO tasks (title, priority) VALUES ($1, $2) RETURNING *',
      [title, priority]
    );
    const task = rows[0];

    await client.query(
      'INSERT INTO task_logs (task_id, action) VALUES ($1, $2)',
      [task.id, action]
    );

    await client.query('COMMIT');
    return task;
  } catch (err) {
    await client.query('ROLLBACK');
    throw err;
  } finally {
    client.release();
  }
}

async function listTasks() {
  const { rows } = await pool.query('SELECT * FROM tasks ORDER BY id');
  return rows;
}

module.exports = { createTaskWithLog, listTasks };
