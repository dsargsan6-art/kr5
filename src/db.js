const { Pool } = require('pg');

const pool = new Pool({
  connectionString:
    process.env.DATABASE_URL || 'postgres://app:app@localhost:5432/tasksdb',
});

module.exports = pool;
