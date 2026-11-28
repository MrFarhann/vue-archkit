import test from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { mkdtemp, readdir, rm } from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import { generateProject } from '../src/generator.js';

const env = { ...process.env, CI: 'true', COREPACK_ENABLE_DOWNLOAD_PROMPT: '0' };
const pnpmAvailable = spawnSync('pnpm --version', { shell: true, encoding: 'utf8', env }).status === 0;

function pnpm(cwd, args) {
  // Arguments are fixed by the test rather than supplied by generated project names.
  const result = spawnSync(`pnpm ${args}`, { cwd, shell: true, encoding: 'utf8', env, timeout: 300000 });
  assert.equal(result.error, undefined, result.error?.message);
  assert.equal(result.status, 0, `pnpm ${args} failed:\n${result.stdout}\n${result.stderr}`);
  return `${result.stdout}\n${result.stderr}`;
}

for (const scenario of [
  { label: 'minimal JavaScript', language: 'JavaScript' },
  { label: 'TypeScript with TanStack Query, PWA and testing', language: 'TypeScript', tanstack: ['query'], pwa: true, testing: 'Vitest' },
]) {
  test(`fresh pnpm install and build without approval: ${scenario.label}`, { timeout: 600000, skip: !pnpmAvailable }, async t => {
    const parent = await mkdtemp(path.join(os.tmpdir(), 'vue-archkit-pnpm-'));
    t.after(() => rm(parent, { recursive: true, force: true, maxRetries: 10, retryDelay: 300 }));
    const targetDir = path.join(parent, 'example-app');
    await generateProject({ projectName: 'example-app', targetDir, architecture: 'Type-Based', naming: 'kebab-case', tailwind: false, shadcn: false, ...scenario });

    const installOutput = pnpm(targetDir, 'install --reporter=append-only');
    assert.doesNotMatch(installOutput, /ERR_PNPM_IGNORED_BUILDS|Ignored build scripts|pnpm approve-builds/i, installOutput);
    pnpm(targetDir, 'run build');
    assert.ok((await readdir(path.join(targetDir, 'dist'))).includes('index.html'));

    if (scenario.testing === 'Vitest') {
      assert.match(pnpm(targetDir, 'run test:run'), /passed/i);
      assert.ok((await readdir(path.join(targetDir, 'dist'))).includes('sw.js'));
      const storeEntries = await readdir(path.join(targetDir, 'node_modules', '.pnpm'));
      assert.ok(storeEntries.some(entry => entry.startsWith('esbuild@')), 'esbuild was installed');
      const vueDemi = storeEntries.find(entry => entry.startsWith('vue-demi@'));
      assert.ok(vueDemi, 'vue-demi was installed');
      const modulePath = path.join(targetDir, 'node_modules', '.pnpm', vueDemi, 'node_modules', 'vue-demi', 'lib', 'index.mjs');
      const { isVue3 } = await import(pathToFileURL(modulePath).href);
      assert.equal(isVue3, true, 'vue-demi resolves its Vue 3 adapter');
    }
  });
}
