import test from 'node:test';
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { mkdtemp, readFile, rm, writeFile } from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { generateProject } from '../src/generator.js';

const npm = process.env.npm_execpath || path.join(path.dirname(process.execPath), 'node_modules/npm/bin/npm-cli.js');
function run(cwd, ...args) { return execFileSync(process.execPath, [npm, ...args], { cwd, encoding: 'utf8', timeout: 300000, stdio: 'pipe', env: { ...process.env, npm_config_audit: 'false', npm_config_fund: 'false' } }); }
const cases = [
  { name: 'TanStack adapters, router and custom PWA', language: 'TypeScript', architecture: 'Feature-Based', router: true, pwa: true, pwaStrategy: 'injectManifest', pwaUpdate: 'prompt', tanstack: ['query','table','form','virtual','store'], zod: true },
  { name: 'Pinia, vee-validate, Zod and generated PWA', language: 'JavaScript', architecture: 'Atomic Design', router: true, pwa: true, pwaStrategy: 'generateSW', pwaUpdate: 'autoUpdate', stateManagement: 'pinia', formManagement: 'vee-validate', zod: true },
];
for (const { name, ...options } of cases) test(`Vue integrations install, build and work: ${name}`, { timeout: 600000 }, async t => {
  const root = await mkdtemp(path.join(os.tmpdir(), 'vue-archkit-integration-'));
  t.after(() => rm(root, { recursive: true, force: true, maxRetries: 8, retryDelay: 250 }));
  const targetDir = path.join(root, 'sample');
  await generateProject({ projectName: 'sample', targetDir, naming: 'kebab-case', tailwind: true, shadcn: true, formatter: 'None', testing: 'Vitest', ...options });
  const tanstack = options.tanstack?.includes('form');
  const imports = tanstack ? "import Form from '../examples/TanStackFormExample.vue';\nimport Store from '../examples/TanStackStoreExample.vue';\nimport Table from '../examples/TableExample.vue';" : "import Form from '../examples/FormExample.vue';\nimport Store from '../examples/PiniaExample.vue';\nimport { createPinia } from 'pinia';";
  const mountStore = tanstack ? 'mount(Store)' : 'mount(Store, { global: { plugins: [createPinia()] } })';
  await writeFile(path.join(targetDir, 'src/test/integration-behavior.test.js'), `import { describe, expect, it } from 'vitest';\nimport { mount } from '@vue/test-utils';\n${imports}\n\ndescribe('integrations', () => {\n  it('validates and submits a form', async () => {\n    const wrapper = mount(Form);\n    await wrapper.get('form').trigger('submit');\n    await new Promise(resolve => setTimeout(resolve, 100));\n    expect(wrapper.text()).toContain('Please enter a name.');\n    await wrapper.get('input').setValue('Alice');\n    await wrapper.get('form').trigger('submit');\n    await new Promise(resolve => setTimeout(resolve, 100));\n    expect(wrapper.text()).toContain('Hello, Alice!');\n  });\n  it('updates shared state', async () => {\n    const wrapper = ${mountStore};\n    await wrapper.get('button').trigger('click');\n    expect(wrapper.text()).toContain('Shared count: 1');\n  });\n${tanstack ? "  it('renders table data', () => expect(mount(Table).text()).toContain('Plan the week'));\n" : ''}});\n`);
  run(targetDir, 'install', '--no-audit', '--no-fund');
  run(targetDir, 'run', 'build');
  await readFile(path.join(targetDir, 'dist/sw.js'));
  assert.match(run(targetDir, 'run', 'test:run'), /passed/i);
});

test('without integrations no optional tools or examples are installed', async t => {
  const root = await mkdtemp(path.join(os.tmpdir(), 'vue-archkit-minimal-'));
  t.after(() => rm(root, { recursive: true, force: true, maxRetries: 8, retryDelay: 250 }));
  const targetDir = path.join(root, 'sample');
  await generateProject({ projectName: 'sample', targetDir, naming: 'kebab-case', architecture: 'Type-Based', language: 'JavaScript', tailwind: false, shadcn: false });
  const pkg = JSON.parse(await readFile(path.join(targetDir, 'package.json'), 'utf8'));
  for (const name of ['vue-router', 'pinia', 'vee-validate', 'zod', '@tanstack/vue-store', '@tanstack/vue-query']) assert.equal(pkg.dependencies[name], undefined);
  assert.equal(pkg.devDependencies.vitest, undefined);
});

test('standalone schema, Vue Query and TanStack Store work without a form library', { timeout: 600000 }, async t => {
  const root = await mkdtemp(path.join(os.tmpdir(), 'vue-archkit-schema-'));
  t.after(() => rm(root, { recursive: true, force: true, maxRetries: 8, retryDelay: 250 }));
  const targetDir = path.join(root, 'sample');
  await generateProject({ projectName: 'sample', targetDir, naming: 'kebab-case', architecture: 'Type-Based', language: 'JavaScript', tailwind: false, shadcn: false, testing: 'Vitest', zod: true, tanstack: ['query', 'store'] });
  const pkg = JSON.parse(await readFile(path.join(targetDir, 'package.json'), 'utf8'));
  assert.equal(pkg.dependencies['vee-validate'], undefined);
  await writeFile(path.join(targetDir, 'src/test/integration-behavior.test.js'), `import { expect, it } from 'vitest';\nimport { mount, flushPromises } from '@vue/test-utils';\nimport { VueQueryPlugin } from '@tanstack/vue-query';\nimport Query from '../examples/QueryExample.vue';\nimport Store from '../examples/TanStackStoreExample.vue';\nimport { formSchema } from '../forms/schema';\nit('validates standalone data', () => { expect(formSchema.safeParse({name:' '}).success).toBe(false); expect(formSchema.safeParse({name:'Alice'}).success).toBe(true); });\nit('loads a query', async () => { const w = mount(Query, { global: { plugins: [VueQueryPlugin] } }); await flushPromises(); expect(w.text()).toContain('Ready to fetch'); });\nit('updates store', async () => { const w = mount(Store); await w.get('button').trigger('click'); expect(w.text()).toContain('Shared count: 1'); });\n`);
  run(targetDir, 'install', '--no-audit', '--no-fund'); run(targetDir, 'run', 'build'); assert.match(run(targetDir, 'run', 'test:run'), /passed/i);
});

test('vee-validate works without Zod', { timeout: 600000 }, async t => {
  const root = await mkdtemp(path.join(os.tmpdir(), 'vue-archkit-vee-'));
  t.after(() => rm(root, { recursive: true, force: true, maxRetries: 8, retryDelay: 250 }));
  const targetDir = path.join(root, 'sample');
  await generateProject({ projectName: 'sample', targetDir, naming: 'kebab-case', architecture: 'Domain-Based', language: 'TypeScript', tailwind: false, shadcn: false, testing: 'Vitest', formManagement: 'vee-validate' });
  const pkg = JSON.parse(await readFile(path.join(targetDir, 'package.json'), 'utf8'));
  assert.equal(pkg.dependencies.zod, undefined);
  await writeFile(path.join(targetDir, 'src/test/integration-behavior.test.js'), `import { expect, it } from 'vitest';\nimport { mount } from '@vue/test-utils';\nimport Form from '../examples/FormExample.vue';\nit('rejects empty and accepts valid input', async () => { const w = mount(Form); await w.get('form').trigger('submit'); await new Promise(r=>setTimeout(r, 100)); expect(w.text()).toContain('Please enter a name.'); await w.get('input').setValue('Alice'); await w.get('form').trigger('submit'); await new Promise(r=>setTimeout(r, 100)); expect(w.text()).toContain('Hello, Alice!'); });\n`);
  run(targetDir, 'install', '--no-audit', '--no-fund'); run(targetDir, 'run', 'build'); assert.match(run(targetDir, 'run', 'test:run'), /passed/i);
});
