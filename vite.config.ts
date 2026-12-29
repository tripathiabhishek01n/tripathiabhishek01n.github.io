// Copyright (c) 2026 Abhishek Tripathi. MIT License.
import { fileURLToPath } from 'node:url';
import type { Plugin } from 'vite';
import { defineConfig } from 'vitest/config';
import { personJsonLd, renderHome, renderMissing } from './src/page.tsx';

/** Puts the finished markup into both HTML files, so the page reads without JavaScript. */
function prerender(): Plugin {
  return {
    name: 'prerender',
    transformIndexHtml: {
      order: 'pre',
      handler: (html) =>
        html
          .replace('<!--home-->', () => renderHome())
          .replace('<!--missing-->', () => renderMissing())
          .replace('<!--jsonld-->', () => personJsonLd()),
    },
  };
}

const file = (name: string) => fileURLToPath(new URL(name, import.meta.url));

export default defineConfig({
  base: '/',
  plugins: [prerender()],
  build: {
    target: 'es2023',
    assetsInlineLimit: 0,
    rolldownOptions: { input: { index: file('./index.html'), 404: file('./404.html') } },
  },
  test: { include: ['tests/**/*.test.ts'], testTimeout: 20_000 },
});
