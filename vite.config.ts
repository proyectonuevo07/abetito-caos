import { defineConfig, type Plugin } from 'vite';
import react from '@vitejs/plugin-react';
import { BRAND } from './src/lib/brand.ts';

// Inyecta el nombre de la marca (src/lib/brand.ts) en el <title> de index.html
// para que al renombrar la app baste con cambiar ese archivo.
function brandHtml(): Plugin {
  return {
    name: 'brand-html',
    transformIndexHtml(html) {
      return html.replaceAll('%BRAND%', BRAND);
    },
  };
}

// base: './' hace que los assets funcionen en GitHub Pages
// sin importar el nombre del repositorio.
export default defineConfig({
  plugins: [react(), brandHtml()],
  base: './',
  build: {
    chunkSizeWarningLimit: 1600,
  },
});
