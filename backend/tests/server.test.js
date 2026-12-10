
import { test } from 'node:test';
import assert from 'node:assert/strict';
import request from 'supertest';

// Prevent database connection during automated tests.
process.env.NODE_ENV = 'test';
process.env.JWT_SECRET = 'test-secret-for-automated-tests';

const { default: app } = await import('../src/server.js');

test('Health API should return successful response', async () => {
  const response = await request(app).get('/api/health');

  assert.equal(response.status, 200);
  assert.equal(response.body.success, true);
  assert.equal(response.body.status, 'ok');
});

test('Registration should reject missing fields', async () => {
  const response = await request(app)
    .post('/api/auth/register')
    .send({});

  assert.equal(response.status, 400);
  assert.equal(response.body.success, false);
});

test('Registration should reject invalid email', async () => {
  const response = await request(app)
    .post('/api/auth/register')
    .send({
      name: 'Test User',
      email: 'invalid-email',
      password: 'password123'
    });

  assert.equal(response.status, 400);
});

test('Login should reject invalid email', async () => {
  const response = await request(app)
    .post('/api/auth/login')
    .send({
      email: 'invalid-email',
      password: 'password123'
    });

  assert.equal(response.status, 400);
});
