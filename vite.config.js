import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { defineConfig } from 'vite';

const __dirname = path.dirname(fileURLToPath(import.meta.url));

const MIME_TYPES = {
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.png': 'image/png',
  '.webp': 'image/webp',
  '.gif': 'image/gif',
  '.svg': 'image/svg+xml',
  '.mp3': 'audio/mpeg',
  '.ogg': 'audio/ogg',
  '.wav': 'audio/wav',
  '.m4a': 'audio/mp4',
  '.json': 'application/json',
};

function copyDirectoryRecursive(srcDir, destDir) {
  if (!fs.existsSync(srcDir)) return;
  fs.mkdirSync(destDir, { recursive: true });
  for (const entry of fs.readdirSync(srcDir, { withFileTypes: true })) {
    const srcPath = path.join(srcDir, entry.name);
    const destPath = path.join(destDir, entry.name);
    if (entry.isDirectory()) {
      copyDirectoryRecursive(srcPath, destPath);
    } else if (entry.isFile() && !entry.name.endsWith('.md')) {
      fs.copyFileSync(srcPath, destPath);
    }
  }
}

/**
 * Serves and bundles the root `assets/` folder cleanly so users can drop files
 * directly into `assets/photos/` and `assets/audio/` and reference them with
 * relative paths like `assets/photos/example.jpg` in both dev and production builds.
 */
function museumAssetsPlugin() {
  const assetsRoot = path.resolve(__dirname, 'assets');
  let outDir = 'dist';

  return {
    name: 'museum-assets',
    configResolved(config) {
      outDir = config.build.outDir;
    },
    configureServer(server) {
      server.middlewares.use('/assets', (req, res, next) => {
        const rawUrl = (req.url || '/').split('?')[0];
        const decodedPath = decodeURIComponent(rawUrl).replace(/^\/+/, '');
        const filePath = path.resolve(assetsRoot, decodedPath);

        if (!filePath.startsWith(assetsRoot)) {
          res.statusCode = 403;
          res.end('Forbidden');
          return;
        }

        if (fs.existsSync(filePath) && fs.statSync(filePath).isFile()) {
          const ext = path.extname(filePath).toLowerCase();
          res.setHeader('Content-Type', MIME_TYPES[ext] || 'application/octet-stream');
          res.setHeader('Cache-Control', 'no-cache');
          fs.createReadStream(filePath).pipe(res);
          return;
        }

        next();
      });
    },
    closeBundle() {
      const targetAssets = path.resolve(__dirname, outDir, 'assets');
      copyDirectoryRecursive(assetsRoot, targetAssets);
    },
  };
}

export default defineConfig({
  base: './',
  plugins: [museumAssetsPlugin()],
  server: {
    port: 5173,
    open: false,
  },
  build: {
    target: 'es2022',
    sourcemap: false,
  },
});
