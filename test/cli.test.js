import test from 'node:test';
import assert from 'node:assert/strict';
import { spawn, spawnSync } from 'node:child_process';
import { mkdtemp, mkdir, readFile, rm, writeFile } from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const cli = fileURLToPath(new URL('../bin/cli.js', import.meta.url));
async function interview(cwd, storeAndForm) {
  const down = '\x1b[B';
  const steps = [
    ['Do you want a Progressive Web App (PWA)?', '\r'],
    ['Which architecture do you want?', '\r'],
    ['Which file and folder naming convention do you want?', '\r'],
    ['Which language do you want?', '\r'],
    ['Do you want Tailwind CSS?', '\r'],
    ['Do you want Vue Router?', '\r'],
    ['Which formatter do you want?', `${down}${down}\r`],
    ['Do you want Axios?', '\r'],
    ['Do you want Graphify?', '\r'],
    ['Which testing tools do you want?', `${down}\r`],
    ['Which TanStack Vue tools do you want?', storeAndForm ? `${down}${down} ${down}${down} \r` : '\r'],
    ...(!storeAndForm ? [['Which form management library do you want?', '\r']] : []),
    ['Do you want Zod schema validation?', '\r'],
    ...(!storeAndForm ? [['Which state management library do you want?', '\r']] : []),
    ['Create this project?', '\r'],
  ];
  const child = spawn(process.execPath, [cli, '.'], { cwd, stdio: ['pipe', 'pipe', 'pipe'], env: { ...process.env, FORCE_COLOR: '0', TERM: 'dumb' } });
  const result = await new Promise((resolve, reject) => {
    let output = '', step = 0, pos = 0;
    const timer = setTimeout(() => { child.kill(); reject(new Error(`CLI timed out at ${steps[step]?.[0]}\n${output}`)); }, 30000);
    const onData = chunk => { output += chunk.toString(); if (step >= steps.length) return; const idx = output.indexOf(steps[step][0], pos); if (idx < 0) return; pos = idx + steps[step][0].length; const answer = steps[step++][1]; setTimeout(() => child.stdin.write(answer), 50); };
    child.stdout.on('data', onData); child.stderr.on('data', onData);
    child.on('error', e => { clearTimeout(timer); reject(e); }); child.on('exit', code => { clearTimeout(timer); resolve({ code, output }); });
  });
  assert.equal(result.code, 0, result.output);
  assert.equal(result.output.includes('Which form management library do you want?'), !storeAndForm);
  assert.equal(result.output.includes('Which state management library do you want?'), !storeAndForm);
  assert.ok(result.output.includes('Do you want Zod schema validation?'));
  const pkg = JSON.parse(await readFile(path.join(cwd, 'package.json'), 'utf8'));
  assert.equal(Boolean(pkg.dependencies['@tanstack/vue-form']), storeAndForm);
  assert.equal(Boolean(pkg.dependencies['@tanstack/vue-store']), storeAndForm);
}

test('CLI supports current directory and skips overlapping TanStack prompts', { timeout: 120000 }, async t => {
  const parent = await mkdtemp(path.join(os.tmpdir(), 'vue-archkit-cli-'));
  t.after(() => rm(parent, { recursive: true, force: true, maxRetries: 8, retryDelay: 200 }));
  for (const [folder, selected] of [['first-app', false], ['second-app', true]]) {
    const target = path.join(parent, folder); await mkdir(target); await interview(target, selected);
  }
});

test('CLI rejects nonempty current directory without overwriting files', async t => {
  const parent = await mkdtemp(path.join(os.tmpdir(), 'vue-archkit-cli-'));
  t.after(() => rm(parent, { recursive: true, force: true }));
  const target = path.join(parent, 'existing-app'); await mkdir(target); await writeFile(path.join(target, 'keep.txt'), 'keep');
  const result = spawnSync(process.execPath, [cli, '.'], { cwd: target, encoding: 'utf8', timeout: 10000 });
  assert.notEqual(result.status, 0); assert.match(result.stderr, /not empty/i);
  assert.equal(await readFile(path.join(target, 'keep.txt'), 'utf8'), 'keep');
});
