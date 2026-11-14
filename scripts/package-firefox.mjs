#!/usr/bin/env node
/**
 * Stages a Firefox package for `web-ext lint` and `web-ext sign`.
 *
 * Runs the shared cross-browser build, then copies only the files the
 * extension needs at runtime into `.firefox-package/`. Repository-only
 * assets such as `assets/screenshots/` are left out, including the copy the
 * shared build places in `dist/assets/screenshots/`.
 */
import { spawnSync } from 'node:child_process';
import { cpSync, existsSync, mkdirSync, readdirSync, rmSync } from 'node:fs';
import { dirname, relative, resolve, sep } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const stagingDir = resolve(root, '.firefox-package');
const distDir = resolve(root, 'dist');
const requiredFiles = [
  'manifest.json',
  'LICENSE',
  'dist/content-bundle.js',
  'dist/background.js',
  'dist/popup.html',
  'assets/icons/icon128.png',
];

function run(scriptPath) {
  const result = spawnSync(process.execPath, [scriptPath], {
    cwd: root,
    stdio: 'inherit',
  });

  if (result.error) {
    throw result.error;
  }

  if (result.status !== 0) {
    process.exit(result.status ?? 1);
  }
}

console.log('Building shared cross-browser output...');
run(resolve(root, 'scripts/build.mjs'));

console.log('Staging Firefox package files...');
rmSync(stagingDir, { recursive: true, force: true });
mkdirSync(stagingDir, { recursive: true });

cpSync(resolve(root, 'manifest.json'), resolve(stagingDir, 'manifest.json'));
cpSync(resolve(root, 'LICENSE'), resolve(stagingDir, 'LICENSE'));
cpSync(resolve(root, 'assets/icons'), resolve(stagingDir, 'assets/icons'), {
  recursive: true,
});
cpSync(distDir, resolve(stagingDir, 'dist'), {
  recursive: true,
  filter: (source) => {
    const parts = relative(distDir, source).split(sep);
    return !(parts[0] === 'assets' && parts[1] === 'screenshots');
  },
});

const missing = requiredFiles.filter((file) => !existsSync(resolve(stagingDir, file)));
if (missing.length > 0) {
  console.error(`Missing required staged files:\n  ${missing.join('\n  ')}`);
  process.exit(1);
}

const screenshots = readdirSync(stagingDir, { recursive: true }).filter((entry) =>
  entry.split(sep).includes('screenshots'),
);
if (screenshots.length > 0) {
  console.error(
    `Repository-only screenshots found in staged package:\n  ${screenshots.join('\n  ')}`,
  );
  process.exit(1);
}

console.log(`Firefox package staged in ${relative(root, stagingDir)}`);
console.log('Next: npm run firefox:lint or npm run firefox:sign');
