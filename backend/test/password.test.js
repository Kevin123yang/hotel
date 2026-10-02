import assert from 'node:assert/strict';
import { test } from 'node:test';
import { scryptSync } from 'node:crypto';
import { hashPassword, verifyPassword } from '../src/utils/password.js';

test('password hashing uses independent salts and verifies without plaintext storage', async () => {
  const password = 'test-only-password-测试';
  const first = await hashPassword(password);
  const second = await hashPassword(password);
  assert.match(first, /^\$2b\$12\$/);
  assert.notEqual(first, second);
  assert.equal(first.includes(password), false);
  assert.equal(await verifyPassword(password, first), true);
  assert.equal(await verifyPassword('incorrect', first), false);
  assert.equal(await verifyPassword(password, 'scrypt$999999999$8$1$bad$bad'), false);
  assert.equal(await verifyPassword(password, null), false);
});

test('bcrypt rejects passwords exceeding 72 UTF-8 bytes instead of truncating', async () => {
  const password = 'a'.repeat(72);
  const hash = await hashPassword(password);
  assert.equal(await verifyPassword(password, hash), true);
  assert.equal(await verifyPassword(`${password}b`, hash), false);
  await assert.rejects(hashPassword('测'.repeat(25)), /72/);
});

test('existing scrypt hashes remain usable', async () => {
  const salt = Buffer.alloc(16, 1);
  const password = 'legacy-test-password';
  const key = scryptSync(password, salt, 64, {
    N: 131072, r: 8, p: 1, maxmem: 256 * 1024 * 1024,
  });
  const hash = `scrypt$131072$8$1$${salt.toString('hex')}$${key.toString('hex')}`;
  assert.equal(await verifyPassword(password, hash), true);
  assert.equal(await verifyPassword('wrong', hash), false);
});
