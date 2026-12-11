import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';

export default defineConfig({
  server: { proxy: { '/studio.html': 'http://127.0.0.1:8000', '/studio.js': 'http://127.0.0.1:8000', '/studio.css': 'http://127.0.0.1:8000', '/shabddarpan.css': 'http://127.0.0.1:8000', '/fonts': 'http://127.0.0.1:8000', '/api': 'http://127.0.0.1:8000' } },
  plugins: [react(), tailwindcss()],
});
