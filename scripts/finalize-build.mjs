import { rename } from 'node:fs/promises';
// Vite uses game.html for development, while static hosts expect index.html.
await rename(new URL('../dist/game.html', import.meta.url), new URL('../dist/index.html', import.meta.url));
