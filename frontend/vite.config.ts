import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';

export default defineConfig({
  plugins: [react(), tailwindcss()],
  server: {
    port: 5173,
    // If 5173 is taken, Vite automatically tries 5174, 5175, ... instead of failing.
    strictPort: false,
  },
});
