import { readFileSync } from 'node:fs';

const license = readFileSync(new URL('./licenses/shadcn-vue.txt', import.meta.url), 'utf8');

/** Install adapted shadcn-vue components and their Vite/Tailwind CLI configuration. */
export function applyVueShadcn(files, pkg, options) {
  if (!options.shadcn) return;
  const ts = options.language === 'TypeScript';
  const ext = ts ? 'ts' : 'js';
  Object.assign(pkg.dependencies, { 'reka-ui': '2.12.0', clsx: '2.1.1', 'tailwind-merge': '3.7.1', 'class-variance-authority': '0.7.1' });
  files['components.json'] = JSON.stringify({ $schema: 'https://shadcn-vue.com/schema.json', style: 'new-york', typescript: ts, tailwind: { config: '', css: 'src/index.css', baseColor: 'neutral', cssVariables: true }, aliases: { components: '@/components', utils: '@/lib/utils', ui: '@/components/ui', lib: '@/lib', composables: '@/composables' }, iconLibrary: 'lucide' }, null, 2) + '\n';
  files[`src/lib/utils.${ext}`] = `import { clsx${ts ? ', type ClassValue' : ''} } from 'clsx';\nimport { twMerge } from 'tailwind-merge';\n\nexport function cn(...inputs${ts ? ': ClassValue[]' : ''}) { return twMerge(clsx(inputs)); }\n`;
  files['src/components/ui/button/Button.vue'] = `<script setup${ts ? ' lang="ts"' : ''}>
import { Primitive } from 'reka-ui';
import { cva } from 'class-variance-authority';
import { cn } from '@/lib/utils';
${ts ? "import type { HTMLAttributes } from 'vue';\nimport type { PrimitiveProps } from 'reka-ui';\ninterface Props extends PrimitiveProps { variant?: 'default' | 'outline' | 'secondary' | 'ghost' | 'destructive' | 'link'; size?: 'default' | 'sm' | 'lg' | 'icon'; class?: HTMLAttributes['class'] }\nconst props = withDefaults(defineProps<Props>(), { as: 'button', variant: 'default', size: 'default' });" : "const props = defineProps({ as: { type: String, default: 'button' }, asChild: { type: Boolean, default: false }, variant: { type: String, default: 'default' }, size: { type: String, default: 'default' }, class: { default: undefined } });"}
const variants = cva('inline-flex items-center justify-center gap-2 whitespace-nowrap rounded-md text-sm font-medium transition-all disabled:pointer-events-none disabled:opacity-50 outline-none focus-visible:ring-3 focus-visible:ring-ring/50', {
  variants: { variant: { default: 'bg-primary text-primary-foreground hover:bg-primary/90', outline: 'border bg-background hover:bg-accent hover:text-accent-foreground', secondary: 'bg-secondary text-secondary-foreground', ghost: 'hover:bg-accent hover:text-accent-foreground', destructive: 'bg-destructive text-white', link: 'text-primary underline-offset-4 hover:underline' }, size: { default: 'h-9 px-4 py-2', sm: 'h-8 px-3', lg: 'h-10 px-6', icon: 'size-9' } },
  defaultVariants: { variant: 'default', size: 'default' },
});
</script>
<template><Primitive data-slot="button" :as="props.as" :as-child="props.asChild" :class="cn(variants({ variant: props.variant, size: props.size }), props.class)"><slot /></Primitive></template>
`;
  files['src/components/ui/input/Input.vue'] = `<script setup${ts ? ' lang="ts"' : ''}>
import { cn } from '@/lib/utils';
${ts ? "import type { HTMLAttributes } from 'vue';\nconst props = defineProps<{ modelValue?: string | number; class?: HTMLAttributes['class'] }>();\nconst emit = defineEmits<{ 'update:modelValue': [value: string] }>();\nfunction update(event: Event) { emit('update:modelValue', (event.target as HTMLInputElement).value); }" : "const props = defineProps({ modelValue: { type: [String, Number], default: '' }, class: { default: undefined } });\nconst emit = defineEmits(['update:modelValue']);\nfunction update(event) { emit('update:modelValue', event.target.value); }"}
</script>
<template><input data-slot="input" :value="props.modelValue" :class="cn('h-9 w-full min-w-0 rounded-md border border-input bg-transparent px-3 py-1 text-base shadow-xs outline-none placeholder:text-muted-foreground focus-visible:ring-3 focus-visible:ring-ring/50 disabled:opacity-50', props.class)" @input="update"></template>
`;
  files['src/components/ui/card/Card.vue'] = `<script setup${ts ? ' lang="ts"' : ''}>
import { cn } from '@/lib/utils';
${ts ? "import type { HTMLAttributes } from 'vue';\nconst props = defineProps<{ class?: HTMLAttributes['class'] }>();" : "const props = defineProps({ class: { default: undefined } });"}
</script>
<template><div data-slot="card" :class="cn('bg-card text-card-foreground flex flex-col gap-6 rounded-xl border py-6 shadow-sm', props.class)"><slot /></div></template>
`;
  files['src/index.css'] += `\n/* shadcn-vue theme tokens */\n@theme inline { --color-background: var(--background); --color-foreground: var(--foreground); --color-card: var(--card); --color-card-foreground: var(--card-foreground); --color-primary: var(--primary); --color-primary-foreground: var(--primary-foreground); --color-secondary: var(--secondary); --color-secondary-foreground: var(--secondary-foreground); --color-accent: var(--accent); --color-accent-foreground: var(--accent-foreground); --color-muted-foreground: var(--muted-foreground); --color-destructive: var(--destructive); --color-input: var(--input); --color-ring: var(--ring); }\n:root { --background: #fff; --foreground: #171717; --card: #fff; --card-foreground: #171717; --primary: #294d39; --primary-foreground: #fafafa; --secondary: #f5f5f5; --secondary-foreground: #171717; --accent: #edf4ec; --accent-foreground: #171717; --muted-foreground: #737373; --destructive: #dc2626; --input: #dce7d9; --ring: #526e50; }\n`;
  files['THIRD_PARTY_NOTICES.md'] = `# Third-party notices\n\nButton, Input and Card are adapted from [shadcn-vue](https://github.com/unovue/shadcn-vue) (MIT):\n\n\`\`\`text\n${license}\`\`\`\n`;
  files['README.md'] += '\nshadcn-vue is configured with Tailwind CSS. Adapt the included components or add more with `npx shadcn-vue@latest add badge`. See `THIRD_PARTY_NOTICES.md` for their license.\n';
}
