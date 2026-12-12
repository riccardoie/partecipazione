import { defineConfig } from 'vite';

export default defineConfig({
  // Relative asset paths so the build works on GitHub Pages
  // (served from /partecipazione/) and on any other static host.
  base: './',
});
