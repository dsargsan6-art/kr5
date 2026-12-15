const express = require('express');
const logger = require('./logger');
const health = require('./health');
const taskService = require('./task-service');

const app = express();
app.use(express.json());
app.use(logger.requestLogger);

app.get('/api/health', health);

app.get('/api/tasks', async (req, res, next) => {
  try {
    res.json(await taskService.listTasks());
  } catch (err) {
    next(err);
  }
});

app.post('/api/tasks', async (req, res, next) => {
  try {
    const task = await taskService.createTask(req.body);
    res.status(201).json(task);
  } catch (err) {
    next(err);
  }
});

// Единый обработчик ошибок
app.use((err, req, res, next) => {
  logger.error('request_failed', { message: err.message });
  res.status(err.status || 500).json({ error: err.message });
});

module.exports = app;
