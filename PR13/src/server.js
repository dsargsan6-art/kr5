const app = require('./app');
const logger = require('./logger');

const PORT = process.env.PORT || 5505;
app.listen(PORT, () => logger.info('server_started', { port: Number(PORT) }));
