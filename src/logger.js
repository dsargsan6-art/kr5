// Структурированный JSON-логгер вместо console.log
function log(level, message, meta = {}) {
  if (process.env.NODE_ENV === 'test') return; // не засоряем вывод тестов
  const entry = { time: new Date().toISOString(), level, message, ...meta };
  process.stdout.write(JSON.stringify(entry) + '\n');
}

const info = (message, meta) => log('info', message, meta);
const error = (message, meta) => log('error', message, meta);

// Express-middleware: логирует каждый HTTP-запрос одной JSON-строкой
function requestLogger(req, res, next) {
  const start = Date.now();
  res.on('finish', () => {
    info('http_request', {
      method: req.method,
      url: req.originalUrl,
      status: res.statusCode,
      durationMs: Date.now() - start,
    });
  });
  next();
}

module.exports = { info, error, requestLogger };
