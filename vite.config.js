import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { defineConfig } from 'vite';

const read = path => readFileSync(new URL(path, import.meta.url));
const publicFiles = [
  'manifest.webmanifest',
  'icons/icon-192.png',
  'icons/icon-512.png',
  'icons/maskable-512.png',
  'icons/apple-touch-icon.png'
];

export default defineConfig({
  base: './',
  build: {
    target: 'es2022',
    chunkSizeWarningLimit: 700,
    rollupOptions: {
      output: {
        // Three.js 單獨成檔：程式更新時瀏覽器仍可沿用已快取的引擎
        manualChunks: id => (id.includes('node_modules/three') ? 'three' : undefined)
      }
    }
  },
  plugins: [{
    name: 'forest-offline',
    apply: 'build',
    enforce: 'post',
    generateBundle(_options, bundle) {
      const worker = read('./pwa/service-worker.js').toString('utf8');
      const hash = createHash('sha256').update(worker);
      const names = [...Object.keys(bundle), ...publicFiles].sort();
      for (const name of names) {
        const item = bundle[name];
        hash.update(name);
        hash.update(item ? (item.type === 'chunk' ? item.code : item.source) : read('./public/' + name));
      }
      this.emitFile({
        type: 'asset',
        fileName: 'sw.js',
        source: 'const RELEASE = ' + JSON.stringify(hash.digest('hex').slice(0, 16)) + ';\n'
          + 'const SHELL = ' + JSON.stringify(names) + ';\n'
          + worker
      });
    }
  }]
});
