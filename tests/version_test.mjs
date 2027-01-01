// node tests/version_test.mjs : the page, its scripts and the offline copy carry the same version, so they always update together.
import { readFileSync } from 'node:fs'; import assert from 'node:assert/strict';
const rd = f => readFileSync(new URL('../' + f, import.meta.url), 'utf8'), page = rd('index.html'), sw = rd('sw.js');
const v = page.match(/const APPV = 'v([\d.]+)/)[1], src = [...page.matchAll(/<script src="([^"]+)"/g)].map(m => m[1]); assert.ok(src.length >= 8);
for (const s of src) { assert.ok(s.endsWith('.js?v=' + v), `${s} should end in ?v=${v}`); assert.ok(sw.includes(`'./${s.split('?')[0]}'`), s + ' is missing in sw.js'); }
assert.equal(sw.match(/const V = '([\d.]+)'/)[1], v, 'sw.js version'); console.log('all passed');
