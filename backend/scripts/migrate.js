import { readFile } from 'node:fs/promises';
import { pool } from '../src/db/pool.js';

const schemaUrl = new URL('../sql/001_create_tables.sql', import.meta.url);

try {
  const sql = await readFile(schemaUrl, 'utf8');
  await pool.query(sql);
  console.log('数据库结构初始化完成。');
} finally {
  await pool.end();
}

