import * as defaultUserRepository from '../repositories/userRepository.js';
import { verifyPassword } from '../utils/password.js';
import { HttpError } from '../utils/httpError.js';

export async function login({ username, password }, userRepository = defaultUserRepository) {
  // 1. 检查输入类型，避免对 undefined 等值进行操作。
  if (
    typeof username !== 'string' ||
    typeof password !== 'string' ||
    !username.trim() ||
    !password ||
    username.length > 64 || Buffer.byteLength(password) > 1024
  ) {
    throw new HttpError(
      400,
      'MISSING_CREDENTIALS',
      '请输入账号和密码。',
    );
  }

  // 2. 根据账号查找用户；密码不要 trim。
  const user = await userRepository.findByUsername(
    username.trim(),
  );

  // 3. 对不存在和停用的账号返回相同提示。
  if (!user || !user.isActive) {
    throw new HttpError(
      401,
      'INVALID_CREDENTIALS',
      '账号或密码错误。',
    );
  }

  // 4. 用输入的密码验证数据库中的哈希。
  const matched = await verifyPassword(
    password,
    user.passwordHash,
  );

  if (!matched) {
    throw new HttpError(
      401,
      'INVALID_CREDENTIALS',
      '账号或密码错误。',
    );
  }

  // 5. 只返回安全的用户信息，不返回密码哈希。
  return {
    id: user.id,
    username: user.username,
  };
}
