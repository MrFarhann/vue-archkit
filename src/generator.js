import { lstat, mkdir, open, readdir, unlink, rmdir } from 'node:fs/promises';
import path from 'node:path';
import { architectureFiles } from './architectures.js';
import { appStyles } from './styles.js';
import { applyVueIntegrations } from './vue-integrations.js';

const architectures = ['Type-Based', 'Feature-Based', 'Domain-Based', 'Feature-Sliced Design (FSD)', 'Atomic Design'];
const namings = ['kebab-case', 'camelCase', 'PascalCase', 'snake_case', 'UPPER_CASE'];
const json = (value) => `${JSON.stringify(value, null, 2)}\n`;

export function validateProjectName(name) {
  if (typeof name !== 'string' || name.length > 214 || !/^[a-z0-9][a-z0-9._-]*$/.test(name) || /^(?:node_modules|favicon\.ico|con|prn|aux|nul|com[1-9]|lpt[1-9])(?:\.|$)/i.test(name) || name.endsWith('.')) throw new Error('Project name must be a valid lowercase npm package name and a single safe folder name (for example, my-app).');
  return name;
}

export async function generateProject(input) {
  const options = { pwa: false, pwaStrategy: 'generateSW', pwaUpdate: 'prompt', router: false, formatter: 'None', esbuild: false, axios: false, graphify: false, testing: 'None', stateManagement: 'none', formManagement: 'none', zod: false, tanstack: [], ...input };
  const { projectName, targetDir, architecture, naming, language, tailwind, shadcn } = options;
  validateProjectName(projectName);
  if (!targetDir || !architectures.includes(architecture) || !namings.includes(naming) || !['JavaScript', 'TypeScript'].includes(language) || typeof tailwind !== 'boolean' || typeof shadcn !== 'boolean' || (shadcn && !tailwind)) throw new Error('Invalid project options.');
  if (['pwa', 'router', 'esbuild', 'axios', 'graphify', 'zod'].some(key => typeof options[key] !== 'boolean') || !['generateSW', 'injectManifest'].includes(options.pwaStrategy) || !['prompt', 'autoUpdate'].includes(options.pwaUpdate) || !['Biome', 'Prettier', 'None'].includes(options.formatter) || (options.esbuild && options.formatter !== 'Prettier') || !['Vitest', 'None'].includes(options.testing) || !['none', 'pinia'].includes(options.stateManagement) || !['none', 'vee-validate'].includes(options.formManagement)) throw new Error('Invalid integration options.');
  if (!Array.isArray(options.tanstack) || options.tanstack.some(x => !['query', 'table', 'form', 'virtual', 'store'].includes(x)) || new Set(options.tanstack).size !== options.tanstack.length || (options.tanstack.includes('store') && options.stateManagement !== 'none') || (options.tanstack.includes('form') && options.formManagement !== 'none')) throw new Error('Invalid TanStack selection or conflicting integration.');
  if (options.useExistingDirectory !== undefined && typeof options.useExistingDirectory !== 'boolean') throw new Error('Invalid project options.');
  const ts = language === 'TypeScript';
  const mod = ts ? 'ts' : 'js';
  const pkg = { name: projectName, private: true, version: '0.0.0', type: 'module', engines: { node: '^20.19.0 || >=22.12.0' }, scripts: { dev: 'vite', build: ts ? 'vue-tsc --noEmit && vite build' : 'vite build', preview: 'vite preview' }, dependencies: { vue: '3.5.46' }, devDependencies: { '@vitejs/plugin-vue': '6.0.11', vite: '7.3.8', ...(ts ? { typescript: '5.9.3', 'vue-tsc': '3.2.5' } : {}) } };
  const { files: architectureSources } = architectureFiles(options);
  const files = {
    'package.json': json(pkg),
    '.gitignore': 'node_modules\ndist\n*.local\n',
    'pnpm-workspace.yaml': 'packages:\n  - .\nallowBuilds:\n  esbuild: true\n  vue-demi: true\nonlyBuiltDependencies:\n  - esbuild\n  - vue-demi\n',
    'index.html': `<!doctype html>\n<html lang="en"><head><meta charset="UTF-8" /><meta name="viewport" content="width=device-width, initial-scale=1.0" /><title>${projectName}</title></head><body><div id="app"></div><script type="module" src="/src/main.${mod}"></script></body></html>\n`,
    'vite.config.js': "import { defineConfig } from 'vite';\nimport vue from '@vitejs/plugin-vue';\nimport { fileURLToPath, URL } from 'node:url';\n\nexport default defineConfig({\n  plugins: [vue()],\n  resolve: { alias: { '@': fileURLToPath(new URL('./src', import.meta.url)) } },\n});\n",
    [`src/main.${mod}`]: "import { createApp } from 'vue';\nimport App from './App.vue';\nimport './index.css';\n\nconst app = createApp(App);\n// ARCHKIT_PLUGINS\napp.mount('#app');\n",
    'src/index.css': appStyles(tailwind),
    [ts ? 'tsconfig.json' : 'jsconfig.json']: json({ compilerOptions: { target: 'ES2022', useDefineForClassFields: true, lib: ['ES2022', 'DOM', 'DOM.Iterable'], module: 'ESNext', skipLibCheck: true, moduleResolution: 'Bundler', allowImportingTsExtensions: true, resolveJsonModule: true, isolatedModules: true, noEmit: true, strict: true, baseUrl: '.', paths: { '@/*': ['./src/*'] } }, include: ['src/**/*.js', 'src/**/*.ts', 'src/**/*.d.ts', 'src/**/*.vue'] }),
    'src/vite-env.d.ts': '/// <reference types="vite/client" />\n' + (ts ? "\ndeclare module '*.vue' {\n  import type { DefineComponent } from 'vue';\n  const component: DefineComponent;\n  export default component;\n}\n" : ''),
    'README.md': `# ${projectName}\n\nA Vue 3 + Vite task starter using **${architecture}**, ${language} and ${shadcn ? 'shadcn-vue with Tailwind CSS' : tailwind ? 'Tailwind CSS' : 'plain CSS'}.\n\n## Run\n\nUse Node.js 20.19+ in the 20.x line or 22.12+.\n\n\`\`\`sh\nnpm install\nnpm run dev\n\`\`\`\n\nAlternatively, run \`pnpm install\` and \`pnpm dev\`. The generated pnpm configuration allows install scripts for esbuild and vue-demi. Other dependencies with install scripts still require review.\n\nRun \`npm run build\` for production and \`npm run preview\` to preview it. The task list is an in-memory example. See PROJECT_STRUCTURE.md for generated files and dependencies.\n`,
    ...architectureSources,
  };
  applyVueIntegrations(files, pkg, options);
  files['package.json'] = json(pkg);
  files['PROJECT_STRUCTURE.md'] = `# Project structure\n\nArchitecture: **${architecture}**; language: **${language}**; naming: **${naming}**.\n\n## Files\n\n${[...Object.keys(files), 'PROJECT_STRUCTURE.md'].sort().map(f => `- \`${f}\``).join('\n')}\n\n## Dependencies\n\n${Object.entries({ ...pkg.dependencies, ...pkg.devDependencies }).map(([name, version]) => `- \`${name}@${version}\``).join('\n')}\n\n## Commands\n\n${Object.entries(pkg.scripts).map(([name, command]) => `- \`npm run ${name}\`: \`${command}\``).join('\n')}\n`;
  const target = path.resolve(targetDir); const createdFiles = []; const createdDirs = [];
  try {
    if (options.useExistingDirectory) { const stat = await lstat(target); if (!stat.isDirectory() || (await readdir(target)).length) throw new Error(`Destination must be an empty directory: ${target}`); }
    else { await mkdir(target); createdDirs.push(target); }
    for (const [relative, content] of Object.entries(files)) {
      const dest = path.resolve(target, relative);
      if (!dest.startsWith(target + path.sep)) throw new Error('Unsafe template path.');
      let current = target;
      for (const part of path.relative(target, path.dirname(dest)).split(path.sep).filter(Boolean)) { current = path.join(current, part); if (!createdDirs.includes(current)) { await mkdir(current); createdDirs.push(current); } }
      const handle = await open(dest, 'wx'); createdFiles.push(dest);
      try { await handle.writeFile(content); } finally { await handle.close(); }
    }
  } catch (error) {
    for (const file of createdFiles.reverse()) await unlink(file).catch(() => {});
    for (const dir of createdDirs.reverse()) await rmdir(dir).catch(() => {});
    if (error.code === 'EEXIST' && createdDirs.length === 0) throw new Error(`Destination already exists: ${target}`);
    throw error;
  }
  return target;
}
