#!/usr/bin/env node
import { lstat, readdir } from 'node:fs/promises';
import path from 'node:path';
import { checkbox, confirm, input, select } from '@inquirer/prompts';
import { generateProject, validateProjectName } from '../src/generator.js';

const help = `Usage: create-vue-archkit [project-name]\n\nCreate a Vue 3 + Vite project with your choice of architecture.\n\nOptions:\n  -h, --help  Show this help\n\nExamples:\n  npm create vue-archkit@latest my-app\n  npx create-vue-archkit@latest my-app\n  npx create-vue-archkit@latest .`;
const choose = (message, choices) => select({ message, choices });
const yesNo = (message, initial = false) => choose(message, initial ? [{ name: 'Yes', value: true }, { name: 'No', value: false }] : [{ name: 'No', value: false }, { name: 'Yes', value: true }]);
const names = (values) => values.map(value => ({ name: value, value }));
async function main() {
  const args = process.argv.slice(2);
  if (args.includes('--help') || args.includes('-h')) { console.log(help); return; }
  if (args.length > 1 || args[0]?.startsWith('-')) throw new Error('Expected at most one project name. Use --help for usage.');
  const useExistingDirectory = ['.', './', '.\\'].includes(args[0]);
  const projectName = useExistingDirectory ? path.basename(process.cwd()) : (args[0] ?? await input({ message: 'What is your project name?', validate(value) { try { validateProjectName(value); return true; } catch (error) { return error.message; } } }));
  try { validateProjectName(projectName); } catch (error) { if (useExistingDirectory) throw new Error(`Current directory name "${projectName}" is not a valid project name. Rename it or create a new folder.`); throw error; }
  const targetDir = useExistingDirectory ? process.cwd() : path.resolve(process.cwd(), projectName);
  if (useExistingDirectory && (await readdir(targetDir)).length) throw new Error(`Current directory is not empty: ${targetDir}`);
  if (!useExistingDirectory) { try { await lstat(targetDir); throw new Error(`Destination already exists: ${targetDir}`); } catch (error) { if (error.code !== 'ENOENT') throw error; } }
  const pwa = await yesNo('Do you want a Progressive Web App (PWA)?');
  const pwaStrategy = pwa ? await choose('Which service worker strategy do you want?', [{ name: 'generateSW — generate the worker automatically', value: 'generateSW' }, { name: 'injectManifest — use a custom worker', value: 'injectManifest' }]) : 'generateSW';
  const pwaUpdate = pwa ? await choose('How should the app update?', [{ name: 'Prompt — let users choose', value: 'prompt' }, { name: 'Auto update — unsaved changes may be lost', value: 'autoUpdate' }]) : 'prompt';
  const architecture = await choose('Which architecture do you want?', names(['Type-Based', 'Feature-Based', 'Domain-Based', 'Feature-Sliced Design (FSD)', 'Atomic Design']));
  const naming = await choose('Which file and folder naming convention do you want?', names(['kebab-case', 'camelCase', 'PascalCase', 'snake_case', 'UPPER_CASE']));
  const language = await choose('Which language do you want?', names(['TypeScript', 'JavaScript']));
  const tailwind = await yesNo('Do you want Tailwind CSS?');
  const shadcn = tailwind ? await yesNo('Do you want shadcn-vue?') : false;
  const router = await yesNo('Do you want Vue Router?');
  const formatter = await choose('Which formatter do you want?', names(['Biome', 'Prettier', 'None']));
  const esbuild = formatter === 'Prettier' ? await yesNo('Do you want esbuild as a direct dependency? (Vite already uses esbuild)') : false;
  const axios = await yesNo('Do you want Axios?');
  const graphify = await yesNo('Do you want Graphify?');
  const testing = await choose('Which testing tools do you want?', [{ name: 'Vitest + Vue Test Utils (Recommended)', value: 'Vitest' }, { name: 'No testing tools', value: 'None' }]);
  const tanstack = await checkbox({ message: 'Which TanStack Vue tools do you want?', choices: ['query', 'table', 'form', 'virtual', 'store'].map(value => ({ name: value[0].toUpperCase() + value.slice(1), value })), instructions: 'Use space to select, enter to continue.' });
  const formManagement = tanstack.includes('form') ? 'none' : await choose('Which form management library do you want?', [{ name: 'No form library', value: 'none' }, { name: 'vee-validate', value: 'vee-validate' }]);
  const zod = await yesNo('Do you want Zod schema validation?');
  const stateManagement = tanstack.includes('store') ? 'none' : await choose('Which state management library do you want?', [{ name: 'No state management', value: 'none' }, { name: 'Pinia', value: 'pinia' }]);
  console.log(`\nProject: ${projectName}\nDestination: ${targetDir}\nPWA: ${pwa ? `${pwaStrategy}, ${pwaUpdate}` : 'No'}\nArchitecture: ${architecture}\nNaming: ${naming}\nLanguage: ${language}\nTailwind: ${tailwind ? 'Yes' : 'No'}\nshadcn-vue: ${shadcn ? 'Yes' : 'No'}\nVue Router: ${router ? 'Yes' : 'No'}\nFormatter: ${formatter}\nesbuild: ${esbuild ? 'Yes' : 'No'}\nAxios: ${axios ? 'Yes' : 'No'}\nGraphify: ${graphify ? 'Yes' : 'No'}\nTesting: ${testing}\nTanStack: ${tanstack.join(', ') || 'None'}\nForms: ${tanstack.includes('form') ? 'TanStack Form' : formManagement}\nZod: ${zod ? 'Yes' : 'No'}\nState: ${tanstack.includes('store') ? 'TanStack Store' : stateManagement}\n`);
  if (!await confirm({ message: 'Create this project?', default: true })) { console.log('Project creation cancelled.'); return; }
  await generateProject({ projectName, targetDir, useExistingDirectory, pwa, pwaStrategy, pwaUpdate, architecture, naming, language, tailwind, shadcn, router, formatter, esbuild, axios, graphify, testing, tanstack, formManagement, zod, stateManagement });
  console.log(`\nProject created successfully. Next steps:\n\n${useExistingDirectory ? '' : `  cd ${projectName}\n`}  npm install\n  npm run dev\n`);
}
main().catch((error) => { if (error.name === 'ExitPromptError' || error.name === 'AbortError') { console.log('\nProject creation cancelled.'); return; } console.error(`Error: ${error.message}`); process.exitCode = 1; });
