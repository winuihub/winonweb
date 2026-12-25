import { fileURLToPath } from 'node:url';
import { defineConfig, type Plugin } from 'vite';

const pkgDir = fileURLToPath(new URL('.', import.meta.url));
const packagesDir = fileURLToPath(new URL('..', import.meta.url));

/** One ESM file per component plus the all-in-one entry. */
const entries = {
  index: `${pkgDir}src/index.ts`,
  button: `${pkgDir}src/button.ts`,
  checkbox: `${pkgDir}src/checkbox.ts`,
  'toggle-switch': `${pkgDir}src/toggle-switch.ts`,
  'hyperlink-button': `${pkgDir}src/hyperlink-button.ts`,
  'toggle-button': `${pkgDir}src/toggle-button.ts`,
  'radio-button': `${pkgDir}src/radio-button.ts`,
  'text-box': `${pkgDir}src/text-box.ts`,
  'slider': `${pkgDir}src/slider.ts`,
  'progress-bar': `${pkgDir}src/progress-bar.ts`,
  'combo-box': `${pkgDir}src/combo-box.ts`,
  'password-box': `${pkgDir}src/password-box.ts`,
  'number-box': `${pkgDir}src/number-box.ts`,
  'progress-ring': `${pkgDir}src/progress-ring.ts`,
  'tooltip': `${pkgDir}src/tooltip.ts`,
  'tree-view': `${pkgDir}src/tree-view.ts`,
  'title-bar': `${pkgDir}src/title-bar.ts`,
  'grid-splitter': `${pkgDir}src/grid-splitter.ts`,
  'content-sizer': `${pkgDir}src/content-sizer.ts`,
  'property-sizer': `${pkgDir}src/property-sizer.ts`,
  'info-bar': `${pkgDir}src/info-bar.ts`,
  'content-dialog': `${pkgDir}src/content-dialog.ts`,
  'menu-flyout': `${pkgDir}src/menu-flyout.ts`,
  'drop-down-button': `${pkgDir}src/drop-down-button.ts`,
  'split-button': `${pkgDir}src/split-button.ts`,
  flyout: `${pkgDir}src/flyout.ts`,
  'grid-view': `${pkgDir}src/grid-view.ts`,
  'teaching-tip': `${pkgDir}src/teaching-tip.ts`,
  expander: `${pkgDir}src/expander.ts`,
  'navigation-view': `${pkgDir}src/navigation-view.ts`,
  'settings-card': `${pkgDir}src/settings-card.ts`,
  'settings-expander': `${pkgDir}src/settings-expander.ts`,
  'tab-view': `${pkgDir}src/tab-view.ts`,
  'table-view': `${pkgDir}src/table-view.ts`,
  'selector-bar': `${pkgDir}src/selector-bar.ts`,
  'auto-suggest-box': `${pkgDir}src/auto-suggest-box.ts`,
  segmented: `${pkgDir}src/segmented.ts`,
  'info-badge': `${pkgDir}src/info-badge.ts`,
  'toggle-split-button': `${pkgDir}src/toggle-split-button.ts`,
  'breadcrumb-bar': `${pkgDir}src/breadcrumb-bar.ts`,
  'command-bar': `${pkgDir}src/command-bar.ts`,
  'list-view': `${pkgDir}src/list-view.ts`,
  'date-picker': `${pkgDir}src/date-picker.ts`,
  'time-picker': `${pkgDir}src/time-picker.ts`,
  'rating-control': `${pkgDir}src/rating-control.ts`,
  'calendar-view': `${pkgDir}src/calendar-view.ts`,
  'calendar-date-picker': `${pkgDir}src/calendar-date-picker.ts`,
  'menu-bar': `${pkgDir}src/menu-bar.ts`,
};

/**
 * The dev server is rooted at packages/ so the demo can link the tokens package by a
 * plain relative path (../../tokens/dist/css/index.css), exactly as a consumer page
 * would. `/` redirects to the demo so the components-demo launch entry opens it.
 */
function demoRedirect(): Plugin {
  return {
    name: 'win-demo-redirect',
    configureServer(server) {
      server.middlewares.use((req, res, next) => {
        if (req.url === '/' || req.url === '/index.html') {
          res.statusCode = 302;
          res.setHeader('Location', '/components/demo/');
          res.end();
          return;
        }
        next();
      });
    },
  };
}

export default defineConfig(({ command }) =>
  command === 'serve'
    ? {
        root: packagesDir,
        plugins: [demoRedirect()],
        server: { port: 5174, strictPort: true },
      }
    : {
        build: {
          target: 'es2022',
          outDir: `${pkgDir}dist`,
          emptyOutDir: true,
          sourcemap: true,
          minify: false,
          lib: { entry: entries, formats: ['es'] },
          rollupOptions: {
            external: [/^lit(\/|$)/, /^@lit\//],
            output: {
              // A file for each source file. In shared chunks, what registers the elements is in files
              // that package.json does not list as having side effects, and bundlers drop it.
              preserveModules: true,
              preserveModulesRoot: `${pkgDir}src`,
              entryFileNames: '[name].js',
            },
          },
        },
      },
);
