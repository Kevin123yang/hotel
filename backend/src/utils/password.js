import { scrypt, timingSafeEqual } from 'node:crypto';
import { promisify } from 'node:util';
import bcrypt from 'bcrypt';

const derive = promisify(scrypt);
const options = { N: 131072, r: 8, p: 1, maxmem: 256 * 1024 * 1024 };

export async function hashPassword(password) {
  if (typeof password !== 'string' || Buffer.byteLength(password, 'utf8') > 72) {
    throw new Error('密码不能超过 72 个 UTF-8 字节。');
  }
  return bcrypt.hash(password, 12);
}

// 限制哈希参数，避免异常数据导致过量资源消耗。
export async function verifyPassword(password, encoded) {
  if (typeof password !== 'string' || typeof encoded !== 'string') return false;
  if (/^\$2[ab]\$(0[4-9]|1[0-4])\$[./A-Za-z0-9]{53}$/.test(encoded)) {
    if (Buffer.byteLength(password, 'utf8') > 72) return false;
    return bcrypt.compare(password, encoded);
  }
  // 兼容已有 scrypt 账号；新账号统一使用 bcrypt。
  const match = /^scrypt\$131072\$8\$1\$([a-f0-9]{32})\$([a-f0-9]{128})$/.exec(encoded);
  if (!match) return false;
  const actual = await derive(password, Buffer.from(match[1], 'hex'), 64, options);
  return timingSafeEqual(actual, Buffer.from(match[2], 'hex'));
}
