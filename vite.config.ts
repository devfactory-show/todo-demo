import react from '@vitejs/plugin-react';
import { defineConfig, type Plugin } from 'vitest/config';
import { createTodoApi } from './api/handler.mjs';

// One process, one port: in development and in `vite preview` the API handlers
// run as middleware of the same server that serves the page.
function todoApi(): Plugin {
  return {
    name: 'todo-api',
    configureServer(server) {
      server.middlewares.use(createTodoApi());
    },
    configurePreviewServer(server) {
      server.middlewares.use(createTodoApi());
    },
  };
}

export default defineConfig({
  plugins: [react(), todoApi()],
  // allowedHosts: a preview reached by host name must not answer 403.
  server: { host: true, port: 5173, strictPort: true, allowedHosts: true },
  preview: { host: true, port: 5173, strictPort: true, allowedHosts: true },
  test: {
    environment: 'jsdom',
    setupFiles: ['./tests/setup.ts'],
    include: ['tests/**/*.test.{ts,tsx}'],
  },
});
