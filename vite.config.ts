import { defineConfig } from 'vite';

// Alamat situs untuk gambar pratinjau tautan. Vercel mengisinya otomatis saat build.
const env = (globalThis as { process?: { env: Record<string, string | undefined> } }).process!.env;
const host = env.VERCEL_PROJECT_PRODUCTION_URL;
const situs = env.SITUS ?? (host ? `https://${host}` : '');

export default defineConfig({
  base: './',
  build: { target: 'es2022', chunkSizeWarningLimit: 900 },
  plugins: [{ name: 'alamat-situs', transformIndexHtml: { order: 'post', handler: (html, ctx) => ({
    html: html.replaceAll('%SITUS%', situs),
    // dua huruf utama diunduh bersamaan dengan skrip, tidak menunggu CSS
    tags: Object.keys(ctx.bundle ?? {}).filter((f) => /(archivo-latin-wdth|next-latin-wght)-normal.*woff2$/.test(f))
      .map((f) => ({ tag: 'link', attrs: { rel: 'preload', as: 'font', type: 'font/woff2', crossorigin: true, href: `./${f}` }, injectTo: 'head' as const })),
  }) } }],
});
