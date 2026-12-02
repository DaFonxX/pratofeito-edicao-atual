import { spawnSync } from 'node:child_process';
import { copyFileSync, existsSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const android = path.join(root, 'android');
const windows = process.platform === 'win32';
const run = (command, cwd) => {
  const r = spawnSync(command, { cwd, stdio: 'inherit', shell: true });
  if (r.status !== 0) process.exit(r.status ?? 1);
};

if (!process.env.JAVA_HOME && windows) {
  const studioJbr = path.join('C:', 'Program Files', 'Android', 'Android Studio', 'jbr');
  if (existsSync(studioJbr)) process.env.JAVA_HOME = studioJbr;
}
if (!process.env.ANDROID_HOME && !process.env.ANDROID_SDK_ROOT && process.env.LOCALAPPDATA) {
  const sdk = path.join(process.env.LOCALAPPDATA, 'Android', 'Sdk');
  if (existsSync(sdk)) process.env.ANDROID_HOME = sdk;
}
if (!process.env.JAVA_HOME) {
  console.error('\n  Não achei o Java. Instale o Android Studio (developer.android.com/studio) e rode de novo.\n');
  process.exit(1);
}

run('node scripts/build-app.js', root);
run('npx cap sync android', root);
run(`"${path.join(android, windows ? 'gradlew.bat' : 'gradlew')}" assembleDebug`, android);

const apk = path.join(android, 'app', 'build', 'outputs', 'apk', 'debug', 'app-debug.apk');
const out = path.join(root, 'PratoFeito.apk');
copyFileSync(apk, out);
console.log(`\n  APK pronto: ${out}\n  Passe para o celular e instale.\n`);
