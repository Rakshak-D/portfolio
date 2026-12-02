import { defineConfig } from 'astro/config';
export default defineConfig({
  site: 'https://rakshak-portfolio-preview.vercel.app',
  output: 'static',
  trailingSlash: 'always',
  build: { format: 'directory' },
});
