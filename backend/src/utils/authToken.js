import jwt from 'jsonwebtoken';

export const cookieName = 'hotel_auth';
export const tokenSeconds = 2 * 60 * 60;
export function authConfig() {
  const secret = process.env.JWT_SECRET;
  if (!secret || Buffer.byteLength(secret) < 32) {
    throw new Error('请配置至少 32 字节的随机 JWT_SECRET。');
  }
  const secure = process.env.NODE_ENV === 'production';
  const sameSite = process.env.AUTH_COOKIE_SAME_SITE || 'lax';
  if (!['lax', 'strict', 'none'].includes(sameSite) || (sameSite === 'none' && !secure)) {
    throw new Error('AUTH_COOKIE_SAME_SITE 配置无效；none 需要生产 HTTPS。');
  }
  return { secret, secure, sameSite };
}
export function cookieOptions(config) {
  return { httpOnly: true, secure: config.secure, sameSite: config.sameSite, path: '/' };
}
export function signToken(userId, config) {
  return jwt.sign({}, config.secret, {
    algorithm: 'HS256', subject: userId, expiresIn: tokenSeconds,
    issuer: 'hotel-api', audience: 'hotel-admin',
  });
}
export function verifyToken(token, config) {
  const payload = jwt.verify(token, config.secret, {
    algorithms: ['HS256'], issuer: 'hotel-api', audience: 'hotel-admin',
  });
  if (typeof payload.sub !== 'string' || !/^[0-9a-f-]{36}$/i.test(payload.sub)) {
    throw new Error('Invalid subject');
  }
  return payload;
}
