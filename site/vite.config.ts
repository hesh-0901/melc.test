import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';

export default defineConfig({
  plugins: [react(), tailwindcss()],
  // Chemin de base du site : « / » car le site est servi à la racine du
  // domaine (Vercel, dév local, ou plus tard un VPS avec un vrai domaine
  // comme melcexpress.cd). Le routeur (main.tsx) s'aligne dessus via BASE_URL.
  base: '/',
  server: {
    // Port différent du back-office (5173) pour pouvoir lancer les deux
    // en même temps pendant le développement.
    port: 5174,
  },
});
