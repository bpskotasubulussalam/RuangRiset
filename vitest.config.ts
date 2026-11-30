import { defineConfig } from 'vitest/config';
import path from 'node:path';

export default defineConfig({
  resolve: {
    alias: {
      '@risetku/sim': path.resolve(__dirname, 'packages/sim/src/index.ts'),
      '@risetku/navigator-rules': path.resolve(__dirname, 'packages/navigator-rules/src/index.ts'),
      '@content': path.resolve(__dirname, 'content'),
    },
  },
  test: {
    environment: 'node',
    include: [
      'packages/*/src/**/*.test.ts',
      'apps/web/src/**/*.test.ts',
    ],
  },
});