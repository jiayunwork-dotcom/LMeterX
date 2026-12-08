import react from '@vitejs/plugin-react';
import path from 'path';
import { defineConfig, loadEnv } from 'vite';

/**
 * A production-worthy API base path is an in-site relative path: it starts
 * with a single "/" and contains no whitespace, backslash, query string or
 * fragment. Anything else (unset, empty, or a hostname bearing URL) falls
 * back to the default so no host can end up in the built bundle.
 */
const DEFAULT_API_BASE_PATH = '/api';

const normalizeApiBasePath = (value: string | undefined): string => {
  if (
    typeof value === 'string' &&
    value.startsWith('/') &&
    !value.startsWith('//') &&
    !/[?#\\\s]/.test(value)
  ) {
    return value;
  }
  return DEFAULT_API_BASE_PATH;
};

export default defineConfig(({ mode, command }) => {
  const env = loadEnv(mode, process.cwd(), 'VITE_');
  // The dev server keeps its configured (possibly host bearing) address; only
  // production builds are sanitized so hostname URLs never ship in dist.
  const apiBaseUrl =
    command === 'build'
      ? normalizeApiBasePath(env.VITE_API_BASE_URL)
      : env.VITE_API_BASE_URL;

  console.log(
    `Current environment: ${mode}, API base URL: ${apiBaseUrl} (raw: ${JSON.stringify(
      env.VITE_API_BASE_URL
    )})`
  );

  return {
    plugins: [react()],
    resolve: {
      alias: {
        '@': path.resolve(__dirname, './src'),
      },
    },
    server: {
      port: 5173,
      host: '0.0.0.0',
      allowedHosts: ['localhost', 'lmeterx', '127.0.0.1'],
      cors: true,
    },
    define: {
      'process.env': JSON.stringify(env),
      'import.meta.env.VITE_API_BASE_URL': JSON.stringify(apiBaseUrl),
    },
    build: {
      sourcemap: false,
      assetsDir: 'assets',
      outDir: 'dist',
      rollupOptions: {
        output: {
          entryFileNames: 'assets/[name].[hash].js',
          chunkFileNames: 'assets/[name].[hash].js',
          assetFileNames: 'assets/[name].[hash].[ext]',
        },
      },
    },
    envDir: './',
    base: '/',
    publicDir: 'public',
  };
});
