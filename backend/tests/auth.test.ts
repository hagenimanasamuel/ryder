import request from 'supertest';
import { describe, expect, it } from 'vitest';
import { createApp } from '../src/app.js';
import { hashPassword, verifyPassword } from '../src/utils/password.js';
import { signAuthToken, verifyAuthToken } from '../src/utils/jwt.js';

describe('Authentication security and validation', () => {
  const app = createApp();

  it('hashes and verifies passwords without storing plaintext', async () => {
    const plain = 'RyderSecurePass123!';
    const hash = await hashPassword(plain);
    expect(hash).not.toBe(plain);
    expect(await verifyPassword(plain, hash)).toBe(true);
    expect(await verifyPassword('WrongPass', hash)).toBe(false);
  });

  it('signs and verifies JWT payloads cleanly', () => {
    const token = signAuthToken({
      sub: 'user-123',
      role: 'PASSENGER',
      email: 'student@ines.ac.rw',
    });
    const decoded = verifyAuthToken(token);
    expect(decoded.sub).toBe('user-123');
    expect(decoded.role).toBe('PASSENGER');
    expect(decoded.email).toBe('student@ines.ac.rw');
  });

  it('rejects registration with invalid email, short password, or ADMIN role escalation', async () => {
    const res = await request(app).post('/api/auth/register').send({
      email: 'not-an-email',
      password: '123',
      fullName: 'A',
      role: 'ADMIN',
    });

    expect(res.status).toBe(400);
    expect(res.body.ok).toBe(false);
    expect(res.body.error.code).toBe('VALIDATION_ERROR');
  });

  it('rejects unauthenticated access to protected routes', async () => {
    const meRes = await request(app).get('/api/auth/me');
    expect(meRes.status).toBe(401);
    expect(meRes.body.error.code).toBe('UNAUTHORIZED');

    const profileRes = await request(app).patch('/api/profile').send({ fullName: 'Updated' });
    expect(profileRes.status).toBe(401);
  });

  it('rejects invalid bearer tokens on protected routes', async () => {
    const res = await request(app)
      .get('/api/auth/me')
      .set('Authorization', 'Bearer invalid.jwt.token');

    expect(res.status).toBe(401);
    expect(res.body.error.code).toBe('INVALID_TOKEN');
  });
});
