import assert from 'node:assert/strict';
import { test } from 'node:test';
import request from 'supertest';
import jwt from 'jsonwebtoken';
import { testApp, testAuth, testUser, authCookie } from './helpers/auth.js';
import { hashPassword } from '../src/utils/password.js';
import { signToken, cookieName, cookieOptions } from '../src/utils/authToken.js';

const credentials = { username: 'test_admin', password: 'test-password-only-12345' };
const header = ['X-Requested-With', 'hotel-admin'];

test('JWT login, refresh identity, protected data, disabled/deleted user and logout', async () => {
  let user = { ...testUser, passwordHash: await hashPassword(credentials.password) };
  const app = testApp({ userRepository: {
    async findByUsername(name) { return name === credentials.username ? user : null; },
    async findById(id) { return user?.id === id ? user : null; },
  } });
  const agent = request.agent(app);
  for (const path of ['/api/auth/me', '/api/availability?start=2026-10-01', '/api/bookings/export']) {
    assert.equal((await agent.get(path)).status, 401);
  }
  assert.equal((await agent.post('/api/bookings').set(...header).send({})).status, 401);
  assert.equal((await agent.patch('/api/bookings/id').set(...header).send({})).status, 401);
  assert.equal((await agent.delete('/api/bookings/id').set(...header)).status, 401);
  assert.equal((await agent.post('/api/auth/login').set(...header).send({})).status, 400);
  assert.equal((await agent.post('/api/auth/login').set(...header).send({ ...credentials, password: 'wrong' })).status, 401);
  const loggedIn = await agent.post('/api/auth/login').set(...header).send(credentials);
  assert.equal(loggedIn.status, 200);
  assert.ok(loggedIn.body.expiresAt > Date.now());
  assert.deepEqual(loggedIn.body.user, { id: user.id, username: user.username });
  assert.equal(JSON.stringify(loggedIn.body).includes(user.passwordHash), false);
  assert.match(loggedIn.headers['set-cookie'][0], /HttpOnly/);
  assert.match(loggedIn.headers['set-cookie'][0], /SameSite=Lax/);
  assert.equal((await agent.get('/api/auth/me')).status, 200);
  assert.equal((await agent.get('/api/availability?start=2026-10-01')).status, 200);
  assert.equal((await agent.post('/api/auth/logout').set(...header)).status, 204);
  assert.equal((await agent.get('/api/auth/me')).status, 401);
  user.isActive = false;
  assert.equal((await request(app).get('/api/auth/me').set('Cookie', authCookie)).status, 401);
  assert.equal((await agent.post('/api/auth/login').set(...header).send(credentials)).status, 401);
  user = null;
  assert.equal((await request(app).get('/api/auth/me').set('Cookie', authCookie)).status, 401);
});

test('reject expired, wrong signature, wrong audience and wrong algorithm tokens', async () => {
  const app = testApp();
  const options = { subject: testUser.id, issuer: 'hotel-api', audience: 'hotel-admin' };
  const invalid = [
    'malformed',
    signToken(testUser.id, { ...testAuth, secret: 'different-secret' }),
    jwt.sign({}, testAuth.secret, { ...options, expiresIn: -1 }),
    jwt.sign({}, testAuth.secret, { ...options, audience: 'other', expiresIn: '1h' }),
    jwt.sign({}, testAuth.secret, { ...options, algorithm: 'HS384', expiresIn: '1h' }),
  ];
  for (const token of invalid) {
    assert.equal((await request(app).get('/api/auth/me').set('Cookie', `${cookieName}=${token}`)).status, 401);
  }
  assert.equal(cookieOptions({ secure: true, sameSite: 'none' }).secure, true);
});

test('CSRF header, origin checks and login throttling', async () => {
  const app = testApp({ userRepository: { async findByUsername() { return null; } } });
  assert.equal((await request(app).post('/api/auth/login').send(credentials)).status, 403);
  assert.equal((await request(app).post('/api/auth/login').set(...header).set('Origin', 'https://attacker.invalid').send(credentials)).status, 403);
  assert.equal((await request(app).post('/api/auth/logout').set('Cookie', authCookie)).status, 403);
  for (let i = 0; i < 10; i++) {
    assert.equal((await request(app).post('/api/auth/login').set(...header).send(credentials)).status, 401);
  }
  assert.equal((await request(app).post('/api/auth/login').set(...header).send(credentials)).status, 429);
});
