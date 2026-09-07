// @ts-check
import { defineConfig } from 'astro/config';
import netlify from '@astrojs/netlify';
import tailwindcss from '@tailwindcss/vite';

export default defineConfig({
  site: 'https://brawbread.co.uk',
  trailingSlash: 'never',
  adapter: netlify(),
  vite: {
    plugins: [tailwindcss()],
    ssr: {
      external: ['node:sqlite'],
    },
  },
});
