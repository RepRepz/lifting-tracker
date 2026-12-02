import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
test('CSP permits intended food APIs without wildcard origins or JavaScript eval',()=>{
  const html=readFileSync(new URL('../../index.html',import.meta.url),'utf8');
  const policy=html.match(/Content-Security-Policy" content="([^"]+)/)[1];
  const connect=policy.split(';').find(x=>x.trim().startsWith('connect-src'));
  for(const host of ['https://api.nal.usda.gov','https://world.openfoodfacts.org','https://search.openfoodfacts.org'])assert.ok(connect.includes(host));
  assert.ok(!connect.includes('*'));
  assert.ok(!policy.includes("'unsafe-eval'"));
  assert.ok(!policy.includes("script-src 'self' 'unsafe-inline'"));
});
