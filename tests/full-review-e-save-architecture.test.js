import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
const save = await import('../src/core/saveSafety.js');
const schema = await import('../src/core/schema.js');
const rng = await import('../src/core/rng.js');
const html = await import('../src/core/htmlEscape.js');

// --- Save version check: a future save is refused, backup and main preserved.
{
  const store = new Map();
  const storage = {
    getItem: k => (store.has(k) ? store.get(k) : null),
    setItem: (k, v) => store.set(k, String(v)),
    removeItem: k => store.delete(k),
  };
  const future = JSON.stringify({ version: '99.0.0', player: { name: 'Future', birthYear: 1998 }, year: 2025 });
  store.set(save.SAVE_KEY, future);
  save.resetSaveStatus(); const status = save.getSaveStatus();
  const read = save.readSave(storage, s => s);
  assert.equal(read, null, 'a save from version 99.0.0 is refused, not loaded');
  assert.equal(status.load, 'future', 'the load status says "future"');
  assert.equal(store.get(save.SAVE_KEY), future, 'the main save slot is left untouched');
  assert.ok([...store.values()].includes(future), 'the refused save text is preserved as a backup');
  const imported = save.importText(storage, future);
  assert.equal(imported.ok, false, 'importing a future save is refused');
  assert.ok(imported.error.includes('newer version of World Life'), `the refusal is plain: ${imported.error}`);
  assert.equal(save.isFutureSave({ version: '99.0.0' }), true, '99.0.0 is a future save');
  assert.equal(save.isFutureSave({ version: '2.0.0' }), false, '2.0.0 is the supported save');
}

// --- Old shapes: field-by-field repair of unambiguous defaults only.
{
  const mangled = {
    version: '2.0.0',
    player: { name: 'Old', birthYear: 1990 },
    money: { cash: 'lots' },
    relations: { siblingIds: 'none' },
    activeScene: 'broken',
  };
  const repairs = save.repairSaveShape(mangled);
  assert.ok(repairs.length >= 10, `the mangled shape needed ${repairs.length} repairs`);
  assert.equal(mangled.money.cash, 0, 'a non-numeric cash figure repairs to 0, never a guess');
  assert.deepEqual(mangled.relations.siblingIds, [], 'a broken sibling list repairs to an empty list');
  assert.equal(mangled.activeScene, null, 'a broken active scene repairs to null');
  assert.equal(mangled.year, 1990, 'a missing year repairs from the birth year on record');
  assert.equal(mangled.player.name, 'Old', 'repair never rewrites a field that is present');
}

// --- Business history prune/cap.
{
  const S = {
    career: {
      businesses: [{ history: Array.from({ length: 100 }, (_, i) => ({ i })) }],
    },
  };
  const removed = save.pruneBusinessHistory(S);
  assert.equal(removed, 76, 'pruning removes 76 of 100 history rows');
  assert.equal(S.career.businesses[0].history.length, 24, 'business history is capped at the last 24 rows');
  assert.equal(S.career.businesses[0].history[0].i, 76, 'the kept rows are the newest ones');
}

// --- Quota warning.
{
  assert.ok(save.saveQuotaWarning('x'.repeat(2_100_000)), 'a 2.1M-character save warns about storage quota');
  assert.equal(save.saveQuotaWarning('{"small":true}'), null, 'a small save carries no quota warning');
}

// --- Gate runner: per-file timeout and honest probe wording.
{
  const list = path.join(process.cwd(), '.tmp-gate-list-e.txt');
  fs.writeFileSync(list, 'full-review-e-country-depth.test.js\n');
  try {
    const run = spawnSync(process.execPath, ['scripts/release-gate.mjs', '--list', list, '--timeout', '30'],
      { encoding: 'utf8', cwd: process.cwd(), env: { ...process.env, WL_SAVE: '/tmp/no-such-probe-save.json' } });
    assert.ok((run.stdout + run.stderr).includes('SKIPPED PROBE'), 'an absent probe save is reported as SKIPPED PROBE');
    assert.ok((run.stdout + run.stderr).includes('NOT green'), 'the gate says plainly it is NOT green without the probe');
    assert.equal(run.status, 1, 'a gate with a skipped probe exits red, never green');
  } finally {
    fs.rmSync(list, { force: true });
  }
}

// --- Life-tab fold: a long journal renders the latest 60 with a show-all door.
{
  const views = await import('../src/ui/views.js');
  const S = schema.createNewLifeState({ seed: 3, country: 'egy', birthYear: 1998 });
  schema.ensureExtendedState(S);
  S.player.age = 40; S.year = 2038;
  /* Built the way recordJournal builds it (unshift, newest first): the array
     this fixture used to append to was oldest-first, which is why slice(-60)
     looked correct here while hiding every recent entry in a real save. */
  for (let i = 0; i < 200; i++) S.journal.unshift({ year: 2000 + (i % 30), text: `Moment number ${i} of the life.` });
  const folded = views.renderLifeTabHtml(S, {});
  assert.ok(folded.includes('Latest 60 of'), 'the folded life tab says it shows the latest 60 moments');
  assert.ok(folded.includes('data-action="journal-show-all"'), 'the folded life tab offers "show all"');
  assert.ok(!folded.includes('Moment number 0 of the life.'), 'the oldest moments are folded away');
  const all = views.renderLifeTabHtml(S, { journalShowAll: true });
  assert.ok(all.includes('Moment number 0 of the life.'), 'show-all renders the whole journal');
}

// --- Duplicate helpers: one proven-identical esc, nextId from the leaf rng.
{
  assert.equal(html.escHtml('<a href="x">&\''), '&lt;a href=&quot;x&quot;&gt;&amp;&#39;',
    'the shared esc escapes exactly as the twenty-two copies did');
  assert.equal(html.esc, html.escHtml, 'esc is the same function as escHtml');
  assert.equal(schema.nextId, rng.nextId, 'schema re-exports the leaf nextId unchanged');
  const npcMemory = fs.readFileSync('src/systems/npcMemory.js', 'utf8');
  assert.ok(!npcMemory.includes("from '../core/schema.js'"), 'npcMemory no longer imports the schema hub for nextId');
  assert.ok(npcMemory.includes("from '../core/rng.js'"), 'npcMemory imports nextId from the leaf rng module');
}

// --- Global error handler: plain recovery screen is wired in main.
{
  const main = fs.readFileSync('src/main.js', 'utf8');
  assert.ok(main.includes("addEventListener('error'"), 'main installs a window error handler');
  assert.ok(main.includes("addEventListener('unhandledrejection'"), 'main installs an unhandled-rejection handler');
  assert.ok(main.includes('Something went wrong'), 'the recovery screen speaks plainly');
  assert.ok(main.includes('Reload World Life'), 'the recovery screen offers one clear way back');
}

console.log('full-review-e save architecture ok');
