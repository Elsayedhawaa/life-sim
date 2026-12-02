import test from 'node:test';
import assert from 'node:assert/strict';
import { onSaveStatusChange, SAVE_KEY, UNREADABLE_KEY, BACKUP_KEYS, readSave, writeSave, backupCurrent, importText, exportText, exportName, requestPersistence, getSaveStatus, resetSaveStatus } from '../src/core/saveSafety.js';
const mem = (init = {}, opts = {}) => { const m = { ...init }; return { m, getItem: k => { if (opts.blockRead) throw new Error('SecurityError: denied'); return k in m ? m[k] : null; }, setItem: (k, v) => { if (opts.failWrite && !(opts.allow || []).includes(k)) { const e = new Error('full'); e.name = 'QuotaExceededError'; throw e; } m[k] = String(v); }, removeItem: k => { delete m[k]; } }; };
const life = (seed, extra = {}) => ({ version: 1, seed, year: 2030, player: { age: 40, fullName: 'Test Person' }, ...extra });

test('1. a save that cannot be opened is kept, with the reason, and is not reported as no save', () => {
  resetSaveStatus();
  const bad = mem({ [SAVE_KEY]: '{"version":1,"seed":5,"player":{' });
  assert.equal(readSave(bad), null);
  assert.equal(getSaveStatus().load, 'unreadable'); assert.match(getSaveStatus().reason, /damaged/);
  assert.equal(bad.m[SAVE_KEY], '{"version":1,"seed":5,"player":{'); assert.equal(JSON.parse(bad.m[UNREADABLE_KEY]).raw, '{"version":1,"seed":5,"player":{'); assert.equal(bad.m[BACKUP_KEYS[0]], '{"version":1,"seed":5,"player":{');
  const throws = mem({ [SAVE_KEY]: JSON.stringify(life(6)) });
  assert.equal(readSave(throws, () => { throw new Error('boom'); }), null);
  assert.equal(getSaveStatus().load, 'unreadable'); assert.match(getSaveStatus().reason, /could not open it.*boom/);
  assert.ok(throws.m[SAVE_KEY]);
  const none = mem(); assert.equal(readSave(none), null); assert.equal(getSaveStatus().load, 'none');
  const ok = mem({ [SAVE_KEY]: JSON.stringify(life(7)) }); assert.equal(readSave(ok).seed, 7); assert.equal(getSaveStatus().load, 'ok');
  assert.equal(readSave(mem({}, { blockRead: true })), null); assert.equal(getSaveStatus().load, 'blocked');
});
test('2. a different life never overwrites the stored one: it is copied aside first, three slots deep', () => {
  resetSaveStatus();
  const s = mem({ [SAVE_KEY]: JSON.stringify(life(1)) });
  assert.ok(writeSave(s, life(1, { year: 2031 }))); assert.equal(BACKUP_KEYS.some(k => s.m[k]), false, 'same life: no backup churn');
  assert.ok(writeSave(s, life(2))); assert.equal(JSON.parse(s.m[BACKUP_KEYS[0]]).seed, 1);
  assert.ok(writeSave(s, life(3))); assert.equal(JSON.parse(s.m[BACKUP_KEYS[0]]).seed, 2); assert.equal(JSON.parse(s.m[BACKUP_KEYS[1]]).seed, 1);
  assert.ok(writeSave(s, life(4))); assert.equal(JSON.parse(s.m[BACKUP_KEYS[2]]).seed, 1);
  assert.equal(JSON.parse(s.m[SAVE_KEY]).seed, 4);
  /* an unreadable stored text is also copied aside before a new life takes the key */
  const u = mem({ [SAVE_KEY]: 'not json' }); writeSave(u, life(9)); assert.equal(u.m[BACKUP_KEYS[0]], 'not json');
  /* when the old life cannot be copied aside, nothing is written */
  const f = mem({ [SAVE_KEY]: JSON.stringify(life(1)) }, { failWrite: true });
  assert.equal(writeSave(f, life(2)), false); assert.equal(JSON.parse(f.m[SAVE_KEY]).seed, 1); assert.match(getSaveStatus().writeError, /copied aside/);
});
test('3. a failed write is recorded in plain words, and clears when a write works', () => {
  resetSaveStatus();
  assert.equal(writeSave(mem({}, { failWrite: true }), life(1)), false);
  assert.match(getSaveStatus().writeError, /no room left/);
  assert.equal(writeSave(mem({}, { failWrite: true }), life(1)), false);
  const blocked = mem({}, { failWrite: true }); blocked.setItem = () => { const e = new Error('The operation is insecure'); e.name = 'SecurityError'; throw e; };
  writeSave(blocked, life(1)); assert.match(getSaveStatus().writeError, /blocking storage/);
  assert.equal(writeSave(mem(), life(1)), true); assert.equal(getSaveStatus().writeError, null);
});
test('4. persistent storage is asked for, and the answer is recorded', async () => {
  resetSaveStatus();
  let asked = 0; assert.equal(await requestPersistence({ storage: { persisted: async () => false, persist: async () => { asked++; return true; } } }), true); assert.equal(asked, 1); assert.equal(getSaveStatus().persisted, true);
  assert.equal(await requestPersistence({ storage: { persist: async () => false } }), false); assert.equal(getSaveStatus().persisted, false);
  assert.equal(await requestPersistence({}), null); assert.equal(getSaveStatus().persisted, null);
});
test('5. export gives the life back byte for byte and import restores it, copying the stored life aside', () => {
  resetSaveStatus();
  const a = mem({ [SAVE_KEY]: JSON.stringify(life(11, { year: 2040 })) });
  const text = exportText(a); assert.equal(text, a.m[SAVE_KEY]);
  assert.equal(exportText(a, life(12)), JSON.stringify(life(12)), 'the live life wins over the stored one');
  assert.match(exportName(life(12)), /^world-life-test-person-2030\.json$/);
  const b = mem({ [SAVE_KEY]: JSON.stringify(life(99)) });
  const r = importText(b, text); assert.equal(r.ok, true); assert.equal(JSON.parse(b.m[SAVE_KEY]).seed, 11); assert.equal(JSON.parse(b.m[BACKUP_KEYS[0]]).seed, 99);
  const bad = importText(b, '{"hello":1}'); assert.equal(bad.ok, false); assert.equal(JSON.parse(b.m[SAVE_KEY]).seed, 11);
  assert.equal(importText(b, 'nope').ok, false);
  const un = mem({ [UNREADABLE_KEY]: JSON.stringify({ raw: 'RAWTEXT' }) }); assert.equal(exportText(un), 'RAWTEXT');
  assert.equal(exportText(mem()), null);
});
test('6. the page is told the moment a write fails or recovers', () => {
  resetSaveStatus(); let n = 0; onSaveStatusChange(() => n++);
  writeSave(mem({}, { failWrite: true }), life(1)); assert.equal(n, 1);
  writeSave(mem(), life(1)); assert.equal(n, 2);
  writeSave(mem(), life(1)); assert.equal(n, 2, 'no churn when nothing changed');
  onSaveStatusChange(null);
});
