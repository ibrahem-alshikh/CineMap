import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

// VITE_BASE is "/" locally and on Vercel; the GitHub Pages workflow sets it to "/CineMap/"
export default defineConfig({ base: process.env.VITE_BASE || '/', plugins: [react()] });
