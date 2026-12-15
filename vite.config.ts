import { fileURLToPath, URL } from 'node:url';
import { defineConfig } from 'vite';
import tailwindcss from '@tailwindcss/vite';
export default defineConfig({
  plugins: [tailwindcss()],
  resolve: { alias: { '@': fileURLToPath(new URL('./src', import.meta.url)) } },
  server: { proxy: { '/api': 'http://127.0.0.1:3001' } },
  build: {
    outDir: 'dist',
    // Ship no source maps: the public bundle stays minified.
    sourcemap: false,
    rollupOptions: {
      output: {
        banner: '/*! Stonk Up (c) 2026 Kunal Chaturvedi. All rights reserved. Proprietary: see LICENSE. */',
      },
      // motion ships "use client" directives for React Server Components; harmless in a SPA.
      onwarn(warning, warn) {
        if (warning.code === 'MODULE_LEVEL_DIRECTIVE') return;
        warn(warning);
      },
    },
  },
});
