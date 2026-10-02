import { login as authenticate } from '../services/authService.js';
import { cookieName, cookieOptions, signToken, tokenSeconds } from '../utils/authToken.js';

export async function login(request, response, next) {
  try {
    const { username, password } = request.body ?? {};
    const user = await authenticate({ username, password }, request.app.locals.userRepository);
    const config = request.app.locals.auth;
    response.cookie(cookieName, signToken(user.id, config), {
      ...cookieOptions(config), maxAge: tokenSeconds * 1000,
    });
    response.json({ user, expiresAt: (Math.floor(Date.now() / 1000) + tokenSeconds) * 1000 });
  } catch (error) { next(error); }
}
export function me(request, response) {
  response.json({ user: request.user, expiresAt: request.authExpiresAt });
}
export function logout(request, response) {
  response.clearCookie(cookieName, cookieOptions(request.app.locals.auth));
  response.sendStatus(204);
}
