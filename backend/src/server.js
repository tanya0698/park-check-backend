require('./config/env'); // fail-fast on missing env vars
const app = require('./app');
const { connect: dbConnect, close: dbClose } = require('./config/db');
const sessionLifecycleJob = require('./jobs/sessionLifecycle.job');
const logger = require('./utils/logger');
const env = require('./config/env');

async function start() {
  await dbConnect();

  sessionLifecycleJob.start();

  const server = app.listen(env.port, () => {
    logger.info(`Park-Check API running on port ${env.port}`, { env: env.nodeEnv });
  });

  const shutdown = async signal => {
    logger.info(`${signal} received — shutting down`);
    server.close(async () => {
      await dbClose();
      process.exit(0);
    });
  };

  process.on('SIGTERM', () => shutdown('SIGTERM'));
  process.on('SIGINT', () => shutdown('SIGINT'));
}

start().catch(err => {
  logger.error('Failed to start server', { error: err.message, stack: err.stack });
  process.exit(1);
});
