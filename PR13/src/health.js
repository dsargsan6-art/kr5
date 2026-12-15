const pool = require('./db');

// GET /api/health — проверка здоровья для Docker/Kubernetes
async function health(req, res) {
  let dbStatus = 'ok';
  try {
    await pool.query('SELECT 1');
  } catch (err) {
    dbStatus = 'down';
  }

  const mem = process.memoryUsage();
  res.status(dbStatus === 'ok' ? 200 : 503).json({
    status: dbStatus === 'ok' ? 'ok' : 'error',
    uptimeSeconds: Math.round(process.uptime()),
    memoryMb: {
      rss: Math.round(mem.rss / 1024 / 1024),
      heapUsed: Math.round(mem.heapUsed / 1024 / 1024),
    },
    database: dbStatus,
    timestamp: new Date().toISOString(),
  });
}

module.exports = health;
