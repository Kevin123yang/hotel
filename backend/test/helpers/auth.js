import { createApp } from '../../src/app.js';
import { signToken, cookieName } from '../../src/utils/authToken.js';
export const testUser = { id: '00000000-0000-4000-8000-000000000001', username: 'test_admin', isActive: true };
export const testAuth = { secret: 'test-only-key-not-for-deployment-123456789', secure: false, sameSite: 'lax' };
export const authCookie = `${cookieName}=${signToken(testUser.id, testAuth)}`;
export function testApp(options = {}) {
  return createApp({ auth: testAuth, userRepository: { async findById() { return testUser; } }, ...options });
}
