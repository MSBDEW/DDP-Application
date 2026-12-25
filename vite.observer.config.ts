import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
// Standalone preview page for proposals: no env files (keeps Supabase keys out of artifacts).
export default defineConfig({ plugins: [react()], base: './', envDir: './preview-noenv', build: { outDir: 'dist-observer', emptyOutDir: true, rollupOptions: { input: 'preview-observer.html' } } });
