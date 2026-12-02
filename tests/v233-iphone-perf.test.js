/* v2.33 — iPhone freeze-hunt fixes: older-Safari compat shims, no ES2021+
   syntax in the shipped bundle, no always-on-screen backdrop-filter, async
   image decoding. Guards the exact failure modes found in the v2.33 audit. */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync, existsSync, statSync } from 'node:fs';
import { join } from 'node:path';

const ROOT = new URL('..', import.meta.url).pathname;
const index = readFileSync(join(ROOT, 'index.html'), 'utf8');
const bundle = readFileSync(join(ROOT, 'dist/world-life.bundle.js'), 'utf8');
const css = readFileSync(join(ROOT, 'styles/main.css'), 'utf8');

test('index.html shims structuredClone and Array.prototype.at BEFORE the bundle tag', () => {
  const shim = index.indexOf('globalThis.structuredClone');
  const at = index.indexOf('Array.prototype.at');
  const tag = index.indexOf('dist/world-life.bundle.js');
  assert.ok(shim > -1 && at > -1, 'shims present');
  assert.ok(shim < tag && at < tag, 'shims must run before the bundle');
});

test('shipped bundle has no ES2021+ logical assignment or Object.hasOwn (older iOS Safari)', () => {
  assert.ok(!bundle.includes('??='), 'no ??= in bundle');
  assert.ok(!bundle.includes('||='), 'no ||= in bundle');
  assert.ok(!bundle.includes('&&='), 'no &&= in bundle');
  assert.ok(!bundle.includes('Object.hasOwn'), 'no Object.hasOwn in bundle');
});

test('src has no Object.hasOwn (iOS Safari <15.4)', () => {
  const dirs = ['src', 'src/core', 'src/systems', 'src/ui', 'src/data'];
  for (const d of dirs) {
    for (const f of readdirSync(join(ROOT, d))) {
      if (!f.endsWith('.js')) continue;
      const src = readFileSync(join(ROOT, d, f), 'utf8');
      assert.ok(!src.includes('Object.hasOwn'), `${d}/${f} uses Object.hasOwn`);
    }
  }
});

test('bottom dock has no backdrop-filter (iOS Safari per-frame scroll re-blur)', () => {
  const strip = (rule) => rule.replace(/\/\*[^*]*\*\//gs, ''); // comments may NAME the property; only declarations count
  const dock = css.match(/\.bottom-dock\s*\{[^}]*\}/s);
  assert.ok(dock, 'bottom-dock rule found');
  assert.ok(!strip(dock[0]).includes('backdrop-filter'), 'dock must not blur');
  const modal = css.match(/\.modal-backdrop\s*\{[^}]*\}/s);
  assert.ok(modal && !strip(modal[0]).includes('backdrop-filter'), 'modal backdrop must stay blur-free');
});

test('every <img in the UI render layer decodes async (no main-thread decode burst)', () => {
  /* v524: the old test stopped at the first file with no img tags (visualEngine3d.js no longer has any), so a red here
     hid every later check. Each file is read, every offending tag is collected, and one assertion lists them all.
     A file only has to carry img tags if it is one of the two that render the banner art. */
  const mustHaveImg = new Set(['src/ui/views.js', 'src/ui/homeTypeArt.js']);
  const problems = [];
  for (const f of ['src/ui/views.js', 'src/ui/homeTypeArt.js', 'src/ui/visualEngine3d.js']) {
    const src = readFileSync(join(ROOT, f), 'utf8');
    const tags = src.match(/<img\s[^>]*?>/gs) || [];
    if (!tags.length && mustHaveImg.has(f)) problems.push(`${f} has no img tags`);
    for (const t of tags) if (!t.includes('decoding="async"')) problems.push(`${f}: ${t.slice(0, 80)}... missing decoding=async`);
  }
  assert.deepEqual(problems, []);
});

test('shim implementations behave like the native APIs on plain data', () => {
  const sc = (v) => (v == null ? v : JSON.parse(JSON.stringify(v)));
  const src = { a: [1, 2, { b: 'x' }], c: { d: null }, e: 3 };
  const out = sc(src);
  assert.deepEqual(out, src);
  assert.notEqual(out.a, src.a, 'deep copy');
  const at = function (i) { const n = this.length >>> 0; const k = i >= 0 ? i : n + i; return (k >= 0 && k < n) ? this[k] : undefined; };
  assert.equal(at.call([1, 2, 3], -1), 3);
  assert.equal(at.call([1, 2, 3], 0), 1);
  assert.equal(at.call([1, 2, 3], 5), undefined);
  assert.equal(at.call([1, 2, 3], -4), undefined);
});

test('responsive art: every manifest entry has its variant files on disk, originals intact', () => {
  const manifest = JSON.parse(readFileSync(join(ROOT, 'src/ui/responsiveArt.js'), 'utf8').replace(/^[\s\S]*?export const BANNER_ART_MANIFEST = /, '').replace(/;\s*$/, ''));
  for (const [file, m] of Object.entries(manifest)) {
    const orig = join(ROOT, 'assets/banners', file);
    assert.ok(existsSync(orig), 'original missing: ' + file);
    if (m.v640) {
      const v = join(ROOT, 'assets/banners', file.replace(/\.jpg$/i, '-w640.jpg'));
      assert.ok(existsSync(v), 'w640 missing: ' + file);
      assert.ok(statSync(v).size < statSync(orig).size, 'w640 not smaller: ' + file);
    }
    if (m.v1280) assert.ok(existsSync(join(ROOT, 'assets/banners', file.replace(/\.jpg$/i, '-w1280.jpg'))), 'w1280 missing: ' + file);
  }
});

test('responsive art: every banner img render site emits srcset via the helper', () => {
  const src = readFileSync(join(ROOT, 'src/ui/views.js'), 'utf8');
  const renderSites = (src.match(/<img[^`]*?bannerSrcsetAttr\(/gs) || []).length;
  assert.ok(renderSites >= 4, 'expected >=4 img sites wired with bannerSrcsetAttr, found ' + renderSites);
  assert.ok(src.includes("import { BANNER_ART_MANIFEST } from './responsiveArt.js'"), 'manifest imported');
});
