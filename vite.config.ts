import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import fs from 'fs';
import path from 'path';
import {defineConfig} from 'vite';

export default defineConfig(() => {
  return {
    base: './',
    plugins: [
      react(),
      tailwindcss(),
      // Copies src/assets into dist/ so root-relative URLs like
      // "/src/assets/images/..." (e.g. generate_image output) still resolve
      // in production builds. Do not remove.
      {
        name: 'copy-unbundled-src-assets',
        apply: 'build',
        closeBundle(error?: Error): void {
          if (error) {
            return;
          }
          const distDir = path.resolve(__dirname, 'dist');
          const srcAssets = path.resolve(__dirname, 'src/assets');
          const distAssets = path.resolve(distDir, 'src/assets');
          if (fs.existsSync(distDir) && fs.existsSync(srcAssets)) {
            fs.cpSync(srcAssets, distAssets, {recursive: true, force: true});
          }

          // Inject exact built asset paths & cache version into dist/sw.js
          const swPath = path.resolve(distDir, 'sw.js');
          if (fs.existsSync(swPath)) {
            const precacheExts = /\.(js|css|wav|mp3|ogg|png|jpg|jpeg|webp|svg|glb|gltf|woff2?)$/i;
            const collected: string[] = [];
            const walk = (dir: string) => {
              for (const entry of fs.readdirSync(dir, {withFileTypes: true})) {
                const full = path.join(dir, entry.name);
                if (entry.isDirectory()) {
                  walk(full);
                } else {
                  const rel = path.relative(distDir, full).replace(/\\/g, '/');
                  const isRefImage =
                    rel.startsWith('assets/aistudio/') && /\.(png|jpg|jpeg)$/i.test(rel);
                  if (rel !== 'sw.js' && !isRefImage && precacheExts.test(rel)) {
                    collected.push(`./${rel}`);
                  }
                }
              }
            };
            walk(distDir);
            collected.sort();
            const version = `v${Date.now().toString(36)}`;
            const rawSw = fs.readFileSync(swPath, 'utf8');
            const updatedSw = rawSw
              .replace("/*__CACHE_VERSION__*/'v1'", `'${version}'`)
              .replace('/*__BUILD_ASSETS__*/[]', JSON.stringify(collected));
            fs.writeFileSync(swPath, updatedSw, 'utf8');
          }
        },
      },
    ],
    // Pre-bundle pre-installed React hook libraries at boot so lazy discovery
    // with HMR disabled cannot split React across mismatched .vite/deps hashes.
    optimizeDeps: {
      include: ['react', 'react-dom', 'react-dom/client', 'lucide-react'],
    },
    resolve: {
      dedupe: ['react', 'react-dom'],
      alias: {
        '@': path.resolve(__dirname, '.'),
      },
    },
    server: {
      // HMR is disabled in AI Studio via DISABLE_HMR env var.
      // Do not modify—file watching is disabled to prevent flickering during agent edits.
      hmr: process.env.DISABLE_HMR !== 'true',
      // Disable file watching when DISABLE_HMR is true to save CPU during agent edits.
      watch: process.env.DISABLE_HMR === 'true' ? null : {},
    },
  };
});
