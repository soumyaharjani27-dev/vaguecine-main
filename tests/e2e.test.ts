import test from 'node:test';
import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { applyClientResponse } from '../src/utils/projectLogic';
import { SAMPLE_PROJECTS } from '../src/data/seedProjects';

const PORT = '3199';
const base = `http://localhost:${PORT}`;
const DATA_FILE = path.join(fs.mkdtempSync(path.join(os.tmpdir(), 'vc-')), 'store.json');

async function boot() {
  const child = spawn(process.execPath, ['server.ts', '--production'], {
    env: { ...process.env, PORT, DATA_FILE, GEMINI_API_KEY: '' },
  });
  for (let i = 0; i < 100; i++) {
    if (await fetch(`${base}/api/health`).catch(() => null)) return child;
    await new Promise((r) => setTimeout(r, 100));
  }
  throw new Error('server did not start');
}
const post = (url: string, body: unknown, token = '') =>
  fetch(base + url, {
    method: 'POST',
    headers: { 'content-type': 'application/json', authorization: `Bearer ${token}` },
    body: JSON.stringify(body),
  });

test('link and answers survive a restart; junk is rejected', async () => {
  let server = await boot();
  try {
    const creds = { email: 'a@x.com', password: 'password123' };
    const { token } = await (await post('/api/auth/register', { ...creds, name: 'Test', workspaceName: 'WS' })).json();
    const created = await post('/api/questionnaires', {
      projectId: 'p', projectName: 'Cafe', category: 'Web Application',
      questions: [{ id: 'q1', prompt: 'a'.repeat(450), context: '', type: 'text' }],
    }, token);
    assert.equal(created.status, 201);
    const url = `/api/q/${(await created.json()).sharePath.slice(3)}`;
    assert.equal((await post(`${url}/submit`, { clientName: 'x', answers: { zzz: 'no' } })).status, 400);
    assert.equal((await post(`${url}/submit`, { clientName: 'x', answers: { q1: '20k' } })).status, 200);

    server.kill();
    await new Promise((r) => server.once('exit', r));
    server = await boot();

    assert.equal((await post('/api/auth/login', creds)).status, 200);
    const list = await fetch(`${base}/api/questionnaires`, { headers: { authorization: `Bearer ${token}` } });
    assert.equal((await list.json()).items[0].response.answers.q1, '20k');
  } finally {
    server.kill();
  }
});

test('client answers reach the brief', () => {
  const project = SAMPLE_PROJECTS.find((p) => p.diagnosis?.questions.length)!;
  const q = project.diagnosis!.questions[0];
  const next = applyClientResponse(project, {
    clientName: 'x', answers: { [q.id]: 'Budget is 20k' }, scopeConfirmations: {}, submittedAt: 'now',
  });
  assert.match(next.diagnosis!.brief.clientAnswers![0], /Budget is 20k/);
  assert.equal(next.openQuestions, project.diagnosis!.questions.length - 1);
});
