import { spawnSync } from 'node:child_process';
import { cpSync, readFileSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { draw } from './generate-icons.js';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const desktop = path.join(root, 'desktop');
const mode = process.argv[2] ?? 'dist';
const run = (command) => {
  const r = spawnSync(command, { cwd: root, stdio: 'inherit', shell: true });
  if (r.status !== 0) process.exit(r.status ?? 1);
};

run('node scripts/build-app.js');
rmSync(path.join(desktop, 'www'), { recursive: true, force: true });
cpSync(path.join(root, 'www'), path.join(desktop, 'www'), { recursive: true });
writeFileSync(path.join(desktop, 'icon.png'), draw(512, { maskable: false }));

const pkg = JSON.parse(readFileSync(path.join(root, 'package.json'), 'utf8'));
const desktopPkg = JSON.parse(readFileSync(path.join(desktop, 'package.json'), 'utf8'));
if (desktopPkg.version !== pkg.version) {
  desktopPkg.version = pkg.version;
  writeFileSync(path.join(desktop, 'package.json'), `${JSON.stringify(desktopPkg, null, 2)}\n`);
}

if (mode === 'run') {
  run('npx electron desktop');
} else {
  run('npx electron-builder --win --x64 --publish never');
  const out = path.join(root, 'dist-desktop');
  const installer = readdirSync(out).find((f) => /^PratoFeito-(Setup|Windows)-.*.(exe|zip)$/.test(f));
  console.log(`\n  Pronto: ${path.join(out, installer)}\n`);
}
