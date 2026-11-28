import { deflateSync } from 'node:zlib';
import { applyVueShadcn } from './vue-shadcn.js';
import { starterFooter } from './architectures.js';

const json = value => `${JSON.stringify(value, null, 2)}\n`;
const versions = { query: ['@tanstack/vue-query', '5.108.4'], table: ['@tanstack/vue-table', '8.21.3'], form: ['@tanstack/vue-form', '1.33.6'], virtual: ['@tanstack/vue-virtual', '3.13.54'], store: ['@tanstack/vue-store', '0.11.3'] };

function icon(size) {
  const crc = b => { let n = 0xffffffff; for (const c of b) { n ^= c; for (let i = 0; i < 8; i++) n = (n >>> 1) ^ (0xedb88320 & -(n & 1)); } return (n ^ 0xffffffff) >>> 0; };
  const chunk = (type, data) => { const name = Buffer.from(type), len = Buffer.alloc(4), sum = Buffer.alloc(4); len.writeUInt32BE(data.length); sum.writeUInt32BE(crc(Buffer.concat([name, data]))); return Buffer.concat([len, name, data, sum]); };
  const header = Buffer.alloc(13); header.writeUInt32BE(size); header.writeUInt32BE(size, 4); header[8] = 8; header[9] = 6;
  const pixels = Buffer.alloc((size * 4 + 1) * size);
  for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) { const i = y * (size * 4 + 1) + 1 + x * 4; const light = (x-size/2)**2 + (y-size/2)**2 < (size*.3)**2; pixels[i] = light ? 211 : 36; pixels[i+1] = light ? 242 : 65; pixels[i+2] = light ? 193 : 48; pixels[i+3] = 255; }
  return Buffer.concat([Buffer.from([137,80,78,71,13,10,26,10]), chunk('IHDR', header), chunk('IDAT', deflateSync(pixels)), chunk('IEND', Buffer.alloc(0))]);
}

function mount(files, name, grouped = true) {
  let app = files['src/App.vue'].replace('// ARCHKIT_IMPORTS', `import ${name} from '@/examples/${name}.vue';\n// ARCHKIT_IMPORTS`);
  if (grouped) {
    if (!app.includes('<!-- ARCHKIT_TOOLKIT_CARDS -->')) {
      app = app.replace('<!-- ARCHKIT_EXAMPLES -->', `<section class="toolkit" aria-labelledby="toolkit-title">\n      <header class="toolkit-heading"><div><p class="toolkit-eyebrow"><span aria-hidden="true">✳</span> YOUR TOOLKIT</p><h2 id="toolkit-title">Explore your <em>toolkit.</em></h2><p>Little examples to make your next idea feel closer.</p></div><span class="toolkit-badge">READY TO EXPLORE <span aria-hidden="true">↗</span></span></header>\n      <div class="toolkit-grid">\n        <!-- ARCHKIT_TOOLKIT_CARDS -->\n      </div>\n    </section>\n    <!-- ARCHKIT_EXAMPLES -->`);
    }
    app = app.replace('<!-- ARCHKIT_TOOLKIT_CARDS -->', `<${name} />\n        <!-- ARCHKIT_TOOLKIT_CARDS -->`);
  } else app = app.replace('<!-- ARCHKIT_EXAMPLES -->', `<${name} />\n    <!-- ARCHKIT_EXAMPLES -->`);
  files['src/App.vue'] = app;
}
function plugin(files, main, imp, use) { files[main] = imp + '\n' + files[main].replace('// ARCHKIT_PLUGINS', `${use}\n// ARCHKIT_PLUGINS`); }
function renderExample(files, name, script, template, shadcn) {
  const details = {
    QueryExample: ['Query', 'A little data, ready when you need it.', '01'],
    TableExample: ['Table', 'A clear view of the things in motion.', '02'],
    TanStackFormExample: ['Form', 'A small form, with thoughtful validation.', '03'],
    FormExample: ['Form', 'A small form, with thoughtful validation.', '03'],
    TanStackStoreExample: ['Store', 'Shared state, kept in sync.', '04'],
    PiniaExample: ['Pinia', 'Shared state, kept in sync.', '04'],
    VirtualExample: ['Virtual', 'A thousand items, without the clutter.', '05'],
  };
  const [title, description, number] = details[name];
  const id = `example-${name.replace(/([a-z])([A-Z])/g, '$1-$2').toLowerCase()}`;
  let tag = 'section';
  if (shadcn) {
    tag = 'Card'; script = `import Card from '@/components/ui/card/Card.vue';\n${script}`;
    if (template.includes('<button ')) { script = `import Button from '@/components/ui/button/Button.vue';\n${script}`; template = template.replaceAll('<button ', '<Button ').replaceAll('</button>', '</Button>'); }
    if (template.includes('<input ') && name !== 'TanStackFormExample') { script = `import Input from '@/components/ui/input/Input.vue';\n${script}`; template = template.replaceAll('<input ', '<Input '); }
  }
  files[`src/examples/${name}.vue`] = `<script setup>\n${script}\n</script>\n<template><${tag} class="integration-example integration-example--${id}"${shadcn ? ' role="region"' : ''} aria-labelledby="${id}-title"><div class="integration-heading"><div><p class="integration-kicker">${name.startsWith('TanStack') || ['QueryExample', 'TableExample', 'VirtualExample'].includes(name) ? 'TANSTACK' : 'YOUR TOOLKIT'}</p><h3 id="${id}-title">${title}</h3></div><span class="integration-number" aria-hidden="true">${number}</span></div><p class="integration-description">${description}</p><div class="integration-body">${template}</div></${tag}></template>\n`;
  mount(files, name);
}

export function applyVueIntegrations(files, pkg, options) {
  const { language, tanstack = [], pwa, pwaStrategy = 'generateSW', pwaUpdate = 'prompt', router, testing, stateManagement, formManagement, zod, formatter, axios, graphify, shadcn, tailwind, esbuild } = options;
  const ts = language === 'TypeScript', ext = ts ? 'ts' : 'js', main = `src/main.${ext}`;
  const example = (files, name, script, template) => renderExample(files, name, script, template, shadcn);
  if (tailwind) { Object.assign(pkg.devDependencies, { '@tailwindcss/vite': '4.1.18', tailwindcss: '4.1.18' }); files['vite.config.js'] = `import tailwindcss from '@tailwindcss/vite';\n` + files['vite.config.js'].replace('plugins: [vue()]', 'plugins: [vue(), tailwindcss()]'); }
  if (shadcn) applyVueShadcn(files, pkg, options);
  if (formatter === 'Biome') { pkg.devDependencies['@biomejs/biome'] = '2.3.8'; pkg.scripts.format = 'biome format --write .'; pkg.scripts.lint = 'biome lint .'; files['biome.json'] = json({ '$schema': 'https://biomejs.dev/schemas/2.3.8/schema.json', files: { ignoreUnknown: true }, formatter: { enabled: true }, linter: { enabled: true } }); }
  if (formatter === 'Prettier') { pkg.devDependencies.prettier = '3.6.2'; pkg.scripts.format = 'prettier --write .'; pkg.scripts['format:check'] = 'prettier --check .'; files['.prettierrc.json'] = '{}\n'; files['.prettierignore'] = 'node_modules\ndist\ncoverage\n'; }
  if (esbuild) { pkg.devDependencies.esbuild = '0.25.12'; files['vite.config.js'] = files['vite.config.js'].replace('  resolve:', "  build: { minify: 'esbuild' },\n  resolve:"); }
  if (axios) { pkg.dependencies.axios = '1.13.2'; files[`src/lib/http-client.${ext}`] = "import axios from 'axios';\nexport const httpClient = axios.create({ baseURL: '/api', timeout: 10000 });\n"; }
  if (graphify) { files['.graphifyrc'] = 'viz_node_limit=5000\n'; files['.graphifyignore'] = 'node_modules/\ndist/\ncoverage/\ngraphify-out/\n'; files['.gitignore'] += 'graphify-out/\n'; pkg.scripts['graphify:build'] = 'node scripts/graphify.mjs'; files['scripts/graphify.mjs'] = `import { spawnSync } from 'node:child_process';\nconst result = spawnSync('graphify', ['extract', '.', '--code-only'], { stdio: 'inherit', shell: process.platform === 'win32', env: { ...process.env, GRAPHIFY_NO_AUTO_REFRESH: '1' } });\nif (result.error) { console.error('Install graphifyy as described in README.md.', result.error.message); process.exitCode = 1; } else process.exitCode = result.status ?? 1;\n`; }
  if (router) {
    pkg.dependencies['vue-router'] = '4.6.5';
    files[`src/router.${ext}`] = `import { createRouter, createWebHistory } from 'vue-router';\nimport Home from './App.vue';\nimport About from './views/About.vue';\nexport const router = createRouter({ history: createWebHistory(import.meta.env.BASE_URL), routes: [{ path: '/', component: Home }, { path: '/about', component: About }] });\n`;
    files['src/views/About.vue'] = `<template><div class="page-shell about-page"><main class="router-about"><h1>About this starter</h1><p>This project uses Vue Router for client-side routing. Edit <code>src/router.${ext}</code> and <code>src/views</code> to add pages.</p><RouterLink class="about-back" to="/">Back to tasks</RouterLink></main>${starterFooter}</div></template>\n`;
    files['src/RouterShell.vue'] = `<template><div class="router-shell"><header class="topbar router-header"><RouterLink class="brand" to="/" aria-label="Daymark home"><span class="brand-mark" aria-hidden="true">✳</span><span class="brand-copy"><span class="brand-name">daymark<span>.</span></span><span class="brand-caption">A LITTLE SPACE FOR YOU</span></span></RouterLink><nav class="router-nav" aria-label="Main navigation"><RouterLink to="/" exact-active-class="is-active">Home</RouterLink><RouterLink to="/about" active-class="is-active">About</RouterLink></nav></header><RouterView /></div></template>\n`;
    files['src/App.vue'] = files['src/App.vue'].replace(/\s*<header class="topbar">[\s\S]*?<\/header>/, '');
    files[main] = files[main].replace("import App from './App.vue';", "import App from './RouterShell.vue';"); plugin(files, main, "import { router } from './router';", 'app.use(router);');
  }
  if (stateManagement === 'pinia') {
    pkg.dependencies.pinia = '3.0.4'; plugin(files, main, "import { createPinia } from 'pinia';", 'app.use(createPinia());');
    files[`src/stores/counter.${ext}`] = `import { defineStore } from 'pinia';\nexport const useCounterStore = defineStore('counter', { state: () => ({ count: 0 }), actions: { increment() { this.count++; } } });\n`;
    example(files, 'PiniaExample', "import { useCounterStore } from '@/stores/counter';\nconst counter = useCounterStore();", '<div class="integration-counter"><p class="counter-value" aria-live="polite"><span class="counter-label">Shared count: </span>{{ counter.count }}</p><button class="integration-button integration-button--outline" type="button" @click="counter.increment()">Add one <span aria-hidden="true">+</span></button></div>');
  }
  if (zod) { pkg.dependencies.zod = '3.25.76'; files[`src/forms/schema.${ext}`] = `import { z } from 'zod';\nexport const nameSchema = z.string().trim().min(1, 'Please enter a name.');\nexport const formSchema = z.object({ name: nameSchema });\n`; }
  if (formManagement === 'vee-validate') {
    pkg.dependencies['vee-validate'] = '4.15.1'; if (zod) pkg.dependencies['@vee-validate/zod'] = '4.15.1';
    const script = `import { ref } from 'vue';\nimport { useForm, useField } from 'vee-validate';\n${zod ? "import { toTypedSchema } from '@vee-validate/zod';\nimport { formSchema } from '@/forms/schema';\n" : ''}const message = ref('');\nconst { handleSubmit } = useForm({ initialValues: { name: '' }${zod ? ', validationSchema: toTypedSchema(formSchema)' : ''} });\nconst { value: name, errorMessage } = useField('name'${zod ? '' : ", value => String(value || '').trim() ? true : 'Please enter a name.'"});\nconst submit = handleSubmit(values => { message.value = 'Hello, ' + values.name.trim() + '!'; });`;
    example(files, 'FormExample', script, '<form class="integration-form" @submit.prevent="submit"><div class="integration-form-row"><div class="integration-field"><label for="form-name">Your name</label><input id="form-name" v-model="name" placeholder="Enter your name" :aria-invalid="!!errorMessage" :aria-describedby="errorMessage ? \'form-error\' : undefined" /></div><button class="integration-button" type="submit">Say hello <span aria-hidden="true">↗</span></button></div><p v-if="errorMessage" class="integration-error" id="form-error" role="alert">{{ errorMessage }}</p><p v-if="message" class="integration-success" role="status">{{ message }}</p></form>');
  }
  for (const item of tanstack) { if (!versions[item]) throw new Error(`Unsupported TanStack tool: ${item}`); const [name, version] = versions[item]; pkg.dependencies[name] = version; }
  if (tanstack.includes('query')) { plugin(files, main, "import { VueQueryPlugin } from '@tanstack/vue-query';", 'app.use(VueQueryPlugin);'); example(files, 'QueryExample', "import { useQuery } from '@tanstack/vue-query';\nconst { data, isPending, isError } = useQuery({ queryKey: ['greeting'], queryFn: async () => 'Ready to fetch and cache data.' });", '<div class="integration-query"><span class="integration-query-dot" aria-hidden="true"></span><p v-if="isPending" role="status">Loading…</p><p v-else-if="isError" role="alert">Unable to load.</p><p v-else>{{ data }}</p></div>'); }
  if (tanstack.includes('table')) example(files, 'TableExample', "import { useVueTable, getCoreRowModel, FlexRender } from '@tanstack/vue-table';\nconst data = [{ name: 'Plan the week', status: 'Ready' }, { name: 'Review progress', status: 'In progress' }];\nconst columns = [{ accessorKey: 'name', header: 'Task' }, { accessorKey: 'status', header: 'Status' }];\nconst table = useVueTable({ data, columns, getCoreRowModel: getCoreRowModel() });", '<div class="integration-table-scroll"><table class="integration-table"><thead><tr v-for="group in table.getHeaderGroups()" :key="group.id"><th v-for="header in group.headers" :key="header.id" scope="col"><FlexRender :render="header.column.columnDef.header" :props="header.getContext()" /></th></tr></thead><tbody><tr v-for="row in table.getRowModel().rows" :key="row.id"><td v-for="cell in row.getVisibleCells()" :key="cell.id"><span :class="cell.column.id === \'status\' ? \'integration-status\' : undefined"><FlexRender :render="cell.column.columnDef.cell" :props="cell.getContext()" /></span></td></tr></tbody></table></div>');
  if (tanstack.includes('form')) example(files, 'TanStackFormExample', `import { ref } from 'vue';\nimport { useForm } from '@tanstack/vue-form';\n${zod ? "import { nameSchema } from '@/forms/schema';\n" : ''}const message = ref('');\nconst form = useForm({ defaultValues: { name: '' }, onSubmit: ({ value }) => { message.value = 'Hello, ' + value.name.trim() + '!'; } });`, `<form class="integration-form" @submit.prevent="form.handleSubmit"><form.Field name="name" :validators="{ onChange: ${zod ? 'nameSchema' : "({ value }) => value.trim() ? undefined : 'Please enter a name.'"} }" v-slot="{ field }"><div class="integration-form-row"><div class="integration-field"><label for="tanstack-name">Your name</label><input id="tanstack-name" placeholder="Enter your name" :value="field.state.value" :aria-invalid="field.state.meta.errors.length > 0" :aria-describedby="field.state.meta.errors.length ? 'tanstack-name-error' : undefined" @input="field.handleChange($event.target.value); message = ''" @blur="field.handleBlur" /></div><button class="integration-button" type="submit">Say hello <span aria-hidden="true">↗</span></button></div><p v-if="field.state.meta.errors.length" id="tanstack-name-error" class="integration-error" role="alert">{{ field.state.meta.errors.map(error => typeof error === 'string' ? error : error.message).join(', ') }}</p></form.Field><p v-if="message" class="integration-success" role="status">{{ message }}</p></form>`);
  if (tanstack.includes('store')) example(files, 'TanStackStoreExample', "import { Store, useStore } from '@tanstack/vue-store';\nconst store = new Store({ count: 0 });\nconst count = useStore(store, state => state.count);\nfunction increment() { store.setState(state => ({ ...state, count: state.count + 1 })); }", '<div class="integration-counter"><p class="counter-value" aria-live="polite"><span class="counter-label">Shared count: </span>{{ count }}</p><button class="integration-button integration-button--outline" type="button" @click="increment">Add one <span aria-hidden="true">+</span></button></div>');
  if (tanstack.includes('virtual')) example(files, 'VirtualExample', "import { ref, computed } from 'vue';\nimport { useVirtualizer } from '@tanstack/vue-virtual';\nconst parent = ref(null);\nconst virtualizer = useVirtualizer(computed(() => ({ count: 1000, getScrollElement: () => parent.value, estimateSize: () => 40 })));", '<div ref="parent" class="integration-virtual" role="region" tabindex="0" aria-label="Virtualized list"><div :style="{height: virtualizer.getTotalSize() + \'px\', position: \'relative\'}"><div v-for="row in virtualizer.getVirtualItems()" :key="row.key" class="integration-virtual-row" :style="{position:\'absolute\',top:0,transform:`translateY(${row.start}px)`,height:row.size+\'px\'}"><span class="integration-row-number" aria-hidden="true">{{ String(row.index + 1).padStart(3, \'0\') }}</span> Item {{ row.index + 1 }}</div></div></div>');
  if (pwa) applyPwa(files, pkg, options, main, ext);
  if (testing === 'Vitest') applyTesting(files, pkg, options, ext);
  files['src/index.css'] += `
/* Optional integration examples */
.toolkit { width: min(1080px, calc(100% - 80px)); margin: 0 auto; padding: 34px 0 96px; }
.toolkit-heading { display: flex; align-items: flex-end; justify-content: space-between; gap: 24px; padding: 0 2px 28px; }
.toolkit-eyebrow { margin: 0 0 11px; color: #67826a; font-size: 10px; font-weight: 750; letter-spacing: .16em; }
.toolkit-eyebrow span { font-size: 13px; margin-right: 5px; }
.toolkit-heading h2 { margin: 0 0 9px; color: #20382c; font-size: clamp(29px, 3.2vw, 38px); font-weight: 750; letter-spacing: -.045em; line-height: 1.12; }
.toolkit-heading h2 em { color: #719271; font-family: Georgia, serif; font-weight: 400; }
.toolkit-heading p:not(.toolkit-eyebrow) { margin: 0; color: #6a7e6d; font-size: 14px; line-height: 1.6; }
.toolkit-badge { flex: none; border: 1px solid #dce9d9; border-radius: 999px; padding: 9px 13px; color: #69856d; background: #f6faf4; font-size: 9px; font-weight: 750; letter-spacing: .1em; white-space: nowrap; }
.toolkit-badge span { margin-left: 6px; font-size: 12px; }
.toolkit-grid { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 16px; align-items: stretch; }
.integration-example { display: block; min-width: 0; margin: 0; padding: 25px; border: 1px solid #e0e9dc; border-radius: 18px; background: #fff; color: #294d39; box-shadow: 0 12px 36px rgba(35, 63, 44, .045), 0 2px 5px rgba(35, 63, 44, .025); }
.integration-example:last-child:nth-child(odd) { grid-column: 1 / -1; }
.integration-heading { display: flex; align-items: flex-start; justify-content: space-between; gap: 12px; }
.integration-kicker { margin: 0 0 7px; color: #7d9a7d; font-size: 10px; font-weight: 750; letter-spacing: .14em; }
.integration-heading h3 { margin: 0; color: #20382c; font-size: 21px; font-weight: 700; letter-spacing: -.035em; line-height: 1.2; }
.integration-number { display: grid; place-items: center; width: 32px; height: 32px; flex: none; border: 1px solid #e6eee2; border-radius: 10px; background: #f7faf5; color: #8ea48b; font-size: 10px; font-weight: 700; }
.integration-description { margin: 9px 0 20px; color: #819081; font-size: 12px; line-height: 1.55; }
.integration-body { min-width: 0; }
.integration-query { display: flex; align-items: center; gap: 10px; min-height: 60px; padding: 14px; border: 1px solid #e4eee1; border-radius: 12px; background: #f6faf4; }
.integration-query p { margin: 0; color: #49654e; font-size: 13px; line-height: 1.45; }
.integration-query-dot { width: 8px; height: 8px; flex: none; border-radius: 50%; background: #7ca87b; box-shadow: 0 0 0 4px #e3f0df; }
.integration-table-scroll { overflow-x: auto; border: 1px solid #e7eee3; border-radius: 12px; }
.integration-table { width: 100%; border-collapse: collapse; font-size: 12px; text-align: left; }
.integration-table th { padding: 10px 13px; background: #f6f9f4; color: #819080; font-size: 10px; font-weight: 700; letter-spacing: .06em; text-align: left; text-transform: uppercase; }
.integration-table td { padding: 11px 13px; color: #455d49; border-top: 1px solid #edf2eb; text-align: left; }
.integration-table th:last-child, .integration-table td:last-child { width: 34%; }
.integration-status { display: inline-block; padding: 4px 8px; border-radius: 999px; color: #56765b; background: #edf5ea; font-size: 10px; font-weight: 700; white-space: nowrap; }
.integration-form { min-width: 0; }
.integration-form-row { display: flex; align-items: flex-end; gap: 10px; }
.integration-field { flex: 1; min-width: 0; }
.integration-field label { display: block; margin: 0 0 7px; color: #526c58; font-size: 12px; font-weight: 700; }
.integration-field input { display: block; box-sizing: border-box; width: 100%; min-width: 0; height: 44px; padding: 0 12px; border: 1px solid #dce8d9; border-radius: 10px; background: #fafcf9; color: #294d39; font: inherit; font-size: 13px; }
.integration-field input::placeholder { color: #9aaa99; }
.integration-field input[aria-invalid='true'] { border-color: #ba665e; }
.integration-button { display: inline-flex; align-items: center; justify-content: center; gap: 8px; flex: none; width: auto; min-height: 44px; padding: 0 15px; border: 1px solid #294d39; border-radius: 10px; background: #294d39; color: #fff; font: inherit; font-size: 12px; font-weight: 700; white-space: nowrap; cursor: pointer; }
.integration-button:hover { background: #36634a; }
.integration-button--outline { border-color: #d6e5d3; background: #f6faf4; color: #3f6448; }
.integration-button--outline:hover { background: #eaf4e6; }
.integration-button:focus-visible, .integration-field input:focus-visible, .integration-virtual:focus-visible { outline: 3px solid #759b78; outline-offset: 3px; }
.integration-error, .integration-success { margin: 7px 0 0; font-size: 12px; line-height: 1.45; }
.integration-error { color: #a3433a; }
.integration-success { color: #517a58; }
.integration-counter { display: flex; align-items: flex-end; justify-content: space-between; gap: 12px; min-height: 69px; }
.counter-value { margin: 0; color: #294d39; font-size: 27px; font-weight: 700; line-height: 1.05; }
.counter-label { display: block; margin-bottom: 8px; color: #789078; font-size: 10px; font-weight: 700; letter-spacing: .08em; text-transform: uppercase; }
.integration-virtual { height: 160px; overflow: auto; border: 1px solid #e6eee3; border-radius: 12px; }
.integration-virtual-row { display: flex; align-items: center; gap: 12px; width: 100%; padding: 0 13px; border-bottom: 1px solid #edf2eb; color: #455d49; font-size: 12px; }
.integration-row-number { color: #a0b39d; font-size: 10px; font-weight: 700; }
.router-shell { min-height: 100vh; }
.router-header { width: min(1160px, calc(100% - 80px)); margin: 0 auto; }
.router-nav { display: flex; align-items: center; gap: 3px; padding: 4px; border: 1px solid #dfe9dc; border-radius: 13px; background: #f0f5ee; }
.router-nav a { padding: 10px 15px; border-radius: 9px; color: #526c58; font-size: 12px; font-weight: 700; text-decoration: none; }
.router-nav a.is-active { background: #fff; color: #20382c; box-shadow: 0 1px 4px #20382c14; }
.router-nav a:focus-visible, .about-back:focus-visible { outline: 3px solid #759b78; outline-offset: 3px; }
.about-page { min-height: calc(100vh - 80px); }
.router-about { width: min(832px, calc(100% - 80px)); flex: 1; margin: 66px auto 100px; }
.router-about h1 { margin: 0 0 16px; color: #20382c; font-size: clamp(34px, 4vw, 48px); font-weight: 750; letter-spacing: -.045em; line-height: 1.12; }
.router-about p { max-width: 490px; margin: 0 0 30px; color: #526c58; font-size: 14px; line-height: 1.8; }
.router-about code { padding: 2px 5px; border-radius: 5px; background: #eaf2e8; font-size: 13px; }
.about-back { color: #294d39; font-size: 13px; font-weight: 700; text-underline-offset: 4px; }
@media (max-width: 800px) { .toolkit { width: min(600px, calc(100% - 48px)); padding: 22px 0 72px; } .toolkit-grid { grid-template-columns: minmax(0, 1fr); } .integration-example:last-child:nth-child(odd) { grid-column: auto; } }
@media (max-width: 480px) { .toolkit { width: calc(100% - 36px); } .toolkit-heading { align-items: flex-start; flex-direction: column; gap: 16px; } .integration-example { padding: 20px; } .router-header { width: calc(100% - 36px); } .router-about { width: calc(100% - 48px); margin: 54px auto 80px; } .router-nav a { padding: 9px 11px; } }
@media (max-width: 350px) { .integration-form-row { align-items: stretch; flex-direction: column; } .integration-button { align-self: flex-start; } }
`;
  files['README.md'] += `\n## Optional integrations\n\n- Router: ${router ? 'Vue Router with home and about routes.' : 'none'}\n- State: ${tanstack.includes('store') ? 'TanStack Store' : stateManagement}.\n- Forms: ${tanstack.includes('form') ? 'TanStack Form' : formManagement}; Zod: ${zod ? 'enabled' : 'disabled'}.\n- TanStack: ${tanstack.join(', ') || 'none'}.\n- Formatter: ${formatter}. Axios: ${axios ? 'enabled, configured in src/lib/http-client' : 'disabled'}.\n${graphify ? '- Graphify is a separate Python tool: install with `pipx install graphifyy`, then run `npm run graphify:build`.\n' : ''}\nExamples in \`src/examples/\` can be adapted or removed.\n`;
}

function applyPwa(files, pkg, options, main, ext) {
  const strategy = options.pwaStrategy ?? 'generateSW', update = options.pwaUpdate ?? 'prompt';
  pkg.devDependencies['vite-plugin-pwa'] = '1.2.0'; pkg.devDependencies['workbox-window'] = '7.4.0';
  const settings = `VitePWA({ strategies: '${strategy}', registerType: '${update}'${strategy === 'injectManifest' ? `, srcDir: 'src', filename: 'sw.${ext}'` : ''}, manifest: { name: ${JSON.stringify(options.projectName)}, short_name: ${JSON.stringify(options.projectName)}, description: 'A focused task list', theme_color: '#244130', background_color: '#f5f6f2', display: 'standalone', start_url: '.', scope: './', icons: [{ src: 'pwa-192x192.png', sizes: '192x192', type: 'image/png' }, { src: 'pwa-512x512.png', sizes: '512x512', type: 'image/png' }] } })`;
  files['vite.config.js'] = `import { VitePWA } from 'vite-plugin-pwa';\n` + files['vite.config.js'].replace(/plugins: \[([^\]]*)\]/, (_, plugins) => `plugins: [${plugins}, ${settings}]`);
  files['public/pwa-192x192.png'] = icon(192); files['public/pwa-512x512.png'] = icon(512);
  files['index.html'] = files['index.html'].replace('</head>', '<meta name="theme-color" content="#244130" /></head>');
  if (options.language === 'TypeScript') files['src/vite-env.d.ts'] += '/// <reference types="vite-plugin-pwa/client" />\n/// <reference types="vite-plugin-pwa/vue" />\n';
  if (update === 'prompt') {
    files['src/examples/PwaPrompt.vue'] = `<script setup>\nimport { useRegisterSW } from 'virtual:pwa-register/vue';\nconst { needRefresh, updateServiceWorker } = useRegisterSW({ immediate: true });\n</script>\n<template><aside v-if="needRefresh" class="pwa-prompt" role="status"><p>A new version is available.</p><button type="button" @click="updateServiceWorker(true)">Update now</button><button type="button" @click="needRefresh = false">Later</button></aside></template>\n`;
    mount(files, 'PwaPrompt', false);
    files['src/index.css'] += '\n.pwa-prompt{position:fixed;right:1rem;bottom:1rem;z-index:20;padding:1rem;background:white;border:1px solid #dce5d7;border-radius:12px;box-shadow:0 12px 32px #20342b24}.pwa-prompt button{margin-right:.5rem;padding:.5rem}\n';
  } else files[main] = `import { registerSW } from 'virtual:pwa-register';\n` + files[main].replace('// ARCHKIT_PLUGINS', 'registerSW({ immediate: true });\n// ARCHKIT_PLUGINS');
  if (strategy === 'injectManifest') {
    Object.assign(pkg.devDependencies, { 'workbox-core': '7.4.0', 'workbox-precaching': '7.4.0', 'workbox-routing': '7.4.0' });
    files[`src/sw.${ext}`] = `${options.language === 'TypeScript' ? '/// <reference lib="webworker" />\ndeclare const self: ServiceWorkerGlobalScope & { __WB_MANIFEST: Array<{ url: string; revision: string | null } | string> };\n' : ''}import { clientsClaim } from 'workbox-core';\nimport { cleanupOutdatedCaches, createHandlerBoundToURL, precacheAndRoute } from 'workbox-precaching';\nimport { NavigationRoute, registerRoute } from 'workbox-routing';\nprecacheAndRoute(self.__WB_MANIFEST);\ncleanupOutdatedCaches();\nregisterRoute(new NavigationRoute(createHandlerBoundToURL(\`${'${import.meta.env.BASE_URL}'}index.html\`)));\n${update === 'autoUpdate' ? 'self.skipWaiting();' : "self.addEventListener('message', event => { if (event.data && event.data.type === 'SKIP_WAITING') self.skipWaiting(); });"}\nclientsClaim();\n`;
  }
  files['README.md'] += `\n## PWA\n\nUses [Vite PWA for Vue](https://vite-pwa-org.netlify.app/examples/vue), ${strategy}, and ${update} updates. Run \`npm run build\` and \`npm run preview\` to test on localhost. Service workers require HTTPS outside localhost. ${update === 'autoUpdate' ? 'Automatic reload can discard unsaved changes.' : 'The update prompt lets users choose when to reload.'}\n`;
}

function applyTesting(files, pkg, options, ext) {
  Object.assign(pkg.devDependencies, { vitest: '4.1.12', jsdom: '26.1.0', '@vue/test-utils': '2.4.6' });
  pkg.engines.node = '^20.19.0 || ^22.12.0 || >=24.0.0';
  pkg.overrides = { ...pkg.overrides, '@vitejs/devtools-vitest': { vitest: '4.1.12' } };
  pkg.scripts.test = 'vitest'; pkg.scripts['test:run'] = 'vitest run';
  files['vitest.config.js'] = "import { mergeConfig } from 'vite';\nimport { defineConfig } from 'vitest/config';\nimport viteConfig from './vite.config.js';\nexport default mergeConfig(viteConfig, defineConfig({ test: { environment: 'jsdom' } }));\n";
  const component = Object.keys(files).find(k => k.endsWith('.vue') && files[k].includes('aria-label="Task list"'));
  if (!component) throw new Error('Cannot locate starter task component for tests.');
  files[`src/test/tasks.test.${ext}`] = `import { describe, expect, it } from 'vitest';\nimport { mount } from '@vue/test-utils';\nimport TaskWorkspace from '@/${component.slice(4)}';\n\ndescribe('task list', () => {\n  it('adds and completes a task', async () => {\n    const wrapper = mount(TaskWorkspace);\n    await wrapper.get('#task-title').setValue('Read a book');\n    await wrapper.get('form').trigger('submit');\n    expect(wrapper.text()).toContain('Read a book');\n    await wrapper.get('[aria-label="Mark complete: Read a book"]').trigger('click');\n    expect(wrapper.text()).toContain('1 of 1 done');\n  });\n});\n`;
  files['README.md'] += '\n## Testing\n\nRun `npm test` for watch mode or `npm run test:run` for a single run. Vitest and Vue Test Utils test the task component in jsdom. Node 23 is not supported by Vitest; use Node 20.19+, 22.12+, or 24+. Update the targeted npm override for `@vitejs/devtools-vitest` when upgrading Vitest.\n';
}
