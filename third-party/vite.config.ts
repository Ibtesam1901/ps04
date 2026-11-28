import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import path from 'path';

export default defineConfig({
  plugins: [react()],
  resolve: {
    alias: {
      '@': path.resolve(__dirname, './src'),
      '@unified-vault/shared': path.resolve(__dirname, '../shared/src'),
    },
  },
  server: {
    port: 5175,
    host: '0.0.0.0',
    strictPort: true,
  },
});
