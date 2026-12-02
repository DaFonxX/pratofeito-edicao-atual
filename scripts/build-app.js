import { cpSync, existsSync, mkdirSync, readFileSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { COLORS, plateImage } from './generate-icons.js';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const publicDir = path.join(root, 'public');
const www = path.join(root, 'www');
const res = path.join(root, 'android', 'app', 'src', 'main', 'res');

const DEFAULT_API = 'https://pratofeito-abil.onrender.com';
const apiOrigin = (process.env.PF_API_ORIGIN || DEFAULT_API).replace(/\/$/, '');
const localTest = /^http:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/.test(apiOrigin);
if (!/^https:\/\/[a-z0-9.-]+(:\d+)?$/i.test(apiOrigin) && !localTest) {
  console.error(`PF_API_ORIGIN inválido: ${apiOrigin}. Use https://seu-endereco`);
  process.exit(1);
}

rmSync(www, { recursive: true, force: true });
cpSync(publicDir, www, {
  recursive: true,
  filter: (src) => !['sw.js', 'robots.txt'].includes(path.basename(src)),
});

writeFileSync(path.join(www, 'assets', 'js', 'core', 'env.js'), `export const API_ORIGIN = ${JSON.stringify(apiOrigin)};\n`);

const csp = [
  "default-src 'self'",
  "script-src 'self'",
  "style-src 'self'",
  "img-src 'self' data: blob:",
  "font-src 'self'",
  `connect-src 'self' ${apiOrigin}`,
  "object-src 'none'",
  "base-uri 'none'",
  "form-action 'self'",
].join('; ');
const indexFile = path.join(www, 'index.html');
const index = readFileSync(indexFile, 'utf8')
  .replace('<meta charset="utf-8">', `<meta charset="utf-8">\n  <meta http-equiv="Content-Security-Policy" content="${csp}">`)
  .replace(/\s*<link rel="manifest"[^>]*>/, '');
writeFileSync(indexFile, index);
console.log(`www/ pronto (API: ${apiOrigin})`);

if (existsSync(res)) {
  const DENSITIES = { mdpi: 1, hdpi: 1.5, xhdpi: 2, xxhdpi: 3, xxxhdpi: 4 };
  const white = [255, 255, 255];
  const blue = COLORS.agata;
  for (const [density, k] of Object.entries(DENSITIES)) {
    const dir = path.join(res, `mipmap-${density}`);
    mkdirSync(dir, { recursive: true });
    const legacy = Math.round(48 * k);
    const fg = Math.round(108 * k);
    const round = plateImage(legacy, legacy, { background: null, rim: blue, rimRatio: 0.46 });
    writeFileSync(path.join(dir, 'ic_launcher.png'), round);
    writeFileSync(path.join(dir, 'ic_launcher_round.png'), round);
    writeFileSync(path.join(dir, 'ic_launcher_foreground.png'), plateImage(fg, fg, { background: null, rim: blue, rimRatio: 0.27 }));
  }
  const valuesDir = path.join(res, 'values');
  mkdirSync(valuesDir, { recursive: true });
  writeFileSync(path.join(valuesDir, 'ic_launcher_background.xml'),
    '<?xml version="1.0" encoding="utf-8"?>\n<resources>\n    <color name="ic_launcher_background">#FFD43B</color>\n</resources>\n');

  const splashes = [];
  const walk = (dir) => {
    for (const entry of readdirSync(dir, { withFileTypes: true })) {
      const full = path.join(dir, entry.name);
      if (entry.isDirectory()) walk(full);
      else if (entry.name === 'splash.png') splashes.push(full);
    }
  };
  walk(res);
  for (const file of splashes) {
    const head = readFileSync(file);
    const width = head.readUInt32BE(16);
    const height = head.readUInt32BE(20);
    writeFileSync(file, plateImage(width, height, { background: blue, rim: white, face: blue, well: [29, 58, 166], speck: blue, rimRatio: 0.14 }));
  }
  console.log(`ícones do Android gerados; ${splashes.length} telas de abertura atualizadas`);
}
