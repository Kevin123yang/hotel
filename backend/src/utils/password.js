import { randomBytes, scrypt, timingSafeEqual } from 'node:crypto';
import { promisify } from 'node:util';

const derive = promisify(scrypt);
const options = { N: 131072, r: 8, p: 1, maxmem: 256 * 1024 * 1024 };

export async function hashPassword(password) {
  const salt = randomBytes(16);
  const key = await derive(password, salt, 64, options);
  return `scrypt$131072$8$1$${salt.toString('hex')}$${key.toString('hex')}`;
}

// 留给后续登录接口使用；严格限制参数，避免异常哈希导致过量资源消耗。
export async function verifyPassword(password, encoded) {
  if (typeof encoded !== 'string') return false;
  const match = /^scrypt\$131072\$8\$1\$([a-f0-9]{32})\$([a-f0-9]{128})$/.exec(encoded);
  if (!match) return false;
  const actual = await derive(password, Buffer.from(match[1], 'hex'), 64, options);
  return timingSafeEqual(actual, Buffer.from(match[2], 'hex'));
}
