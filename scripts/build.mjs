#!/usr/bin/env node
/**
 * Cross-platform production build.
 *
 * Runs the three Vite builds (content script, background, popup) and copies
 * static assets into `dist/`. Uses only Node APIs so it behaves the same on
 * Windows, Linux, and macOS.
 */
import { spawnSync } from 'node:child_process';
import { cpSync, rmSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const viteBin = resolve(root, 'node_modules/vite/bin/vite.js');
const distDir = resolve(root, 'dist');
const targets = ['content', 'background', 'popup'];

rmSync(distDir, { recursive: true, force: true });

for (const target of targets) {
  const result = spawnSync(process.execPath, [viteBin, 'build'], {
    cwd: root,
    env: { ...process.env, BUILD_TARGET: target },
    stdio: 'inherit',
  });

  if (result.error) {
    throw result.error;
  }

  if (result.status !== 0) {
    process.exit(result.status ?? 1);
  }
}

cpSync(resolve(root, 'assets'), resolve(distDir, 'assets'), { recursive: true });

console.log('Build complete!');
