import { defineConfig } from 'vite';
export default defineConfig({
  base: './',
  plugins: [{
    name: 'static-and-vite-entries',
    configureServer(server) {
      server.middlewares.use((req, _res, next) => {
        const [pathname, query] = (req.url ?? '').split('?');
        if (pathname === '/' || pathname === '/index.html') req.url = '/game.html' + (query ? '?' + query : '');
        next();
      });
    },
  }],
  build: { target: 'es2022', rollupOptions: { input: 'game.html' } },
  server: { port: 5173, strictPort: true },
});
