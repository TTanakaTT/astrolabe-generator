import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

// A relative base lets the build run from any sub-path (e.g. GitHub Pages project sites).
export default defineConfig({
  base: './',
  plugins: [react()],
});
