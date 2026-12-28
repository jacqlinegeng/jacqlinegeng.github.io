
import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react-swc';
import path from 'path';

export default defineConfig({
  base: '/', // Use root path for GitHub Actions
  plugins: [react()],
  resolve: {
    alias: {
      '@': path.resolve(__dirname, './src'),
    },
  },
  build: {
    rollupOptions: {
      input: {
        portfolio: path.resolve(__dirname, 'index.html'),
        cyberdeck: path.resolve(__dirname, 'cyberdeck/index.html'),
      },
    },
    outDir: 'dist',
    assetsDir: 'assets',
  },
});
