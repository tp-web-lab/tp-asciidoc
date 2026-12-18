import { defineConfig } from 'vitest/config';

export default defineConfig({
  test: {
    environment: 'node',
    // Exercise the actual inline viewer theme instead of Vitest’s empty CSS stub.
    css: { include: [/github-dark\.css/] },
  },
});

