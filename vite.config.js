import { defineConfig } from 'vite';

export default defineConfig({
  server: {
    host: true, // Listen on all local IPs
    port: 5173,
    proxy: {
      '/api': {
        target: 'https://cee.buzz/api/android/',
        changeOrigin: true,
        rewrite: (path) => path.replace(/^\/api/, ''),
        secure: false,
        configure: (proxy, _options) => {
          proxy.on('error', (err, _req, _res) => {
            console.log('proxy error', err);
          });
          proxy.on('proxyReq', (proxyReq, req, _res) => {
            console.log('Sending Request to the Target:', req.method, req.url);
            proxyReq.setHeader('X-Forwarded-For', '100.66.156.85');
            proxyReq.setHeader('X-Real-IP', '100.66.156.85');
            proxyReq.setHeader('Client-IP', '100.66.156.85');
          });
          proxy.on('proxyRes', (proxyRes, req, _res) => {
            console.log('Received Response from the Target:', proxyRes.statusCode, req.url);
          });
        },
      },
      '/accounts': {
        target: 'https://account.cee.buzz/',
        changeOrigin: true,
        rewrite: (path) => path.replace(/^\/accounts/, ''),
        secure: false,
      },
      '/video-proxy': {
        target: 'https://81.17.225.24/',
        changeOrigin: true,
        secure: false,
        rewrite: (path) => path.replace(/^\/video-proxy/, ''),
        configure: (proxy, _options) => {
          proxy.on('error', (err) => {
            console.log('video-proxy error', err);
          });
          proxy.on('proxyReq', (proxyReq) => {
            proxyReq.setHeader('Host', 'cdn.cee.buzz');
          });
        }
      },
      '/subtitle-proxy': {
        target: 'https://81.17.225.22/',
        changeOrigin: true,
        secure: false,
        rewrite: (path) => path.replace(/^\/subtitle-proxy/, ''),
        configure: (proxy, _options) => {
          proxy.on('error', (err) => {
            console.log('subtitle-proxy error', err);
          });
          proxy.on('proxyReq', (proxyReq) => {
            proxyReq.setHeader('Host', 'cnth2.cee.buzz');
          });
        }
      }
    }
  }
});
