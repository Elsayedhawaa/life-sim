// American spellings in text the player reads. Used by w397. The game's narrator is British (licence, favourite, neighbourhood).
// Only string literals are read, so identifiers, CSS and API names are never touched. Single-token lowercase strings are ids.
import fs from 'node:fs'; import path from 'node:path';
/* string-literal segments of a JS source: {start,end} offsets of the text between quotes, and of each text part of a template */
export function segments(src, base = 0, out = []) {
  const n = src.length; let i = 0, last = '';
  const regexOK = () => /[(,=:\[!&|?{};+\-*%<>~^]$|^$|\breturn$|\btypeof$/.test(last);
  const skipTpl = k => { while (k < n && src[k] !== '`') { if (src[k] === '\\') { k += 2; continue; } if (src[k] === '$' && src[k + 1] === '{') { k = skipExpr(k + 2); continue; } k++; } return k + 1; };
  const skipExpr = k => { let d = 1; while (k < n && d > 0) { const ch = src[k]; if (ch === '{') d++; else if (ch === '}') { d--; if (!d) break; } else if (ch === '`') { k = skipTpl(k + 1); continue; } else if (ch === "'" || ch === '"') { k++; while (k < n && src[k] !== ch) { if (src[k] === '\\') k++; k++; } } else if (ch === '/' && src[k + 1] === '/') { while (k < n && src[k] !== '\n') k++; continue; } else if (ch === '/' && src[k + 1] === '*') { k += 2; while (k < n && !(src[k] === '*' && src[k + 1] === '/')) k++; k += 2; continue; } k++; } return k + 1; };
  const tpl = k => { let s0 = k; while (k < n && src[k] !== '`') { if (src[k] === '\\') { k += 2; continue; } if (src[k] === '$' && src[k + 1] === '{') { out.push({ start: base + s0, end: base + k }); const e = skipExpr(k + 2); segments(src.slice(k + 2, e - 1), base + k + 2, out); k = e; s0 = k; continue; } k++; } out.push({ start: base + s0, end: base + k }); return k + 1; };
  while (i < n) {
    const c = src[i];
    if (/\s/.test(c)) { i++; continue; }
    if (c === '/' && src[i + 1] === '/') { while (i < n && src[i] !== '\n') i++; continue; }
    if (c === '/' && src[i + 1] === '*') { i += 2; while (i < n && !(src[i] === '*' && src[i + 1] === '/')) i++; i += 2; continue; }
    if (c === "'" || c === '"') { const s0 = ++i; while (i < n && src[i] !== c) { if (src[i] === '\\') i++; i++; } out.push({ start: base + s0, end: base + i }); i++; last = 'S'; continue; }
    if (c === '`') { i = tpl(i + 1); last = 'S'; continue; }
    if (c === '/' && regexOK()) { i++; let cls = false; while (i < n) { if (src[i] === '\\') { i += 2; continue; } if (src[i] === '[') cls = true; else if (src[i] === ']') cls = false; else if (src[i] === '/' && !cls) break; i++; } i++; while (/[a-z]/i.test(src[i] || '')) i++; last = 'R'; continue; }
    if (/[\w$]/.test(c)) { let j = i; while (j < n && /[\w$]/.test(src[j])) j++; last = src.slice(i, j); i = j; continue; }
    last = c; i++;
  }
  return out;
}
const stem = (from, to) => m => m.replace(new RegExp(from, 'i'), x => (x[0] === x[0].toUpperCase() && x[0] !== x[0].toLowerCase() ? to[0].toUpperCase() : to[0]) + to.slice(1));
const w = (re, map) => ({ re, map });
export const RULES = [
  w(/counsel(ing|ors?)/gi, stem('counsel', 'counsell')),
  w(/labor(ers?|ing|ed)?/gi, stem('labor', 'labour')),
  w(/defenses?/gi, stem('defense', 'defence')),
  w(/honor(s|ed|ing|able|ably)?/gi, stem('honor', 'honour')),
  w(/neighbor(s|hoods?|ing|ly)?/gi, stem('neighbor', 'neighbour')),
  w(/travel(ed|er|ers|ing)/gi, stem('travel', 'travell')),
  w(/favorite/gi, stem('favorite', 'favourite')),
  w(/behaviors?/gi, stem('behavior', 'behaviour')),
  w(/jewelry/gi, stem('jewelry', 'jewellery')),
];
export const CSSWORDS = [
  w(/colors?|colored|coloring/gi, stem('color', 'colour')),
  w(/cent(?:er|ers|ered)/gi, stem('center', 'centre')),
  w(/\bgray\b/gi, stem('gray', 'grey')),
  w(/theaters?\b/gi, stem('theater', 'theatre')),
];
/* Real institutions keep their own spelling. These two are the exact legal names of a US statute and a US federal agency:
   "Fair Labor Standards Act" and "U.S. Department of Labor". Rewriting them to the British form would make a sourced wage row
   cite something that does not exist, which is a worse fault than the spelling it fixes. Added for v715's wage floor rows. */
export const KEEP_CONTEXT = /Medical Center|Cancer Center|Dental Center|Great Park Neighborhoods|Hamburg-Eppendorf|UCSF|Fair Labor Standards Act|Department of Labor/;
export const isIdLike = t => /^[a-z0-9_.:\-]+$/.test(t);
export const isCssy = t => /style\s*=|class\s*=|<\/?[a-z]|[a-z-]+\s*:\s*[^;]*;|var\(--|#[0-9a-f]{3,6}\b|rgba?\(/i.test(t);
const okBoundary = (t, idx, len) => { const b = t[idx - 1] || '', a = t[idx + len] || ''; return !(/[\w\-#.$@_/]/.test(b) || /[\w\-_]/.test(a)); };
/* find American spellings in one segment: [{index, from, to, rule}] */
export function findIn(t) {
  if (isIdLike(t)) return [];
  const hits = [];
  const run = (rules, cssyOK) => { for (const r of rules) { r.re.lastIndex = 0; let m; while ((m = r.re.exec(t))) { if (!okBoundary(t, m.index, m[0].length)) continue; if (KEEP_CONTEXT.test(t.slice(Math.max(0, m.index - 60), m.index + 60))) continue; if (!cssyOK && /[;:]/.test(t[m.index + m[0].length] || '')) continue; const to = r.map(m[0]); if (to !== m[0]) hits.push({ index: m.index, from: m[0], to }); } } };
  run(RULES, true);
  if (!isCssy(t)) run(CSSWORDS, false);
  return hits;
}
export function walk(d, f) { for (const e of fs.readdirSync(d, { withFileTypes: true })) { const p = path.join(d, e.name); if (e.isDirectory()) walk(p, f); else if (p.endsWith('.js')) f(p); } }
