// w447: the Credentials Wall never prints [object Object] or "undefined", whatever shape a degree entry has.
import assert from 'node:assert/strict';
const store = new Map(); globalThis.localStorage = { getItem: k => store.get(k) ?? null, setItem: (k, v) => store.set(k, String(v)), removeItem: k => store.delete(k) };
const { renderCredentialsWallHtml } = await import('../src/ui/views.js');
const mk = degrees => ({ country: 'usa', journal: [], education: { degrees, highSchoolScore: 80 } });
for (const degrees of [[{ id: 'engineering' }], [{ majorId: 'engineering' }], ['engineering'], ['Undergraduate course'], [null, '', undefined, { x: 1 }, 'engineering']]) {
  const html = renderCredentialsWallHtml(mk(degrees));
  assert.ok(!html.includes('[object Object]') && !html.includes('undefined') && !html.includes('null'), `bad wall for ${JSON.stringify(degrees)}`);
  assert.ok(html.includes('Secondary School'), 'secondary frame stays');
}
assert.ok(renderCredentialsWallHtml(mk(['Undergraduate course'])).includes('Undergraduate course'), 'free-text heir degree shown as written');
assert.equal((renderCredentialsWallHtml(mk([null, '', { x: 1 }])).match(/cw-degree/g) || []).length, 1, 'falsy entries skipped, only the school frame remains');
console.log('w447 credentials wall: ok');
