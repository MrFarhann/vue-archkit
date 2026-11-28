# create-vue-archkit

**Vue ArchKit** is an interactive Vue 3 + Vite project generator. Choose a project architecture, language, styling, and Vue-compatible integrations, then build on a working task-list starter.

[npm package](https://www.npmjs.com/package/create-vue-archkit) · [GitHub repository](https://github.com/MrFarhann/vue-archkit)

## Quick start

Use Node.js 20.19 or newer in the 20.x line, or 22.12 or newer:

```sh
npm create vue-archkit@latest my-app
cd my-app
npm install
npm run dev
```

Alternatively, run `npx create-vue-archkit@latest my-app`. To generate in the current directory, run `npx create-vue-archkit@latest .` in an **empty** directory with a valid lowercase npm package name. The generator does not overwrite existing files. Dependencies are installed separately after generation. Run `npm run build` and `npm run preview` to build and preview a production app.

Generated projects also support `pnpm install` and `pnpm dev`. The generated pnpm configuration permits the install scripts of esbuild and vue-demi; other dependencies with install scripts still require review.

## Choose your setup

- **Architecture:** Type-Based, Feature-Based, Domain-Based, Feature-Sliced Design, or Atomic Design. Each organizes the example into its own folders.
- **Language and style:** JavaScript or TypeScript, plain CSS or Tailwind CSS, and optional shadcn-vue components.
- **Routing:** Vue Router provides home and about routes.
- **State:** Pinia or TanStack Store, or neither. Selecting TanStack Store skips the separate state question.
- **Forms:** vee-validate or TanStack Form, or neither; Zod validation can be selected independently. Selecting TanStack Form skips the separate form question.
- **TanStack:** Vue adapters for Query, Table, Form, Virtual, and Store. Select any combination with Space; Enter continues.
- **Other tools:** optional Axios, Graphify, Biome or Prettier, and Vitest with Vue Test Utils.
- **PWA:** optional service worker with `generateSW` or `injectManifest` and prompt or automatic updates, based on [Vite PWA's Vue integration](https://vite-pwa-org.netlify.app/examples/vue).

The generated starter is a small task list. Tasks are in memory and reset on reload. Optional integrations include small examples and setup files; adapt or remove them as your project grows. Generated README and PROJECT_STRUCTURE files describe your selected options and dependencies.

With testing enabled, use Node.js 20.19+ in the 20.x line, 22.12+ in the 22.x line, or 24+. Vitest does not support Node 23. Run `npm test` for watch mode or `npm run test:run` once.

## Vue-specific choices

Vue ArchKit uses [Vue Router](https://router.vuejs.org/), [Pinia](https://pinia.vuejs.org/), [vee-validate](https://vee-validate.logaretm.com/), [Vue Test Utils](https://test-utils.vuejs.org/), and [shadcn-vue](https://www.shadcn-vue.com/) rather than React-specific packages. TanStack Router does not currently provide a Vue adapter, so routing is configured through Vue Router. The optional UI components are based on shadcn-vue; attribution and license notices are included when selected.

## Developing

```sh
git clone git@github.com:MrFarhann/vue-archkit.git
cd vue-archkit
npm install
node bin/cli.js my-app
npm test
npm pack --dry-run
```

Tests that install dependencies and build generated projects require network access. The generator creates files only; it does not install dependencies automatically.

## License

See [LICENSE](LICENSE). The starter's layout and CSS are original to Vue ArchKit and use system fonts. Developed by [Farhan (@MrFarhann)](https://github.com/MrFarhann).
