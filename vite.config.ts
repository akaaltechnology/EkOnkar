import path from 'path';
import fs from 'fs';
import { defineConfig, loadEnv, type Plugin } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';

/** Puts the app name from VITE_APP_NAME into the page title and install name (see config/brand.ts). */
function brandName(name: string): Plugin {
  return {
    name: 'brand-name',
    transformIndexHtml: (html) => html.replaceAll('__APP_NAME__', name),
    generateBundle() {
      const src = path.resolve(__dirname, 'public/manifest.webmanifest');
      if (!fs.existsSync(src)) return;
      this.emitFile({
        type: 'asset',
        fileName: 'manifest.webmanifest',
        source: fs.readFileSync(src, 'utf8').replaceAll('__APP_NAME__', name),
      });
    },
  };
}

export default defineConfig(({ mode }) => {
    const env = loadEnv(mode, process.cwd(), '');
    const appName = env.VITE_APP_NAME || 'Glyphi';
    return {
      server: {
        port: 3000,
        host: '0.0.0.0',
      },
      plugins: [react(), tailwindcss(), brandName(appName)],
      build: {
        rollupOptions: {
          // The app, and the admin portal at /admin.html
          input: {
            main: path.resolve(__dirname, 'index.html'),
            admin: path.resolve(__dirname, 'admin.html'),
          },
        },
      },
      resolve: {
        alias: {
          '@': path.resolve(__dirname, '.'),
        }
      }
    };
});
