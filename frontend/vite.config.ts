import { defineConfig, loadEnv } from 'vite';

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), '');

  return {
    server: {
      port: 5173,
      proxy: {
        // During local dev, forward API + OAuth calls to the Python backend
        '/api': {
          target: env.VITE_BACKEND_URL || 'http://localhost:8000',
          changeOrigin: true,
        },
      },
    },
    build: {
      outDir: 'dist',
      assetsInlineLimit: 0, // keep hero.mp4 as a separate file, never inline it as base64
    },
  };
});
