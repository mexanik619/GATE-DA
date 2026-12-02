import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import path from 'path';
import fs from 'fs';
import {defineConfig, loadEnv, type Plugin} from 'vite';

/**
 * Serves the files in /api during `npm run dev`, so AI categorization works without `vercel dev`.
 * Reads GEMINI_API_KEY from .env / .env.local. (In production Vercel serves /api itself.)
 */
function devApiRoutes(root: string): Plugin {
  return {
    name: 'dev-api-routes',
    apply: 'serve',
    configureServer(server) {
      server.middlewares.use(async (req, res, next) => {
        const m = /^\/api\/([A-Za-z0-9_-]+)(?:\?.*)?$/.exec(req.url ?? '');
        const file = m ? path.join(root, 'api', `${m[1]}.ts`) : '';
        if (!m || !fs.existsSync(file)) return next();

        try {
          // Chunks -> JSON body (capped at 6 MB)
          const chunks: Buffer[] = [];
          let size = 0;
          for await (const c of req) {
            size += (c as Buffer).length;
            if (size > 6_000_000) {
              res.statusCode = 413;
              res.setHeader('Content-Type', 'application/json');
              return res.end(JSON.stringify({ error: 'Request body too large.' }));
            }
            chunks.push(c as Buffer);
          }
          const raw = Buffer.concat(chunks).toString('utf8');
          (req as any).body = raw ? JSON.parse(raw) : {};

          // Minimal Vercel-style response helpers
          (res as any).status = (code: number) => {
            res.statusCode = code;
            return res;
          };
          (res as any).json = (obj: unknown) => {
            res.setHeader('Content-Type', 'application/json');
            res.end(JSON.stringify(obj));
            return res;
          };

          const mod = await server.ssrLoadModule(`/api/${m[1]}.ts`);
          await mod.default(req, res);
        } catch (e: any) {
          console.error('[dev api]', e?.message);
          if (!res.headersSent) {
            res.statusCode = 500;
            res.setHeader('Content-Type', 'application/json');
          }
          res.end(JSON.stringify({ error: 'API route crashed. See the terminal.' }));
        }
      });
    },
  };
}

export default defineConfig(({mode}) => {
  // Make GEMINI_API_KEY (and friends) from .env / .env.local visible to the dev /api routes.
  const env = loadEnv(mode, process.cwd(), '');
  for (const k of ['GEMINI_API_KEY', 'GEMINI_MODEL']) {
    if (env[k] && !process.env[k]) process.env[k] = env[k];
  }

  return {
    plugins: [react(), tailwindcss(), devApiRoutes(process.cwd())],
    resolve: {
      alias: {
        '@': path.resolve(__dirname, '.'),
      },
    },
    server: {
      // HMR is disabled in AI Studio via DISABLE_HMR env var.
      // Do not modifyâfile watching is disabled to prevent flickering during agent edits.
      hmr: process.env.DISABLE_HMR !== 'true',
      // Disable file watching when DISABLE_HMR is true to save CPU during agent edits.
      watch: process.env.DISABLE_HMR === 'true' ? null : {},
    },
  };
});
