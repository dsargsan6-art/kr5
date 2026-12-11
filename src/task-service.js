const store = require('./store');

async function createTask({ title, priority, logAction }) {
  if (!title || typeof title !== 'string') {
    const err = new Error('title is required');
    err.status = 400;
    throw err;
  }
  return store.createTaskWithLog(title, priority, logAction);
}

module.exports = { createTask, listTasks: store.listTasks };
