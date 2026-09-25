import 'dotenv/config';
import pg from 'pg';

const { Pool } = pg;

if (!process.env.DATABASE_URL) {
  throw new Error('缺少 DATABASE_URL，请参考 backend/.env.example。');
}

export const pool = new Pool({
  connectionString: process.env.DATABASE_URL,
});

