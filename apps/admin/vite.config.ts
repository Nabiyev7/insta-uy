import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import react from '@vitejs/plugin-react';
import { defineConfig, type Plugin } from 'vite';
import { commitVersion } from '../../packages/shared/scripts/versiya.ts';

const API = process.env.DEV_API ?? 'http://127.0.0.1:8787';
/** 38-qadam: `v-<commit>` — burchakda (faqat admin) va `/version.json` da (`npm run farq` solishtiradi). */
const VERSION = commitVersion(fileURLToPath(new URL('../..', import.meta.url)));
const planFile = new URL('../../packages/shared/data/masterplan.json', import.meta.url);

const masterPlan = (): Plugin => ({
  name: 'master-plan',
  configureServer(server) {
    server.middlewares.use('/assets/masterplan.json', (_req, res) => {
      res.setHeader('content-type', 'application/json');
      res.end(readFileSync(planFile));
    });
  },
  generateBundle() {
    this.emitFile({ type: 'asset', fileName: 'assets/masterplan.json', source: readFileSync(planFile) });
    this.emitFile({ type: 'asset', fileName: 'version.json', source: JSON.stringify({ version: VERSION }) });
  },
});

export default defineConfig({
  define: { __APP_VERSION__: JSON.stringify(VERSION) },
  plugins: [react(), masterPlan()],
  server: { proxy: { '/rest': API, '/auth': API, '/storage': API, '/pay': API, '/admin': API, '/dev': API } },
  build: { target: 'es2022' },
});
