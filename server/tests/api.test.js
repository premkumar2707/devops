import test from 'node:test';
import assert from 'node:assert/strict';

const BASE = process.env.TEST_BASE_URL || 'http://localhost:4000/api/v1';

async function api(path, { method = 'GET', token, body } = {}) {
  const res = await fetch(`${BASE}${path}`, {
    method,
    headers: {
      'Content-Type': 'application/json',
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
    },
    body: body ? JSON.stringify(body) : undefined,
  });
  const data = await res.json().catch(() => ({}));
  return { status: res.status, data };
}

test('GET /health returns ok status', async () => {
  const { status, data } = await api('/health');
  assert.equal(status, 200);
  assert.equal(data.status, 'ok');
});

test('POST /auth/login rejects invalid credentials and accepts demo student', async () => {
  const bad = await api('/auth/login', {
    method: 'POST',
    body: { email: 'student@snpsu.edu.in', password: 'WrongPassword123' },
  });
  assert.equal(bad.status, 401);

  const ok = await api('/auth/login', {
    method: 'POST',
    body: { email: 'student@snpsu.edu.in', password: 'Student@2026' },
  });
  assert.equal(ok.status, 200);
  assert.ok(ok.data.token);
  assert.ok(ok.data.refreshToken);
  assert.equal(ok.data.user.role, 'STUDENT');
  assert.equal(ok.data.user.passwordHash, undefined);
});

test('POST /auth/refresh issues a new access token', async () => {
  const login = await api('/auth/login', {
    method: 'POST',
    body: { email: 'student@snpsu.edu.in', password: 'Student@2026' },
  });
  const refreshed = await api('/auth/refresh', {
    method: 'POST',
    body: { refreshToken: login.data.refreshToken },
  });
  assert.equal(refreshed.status, 200);
  assert.ok(refreshed.data.token);
});

test('RBAC blocks student from faculty and admin endpoints', async () => {
  const login = await api('/auth/login', {
    method: 'POST',
    body: { email: 'student@snpsu.edu.in', password: 'Student@2026' },
  });
  const token = login.data.token;

  const fac = await api('/faculty/overview', { token });
  assert.equal(fac.status, 403);

  const adm = await api('/admin/overview', { token });
  assert.equal(adm.status, 403);
});

test('Student exam lifecycle: start, autosave, and server-side submit', async () => {
  const login = await api('/auth/login', {
    method: 'POST',
    body: { email: 'student@snpsu.edu.in', password: 'Student@2026' },
  });
  const token = login.data.token;

  const dash = await api('/student/dashboard', { token });
  assert.equal(dash.status, 200);
  const publishedExam = dash.data.exams.find((e) => e.status === 'LIVE' || e.status === 'AVAILABLE' || e.status === 'PUBLISHED');
  assert.ok(publishedExam, 'Expected at least one active exam');

  const started = await api('/attempts/start', {
    method: 'POST',
    token,
    body: { examId: publishedExam.id },
  });
  assert.equal(started.status, 200);
  assert.ok(started.data.attempt?.id);
  assert.ok(Array.isArray(started.data.questions));

  const firstQ = started.data.questions[0];
  const saved = await api(`/attempts/${started.data.attempt.id}/autosave`, {
    method: 'PUT',
    token,
    body: { questionId: firstQ.id, selectedOption: 0, markedForReview: false },
  });
  assert.equal(saved.status, 200);

  const submitted = await api(`/attempts/${started.data.attempt.id}/submit`, {
    method: 'POST',
    token,
  });
  assert.equal(submitted.status, 200);
  assert.ok(submitted.data.result);
  assert.equal(typeof submitted.data.result.percentage, 'number');
});

test('POST /ai/assistant returns syllabus-grounded reply', async () => {
  const login = await api('/auth/login', {
    method: 'POST',
    body: { email: 'student@snpsu.edu.in', password: 'Student@2026' },
  });
  const res = await api('/ai/assistant', {
    method: 'POST',
    token: login.data.token,
    body: { prompt: 'What topics should I focus on?' },
  });
  assert.equal(res.status, 200);
  assert.ok(res.data.reply);
});
