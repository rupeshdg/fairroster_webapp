import { defineConfig, loadEnv } from 'vite';
import react from '@vitejs/plugin-react';

export default defineConfig(({ mode }) => {
  // Load VITE_* variables from .env, .env.local, .env.[mode], etc.
  const env = loadEnv(mode, process.cwd(), 'VITE_');
  const apiBaseUrl = env.VITE_API_BASE_URL;

  return {
    plugins: [react()],
    server: {
      proxy: apiBaseUrl ? { '/auth': apiBaseUrl } : undefined,
    },
  };
});
