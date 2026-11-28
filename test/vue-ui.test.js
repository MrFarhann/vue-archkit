import test from 'node:test';
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { mkdtemp, readFile, rm, writeFile } from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { generateProject } from '../src/generator.js';

const npm = process.env.npm_execpath || path.join(path.dirname(process.execPath), 'node_modules/npm/bin/npm-cli.js');
function run(cwd, ...args) {
  try {
    return execFileSync(process.execPath, [npm, ...args], { cwd, encoding: 'utf8', timeout: 300000, stdio: 'pipe', env: { ...process.env, npm_config_audit: 'false', npm_config_fund: 'false' } });
  } catch (error) {
    assert.fail(`npm ${args.join(' ')} failed: ${error.message}\n${error.stdout || ''}\n${error.stderr || ''}`);
  }
}

async function project(t, options) {
  const root = await mkdtemp(path.join(os.tmpdir(), 'vue-archkit-ui-'));
  t.after(() => rm(root, { recursive: true, force: true, maxRetries: 8, retryDelay: 250 }));
  const targetDir = path.join(root, 'sample');
  await generateProject({ projectName: 'sample', targetDir, naming: 'kebab-case', architecture: 'Type-Based', language: 'JavaScript', tailwind: false, shadcn: false, ...options });
  return targetDir;
}

test('examples appear in one toolkit region only when relevant tools are selected', { timeout: 120000 }, async t => {
  for (const options of [
    { tanstack: [] },
    { tanstack: ['form'] },
    { tanstack: ['query', 'table', 'form', 'virtual', 'store'] },
    { stateManagement: 'pinia', formManagement: 'vee-validate' },
  ]) {
    const target = await project(t, options);
    const app = await readFile(path.join(target, 'src/App.vue'), 'utf8');
    const hasExamples = options.tanstack?.length || options.stateManagement || options.formManagement;
    assert.equal((app.match(/class="toolkit"/g) || []).length, hasExamples ? 1 : 0);
    if (hasExamples) {
      assert.match(app, /class="toolkit-grid"/);
      assert.ok(app.indexOf('class="toolkit"') < app.indexOf('<footer'), 'examples precede the footer');
      const css = await readFile(path.join(target, 'src/index.css'), 'utf8');
      assert.match(css, /\.toolkit-grid\s*\{/);
      assert.match(css, /@media\s*\([^)]*max-width/);
    }
  }
});

for (const shadcn of [false, true]) {
  test(`generated ${shadcn ? 'shadcn-vue' : 'CSS'} toolkit preserves interactive form, table, and store`, { timeout: 600000 }, async t => {
    const target = await project(t, { architecture: shadcn ? 'Feature-Sliced Design (FSD)' : 'Type-Based', language: shadcn ? 'TypeScript' : 'JavaScript', tailwind: shadcn, shadcn, router: shadcn, testing: 'Vitest', zod: true, tanstack: ['query', 'table', 'form', 'store'] });
    await writeFile(path.join(target, 'src/test/toolkit-behavior.test.js'), `
import { expect, it } from 'vitest';
import { mount } from '@vue/test-utils';
import Form from '../examples/TanStackFormExample.vue';
import Store from '../examples/TanStackStoreExample.vue';
import Table from '../examples/TableExample.vue';

it('shows a usable name field, its error and valid submission', async () => {
  const wrapper = mount(Form);
  const label = wrapper.get('label[for]');
  const input = wrapper.get('#' + label.attributes('for'));
  await wrapper.get('form').trigger('submit');
  await new Promise(resolve => setTimeout(resolve, 100));
  expect(wrapper.get('[role="alert"]').text()).toContain('Please enter a name.');
  expect(input.attributes('aria-invalid')).toBe('true');
  expect(input.attributes('aria-describedby')).toBe(wrapper.get('[role="alert"]').attributes('id'));
  await input.setValue('Alice');
  await wrapper.get('form').trigger('submit');
  await new Promise(resolve => setTimeout(resolve, 100));
  expect(wrapper.get('[role="status"]').text()).toContain('Hello, Alice!');
});

it('renders labelled table columns and rows', () => {
  const wrapper = mount(Table);
  const headers = wrapper.findAll('th').map(el => el.text());
  expect(headers).toContain('Task');
  expect(headers).toContain('Status');
  expect(wrapper.findAll('tbody tr')).toHaveLength(2);
  expect(wrapper.text()).toContain('Plan the week');
});

it('keeps the shared counter interactive', async () => {
  const wrapper = mount(Store);
  await wrapper.get('button').trigger('click');
  expect(wrapper.text()).toContain('1');
});
`);
    if (shadcn) await writeFile(path.join(target, 'src/test/navigation.test.js'), `
import { expect, it } from 'vitest';
import { mount } from '@vue/test-utils';
import Shell from '../RouterShell.vue';
import { router } from '../router';
import { VueQueryPlugin } from '@tanstack/vue-query';

it('shares navigation between About and Home', async () => {
  await router.push('/about');
  await router.isReady();
  const wrapper = mount(Shell, { global: { plugins: [router, VueQueryPlugin] } });
  expect(wrapper.get('h1').text()).toBe('About this starter');
  expect(wrapper.get('nav[aria-label="Main navigation"]').text()).toContain('About');
  expect(wrapper.findAll('.brand')).toHaveLength(1);
  await router.push('/');
  await new Promise(resolve => setTimeout(resolve, 50));
  expect(wrapper.get('[aria-label="Task list"]').exists()).toBe(true);
  expect(wrapper.findAll('.brand')).toHaveLength(1);
});
`);
    run(target, 'install', '--no-audit', '--no-fund');
    run(target, 'run', 'build');
    assert.match(run(target, 'run', 'test:run'), /passed/i);
  });
}
