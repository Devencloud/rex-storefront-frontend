import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
// Dev only: forwards /api to the Spring Boot app, so no CORS config is needed locally.
export default defineConfig({ plugins: [react()], server: { proxy: { '/api': 'http://localhost:8080' } } });
