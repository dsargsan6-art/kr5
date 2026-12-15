// Демонстрация отката: ошибка во второй части транзакции
const pool = require('../src/db');
const { createTaskWithLog } = require('../src/store');

async function count() {
  const { rows } = await pool.query('SELECT count(*)::int AS n FROM tasks');
  return rows[0].n;
}

(async () => {
  console.log('Задач до транзакции:', await count());

  const ok = await createTaskWithLog('Успешная задача', 2, 'created');
  console.log('COMMIT: задача создана, id =', ok.id);
  console.log('Задач после успешной транзакции:', await count());

  try {
    await createTaskWithLog('Задача с ошибкой', 3, 'broken'); // нарушит CHECK
  } catch (err) {
    console.log('ОШИБКА во второй операции:', err.message);
    console.log('ROLLBACK выполнен');
  }
  console.log('Задач после отката:', await count(), '(должно быть как после COMMIT)');
  await pool.end();
})();
