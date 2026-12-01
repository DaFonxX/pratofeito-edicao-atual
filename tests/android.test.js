import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { startTestServer } from './helpers.js';

const fingerprint = Array.from({ length: 32 }, (_, i) => (i * 7 % 256).toString(16).padStart(2, '0').toUpperCase()).join(':');
let srv;
before(async () => {
  process.env.ANDROID_PACKAGE = 'app.onrender.pratofeito.twa';
  process.env.ANDROID_CERT_SHA256 = `${fingerprint.toLowerCase()}, invalido`;
  srv = await startTestServer({ demo: false });
});
after(async () => { await srv.stop(); });

test('app Android: assetlinks.json liga o app da Play Store ao site', async () => {
  const res = await fetch(srv.base + '/.well-known/assetlinks.json');
  assert.equal(res.status, 200);
  assert.match(res.headers.get('content-type'), /application\/json/);
  const body = await res.json();
  assert.equal(body[0].target.package_name, 'app.onrender.pratofeito.twa');
  assert.deepEqual(body[0].target.sha256_cert_fingerprints, [fingerprint]);
  assert.deepEqual(body[0].relation, ['delegate_permission/common.handle_all_urls']);
  for (const url of ['/.well-known/outro.json', '/.env', '/.well-known/../.env']) {
    assert.equal((await fetch(srv.base + url)).status, 404, url);
  }
});
