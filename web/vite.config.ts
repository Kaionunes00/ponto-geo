import { fileURLToPath } from 'node:url';
import { defineConfig, loadEnv } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';

// O navegador chama /api no próprio Vite, que repassa para a API (sem problema de CORS).
// A porta vem do API_PORT do .env da raiz do repositório; VITE_API_PROXY sobrescreve tudo.
export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, fileURLToPath(new URL('..', import.meta.url)), '');
  const alvo = env.VITE_API_PROXY || `http://localhost:${env.API_PORT || 3000}`;
  const proxy = { '/api': { target: alvo, changeOrigin: true } };

  return {
    plugins: [react(), tailwindcss()],
    server: { port: 5173, strictPort: true, proxy },
    preview: { port: 4173, proxy },
  };
});
