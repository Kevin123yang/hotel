import { cookieName, cookieOptions, verifyToken } from '../utils/authToken.js';
import { HttpError } from '../utils/httpError.js';

export async function requireAuth(request, response, next) {
  const config = request.app.locals.auth;
  let payload;
  try {
    payload = verifyToken(request.cookies?.[cookieName], config);
  } catch {
    response.clearCookie(cookieName, cookieOptions(config));
    return next(new HttpError(401, 'UNAUTHENTICATED', '请先登录。'));
  }
  try {
    // 每次检查账号是否已被停用或删除，不仅依赖令牌的有效期。
    const user = await request.app.locals.userRepository.findById(payload.sub);
    if (!user?.isActive) {
      response.clearCookie(cookieName, cookieOptions(config));
      throw new HttpError(401, 'UNAUTHENTICATED', '登录已失效，请重新登录。');
    }
    request.authExpiresAt = payload.exp * 1000;
    request.user = { id: user.id, username: user.username };
    next();
  } catch (error) { next(error); }
}
