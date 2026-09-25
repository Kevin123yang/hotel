import { createApp } from './app.js';
import { pool } from './db/pool.js';
import { createPostgresBookingRepository } from './repositories/postgresBookingRepository.js';

const port = Number(process.env.PORT) || 3001;
const repository = createPostgresBookingRepository({ pool });
const app = createApp({ repository });

const server = app.listen(port, () => {
  console.log(`房态 API 已启动：http://localhost:${port}`);
});

async function shutdown() {
  server.close(async () => {
    await pool.end();
    process.exit(0);
  });
}

process.on('SIGINT', shutdown);
process.on('SIGTERM', shutdown);
