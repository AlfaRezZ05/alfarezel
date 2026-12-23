import { defineConfig } from 'vite';

// Alamat situs untuk gambar pratinjau tautan. Vercel mengisinya otomatis saat build.
const env = (globalThis as { process?: { env: Record<string, string | undefined> } }).process!.env;
const host = env.VERCEL_PROJECT_PRODUCTION_URL;
const situs = env.SITUS ?? (host ? `https://${host}` : '');

export default defineConfig({
  base: './',
  build: { target: 'es2022', chunkSizeWarningLimit: 900 },
  plugins: [{ name: 'alamat-situs', transformIndexHtml: (html) => html.replaceAll('%SITUS%', situs) }],
});
