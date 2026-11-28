import path from 'node:path';

export const starterFooter = `<footer class="footer">
  <div class="footer-attribution"><p class="footer-copy">A little progress goes a long way <span aria-hidden="true">✳</span></p><p class="footer-credit">Developed by <a href="https://github.com/MrFarhann" target="_blank" rel="noopener noreferrer">Farhan (@MrFarhann)</a></p></div>
  <nav class="footer-links" aria-label="Project links"><a href="https://github.com/MrFarhann/vue-archkit" target="_blank" rel="noopener noreferrer">Vue ArchKit ↗</a><a href="https://vuejs.org/" target="_blank" rel="noopener noreferrer">Vue ↗</a><a href="https://vite.dev/" target="_blank" rel="noopener noreferrer">Vite ↗</a></nav>
</footer>`;

/** Generate a Vue task app with feature wiring adapted to each architecture. */
export function architectureFiles({ architecture, language, naming, shadcn = false }) {
  const ts = language === 'TypeScript';
  const ext = ts ? 'ts' : 'js';
  const setup = ts ? '<script setup lang="ts">' : '<script setup>';
  const name = (value) => {
    const words = value.replace(/([a-z0-9])([A-Z])/g, '$1 $2').split(/[\s_-]+/).filter(Boolean).map((word) => word.toLowerCase());
    const cap = (word) => word[0].toUpperCase() + word.slice(1);
    return naming === 'camelCase' ? words[0] + words.slice(1).map(cap).join('') : naming === 'PascalCase' ? words.map(cap).join('') : naming === 'snake_case' ? words.join('_') : naming === 'UPPER_CASE' ? words.join('_').toUpperCase() : words.join('-');
  };
  const configs = {
    'Type-Based': { model: ['utils'], hook: ['composables'], ui: ['components'] },
    'Feature-Based': { model: ['features', 'tasks', 'model'], hook: ['features', 'tasks', 'composables'], ui: ['features', 'tasks', 'components'] },
    'Domain-Based': { model: ['domain', 'tasks', 'model'], hook: ['domain', 'tasks', 'composables'], ui: ['domain', 'tasks', 'ui'] },
    'Feature-Sliced Design (FSD)': { model: ['entities', 'task', 'model'], hook: ['features', 'tasks', 'model'], ui: ['features', 'tasks', 'ui'] },
    'Atomic Design': { model: ['models'], hook: ['composables'], ui: ['components', 'organisms'] },
  };
  const config = configs[architecture];
  if (!config) throw new Error('Unknown architecture.');
  const file = (dirs, base, extension) => `src/${dirs.map(name).join('/')}/${name(base)}.${extension}`;
  const model = file(config.model, 'task model', ext);
  const hook = file(config.hook, 'use tasks', ext);
  const workspace = file(config.ui, 'task workspace', 'vue');
  const shadcnImports = shadcn ? "import Button from '@/components/ui/button/Button.vue';\nimport Input from '@/components/ui/input/Input.vue';\nimport Card from '@/components/ui/card/Card.vue';\n" : '';
  const rel = (from, to) => { let p = path.posix.relative(path.posix.dirname(from), to); if (!p.startsWith('.')) p = './' + p; return p.replace(/\.(ts|js)$/, ''); };
  const files = {};
  files[model] = `${ts ? 'export type Task = { id: string; title: string; completed: boolean };\n\n' : ''}export function createTask(title${ts ? ': string' : ''})${ts ? ': Task' : ''} {\n  return { id: crypto.randomUUID(), title, completed: false };\n}\n\nexport function toggleTask(task${ts ? ': Task' : ''})${ts ? ': Task' : ''} {\n  return { ...task, completed: !task.completed };\n}\n`;
  files[hook] = `import { ref, computed } from 'vue';\nimport { createTask, toggleTask${ts ? ', type Task' : ''} } from '${rel(hook, model)}';\n\nexport function useTasks() {\n  const tasks = ref${ts ? '<Task[]>' : ''}([]);\n  const completedCount = computed(() => tasks.value.filter((task) => task.completed).length);\n  function addTask(title${ts ? ': string' : ''}) {\n    const trimmed = title.trim();\n    if (trimmed) tasks.value.push(createTask(trimmed));\n  }\n  function changeTask(id${ts ? ': string' : ''}) {\n    tasks.value = tasks.value.map((task) => task.id === id ? toggleTask(task) : task);\n  }\n  return { tasks, completedCount, addTask, changeTask };\n}\n`;
  files[workspace] = `${setup}\nimport { ref } from 'vue';\nimport { useTasks } from '${rel(workspace, hook)}';\n${shadcnImports}\nconst { tasks, completedCount, addTask, changeTask } = useTasks();\nconst title = ref('');\nfunction submit() {\n  if (!title.value.trim()) return;\n  addTask(title.value);\n  title.value = '';\n}\n</script>\n\n<template>\n  <${shadcn ? 'Card' : 'section'} class="workspace" aria-label="Task list">\n    <div class="section-heading"><div class="workspace-intro"><p class="section-kicker">YOUR WORKSPACE</p><h2>Today’s list<span>.</span></h2><p class="workspace-helper">One thing at a time. You’ve got this.</p></div><span class="task-count">{{ tasks.length }} {{ tasks.length === 1 ? 'task' : 'tasks' }}</span></div>\n    <form class="task-form" @submit.prevent="submit"><label class="sr-only" for="task-title">New task</label><div class="input-wrap"><span aria-hidden="true">+</span><${shadcn ? 'Input' : 'input'} id="task-title" v-model="title" class="task-input" placeholder="What would you like to do?" /></div><${shadcn ? 'Button' : 'button'} class="add-button" type="submit">Add task <span aria-hidden="true">↗</span></${shadcn ? 'Button' : 'button'}></form>\n    <p class="task-form-hint">Give your next task a little space.</p>\n    <div class="list-heading"><p class="list-label">YOUR TASKS</p><span class="list-count" aria-live="polite">{{ completedCount }} of {{ tasks.length }} done</span></div>\n    <div v-if="!tasks.length" class="empty"><span class="empty-icon" aria-hidden="true">✳</span><p class="empty-title">A clear space to begin.</p><p class="empty-copy">Add a task above and make room for what matters.</p></div>\n    <ul v-else class="task-list"><li v-for="task in tasks" :key="task.id" class="task-row"><span class="task-title" :class="{ completed: task.completed }">{{ task.title }}</span><button class="toggle" type="button" :aria-pressed="task.completed" :aria-label="(task.completed ? 'Mark incomplete: ' : 'Mark complete: ') + task.title" @click="changeTask(task.id)">{{ task.completed ? 'Undo' : 'Done' }}</button></li></ul>\n  </${shadcn ? 'Card' : 'section'}>\n</template>\n`;
  if (architecture === 'Atomic Design') {
    const atom = file(['components', 'atoms'], 'task toggle', 'vue');
    const molecule = file(['components', 'molecules'], 'task row', 'vue');
    files[atom] = `${setup}\n${ts ? "defineProps<{ title: string; completed: boolean }>();\ndefineEmits<{ toggle: [] }>();" : "defineProps({ title: { type: String, required: true }, completed: Boolean });\ndefineEmits(['toggle']);"}\n</script>\n<template><button class="toggle" type="button" :aria-pressed="completed" :aria-label="(completed ? 'Mark incomplete: ' : 'Mark complete: ') + title" @click="$emit('toggle')">{{ completed ? 'Undo' : 'Done' }}</button></template>\n`;
    files[molecule] = `${setup}\nimport TaskToggle from '${rel(molecule, atom)}';\n${ts ? `import type { Task } from '${rel(molecule, model)}';\ndefineProps<{ task: Task }>();\ndefineEmits<{ toggle: [id: string] }>();` : "defineProps({ task: { type: Object, required: true } });\ndefineEmits(['toggle']);"}\n</script>\n<template><li class="task-row"><span class="task-title" :class="{ completed: task.completed }">{{ task.title }}</span><TaskToggle :title="task.title" :completed="task.completed" @toggle="$emit('toggle', task.id)" /></li></template>\n`;
    files[workspace] = files[workspace].replace("import { ref } from 'vue';", `import { ref } from 'vue';\nimport TaskRow from '${rel(workspace, molecule)}';`).replace('<li v-for="task in tasks" :key="task.id" class="task-row"><span class="task-title" :class="{ completed: task.completed }">{{ task.title }}</span><button class="toggle" type="button" :aria-pressed="task.completed" :aria-label="(task.completed ? \'Mark incomplete: \' : \'Mark complete: \') + task.title" @click="changeTask(task.id)">{{ task.completed ? \'Undo\' : \'Done\' }}</button></li>', '<TaskRow v-for="task in tasks" :key="task.id" :task="task" @toggle="changeTask" />');
  }
  files['src/App.vue'] = `${setup}\nimport TaskWorkspace from '${rel('src/App.vue', workspace)}';\n// ARCHKIT_IMPORTS\n</script>\n\n<template>\n  <div class="page-shell">\n    <header class="topbar"><a class="brand" href="/" aria-label="Daymark home"><span class="brand-mark" aria-hidden="true">✳</span><span class="brand-copy"><span class="brand-name">daymark<span>.</span></span><span class="brand-caption">A LITTLE SPACE FOR YOU</span></span></a><span class="topbar-badge"><span class="topbar-status-dot" aria-hidden="true"></span> YOUR DAILY SPACE</span></header>\n    <main class="app"><section class="hero"><p class="eyebrow"><span aria-hidden="true">✳</span> MAKE SPACE FOR WHAT MATTERS</p><h1 class="hero-title">A little less noise.<br /><em>A little more focus.</em></h1><p class="hero-copy">A quiet place for the things on your mind. Write them down, take a breath, and start wherever you are.</p><p class="hero-meta"><span class="hero-meta-dot" aria-hidden="true"></span> SMALL STEPS, EVERY DAY</p></section><TaskWorkspace /></main>\n    <!-- ARCHKIT_EXAMPLES -->\n    ${starterFooter}\n  </div>\n</template>\n`;
  return { files, appPath: 'App.vue' };
}
