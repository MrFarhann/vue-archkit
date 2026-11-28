import test from 'node:test';
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { mkdtemp, readFile, readdir, rm, writeFile } from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { architectureFiles } from '../src/architectures.js';
import { generateProject, validateProjectName } from '../src/generator.js';

const architectures = ['Type-Based', 'Feature-Based', 'Domain-Based', 'Feature-Sliced Design (FSD)', 'Atomic Design'];
const names = ['kebab-case', 'camelCase', 'PascalCase', 'snake_case', 'UPPER_CASE'];
const npmCli = process.env.npm_execpath || path.join(path.dirname(process.execPath), 'node_modules/npm/bin/npm-cli.js');
function npm(args, cwd) { return execFileSync(process.execPath, [npmCli, ...args], { cwd, encoding: 'utf8', stdio: 'pipe', timeout: 300000, env: { ...process.env, npm_config_audit: 'false', npm_config_fund: 'false' } }); }
async function fixture(t, opts = {}) {
  const parent = await mkdtemp(path.join(os.tmpdir(), 'vue-archkit-core-'));
  t.after(() => rm(parent, { recursive: true, force: true, maxRetries: 8, retryDelay: 200 }));
  const targetDir = path.join(parent, 'example-app');
  await generateProject({ projectName: 'example-app', targetDir, architecture: 'Type-Based', language: 'JavaScript', naming: 'kebab-case', tailwind: false, shadcn: false, ...opts });
  return targetDir;
}

test('all architectures, naming conventions and languages resolve scaffold imports', () => {
  for (const architecture of architectures) for (const naming of names) for (const language of ['JavaScript', 'TypeScript']) {
    const { files, appPath } = architectureFiles({ architecture, naming, language, shadcn: false });
    assert.ok(files['src/' + appPath], `${architecture} / ${naming} / ${language}`);
    for (const [file, content] of Object.entries(files)) {
      for (const match of content.matchAll(/(?:from\s+|import\s*)['"](\.[^'"]+)['"]/g)) {
        const target = path.posix.normalize(path.posix.join(path.posix.dirname(file), match[1]));
        assert.ok([target, target + '.js', target + '.ts', target + '.vue'].some(f => f in files), `${file}: unresolved ${match[1]}`);
      }
    }
  }
});

test('unsafe names are rejected and existing files are preserved', async t => {
  for (const name of ['.', '../escape', 'My App', 'node_modules', 'CON', '']) assert.throws(() => validateProjectName(name));
  const root = await mkdtemp(path.join(os.tmpdir(), 'vue-archkit-existing-'));
  t.after(() => rm(root, { recursive: true, force: true }));
  await writeFile(path.join(root, 'keep.txt'), 'keep');
  await assert.rejects(generateProject({ projectName: 'example-app', targetDir: root, useExistingDirectory: true, architecture: 'Type-Based', language: 'JavaScript', naming: 'kebab-case', tailwind: false, shadcn: false }));
  assert.equal(await readFile(path.join(root, 'keep.txt'), 'utf8'), 'keep');
  assert.deepEqual(await readdir(root), ['keep.txt']);
});

const cases = [
  { architecture: 'Type-Based', language: 'JavaScript' },
  { architecture: 'Feature-Based', language: 'TypeScript' },
  { architecture: 'Domain-Based', language: 'JavaScript' },
  { architecture: 'Feature-Sliced Design (FSD)', language: 'TypeScript' },
  { architecture: 'Atomic Design', language: 'TypeScript', tailwind: true, shadcn: true, testing: 'Vitest' },
];
for (const opts of cases) test(`installs and builds ${opts.architecture} / ${opts.language}`, { timeout: 600000 }, async t => {
  const dir = await fixture(t, opts);
  npm(['install', '--no-audit', '--no-fund'], dir);
  npm(['run', 'build'], dir);
  if (opts.testing === 'Vitest') npm(['run', 'test:run'], dir);
  assert.ok((await readdir(path.join(dir, 'dist'))).includes('index.html'));
});
