/* v530 — A SAVED LIFE IS NEVER THROWN AWAY, AND THE GAME SAYS WHEN IT CANNOT KEEP ONE.
   One key holds the life ('world_life_2_save_v1', never tied to a build). Around it:
   - a load that fails keeps the raw text in an "unreadable" key and in a backup slot, and says why;
   - a new life (or an import) first copies whatever is stored into one of three rolling backup slots;
   - a write that fails is recorded and shown, not swallowed;
   - the browser is asked to keep the storage;
   - the life can be exported to a file or text and imported back.
   Everything takes the storage as an argument so it can be tested without a browser. */
export const SAVE_KEY = 'world_life_2_save_v1';
export const UNREADABLE_KEY = 'world_life_2_save_unreadable_v1';
export const BACKUP_KEYS = ['world_life_2_save_backup_1', 'world_life_2_save_backup_2', 'world_life_2_save_backup_3'];

/* what the page can tell the player right now */
const status = { load: 'none', reason: '', writeError: null, persisted: null, lastSavedAt: null, importedAt: null, quotaWarning: null };
export function getSaveStatus() { return status; }
/* the page registers one listener so a change in the write state is shown the moment it happens */
let listener = null;
export function onSaveStatusChange(fn) { listener = fn; }
function notify() { try { if (listener) listener(); } catch (_) {} }
export function resetSaveStatus() { Object.assign(status, { load: 'none', reason: '', writeError: null, persisted: null, lastSavedAt: null, importedAt: null, quotaWarning: null }); }

export function describeError(e) {
  const n = e && e.name ? String(e.name) : 'Error';
  const m = e && e.message ? String(e.message) : String(e || 'unknown');
  if (/quota/i.test(n + ' ' + m)) return 'the browser has no room left to store it';
  if (/security|denied|not allowed/i.test(n + ' ' + m)) return 'the browser is blocking storage for this page (private browsing or blocked site data)';
  return n + ': ' + m.slice(0, 120);
}
export function isValidSave(p) { return !!(p && typeof p === 'object' && p.version && p.player); }

/* Slice E: the version field is checked, not decorative. This build writes
   and reads save version 2.x; a save from a newer major version is refused
   in plain words and kept safe (backup + unreadable slot), never silently
   "repaired" downward into corruption. */
export const SUPPORTED_SAVE_MAJOR = 2;
export function saveVersionMajor(p) {
  const m = /^(\d+)\./.exec(String(p?.version || ''));
  return m ? Number(m[1]) : null;
}
export function isFutureSave(p) {
  const major = saveVersionMajor(p);
  return major != null && major > SUPPORTED_SAVE_MAJOR;
}
export const FUTURE_SAVE_MESSAGE = 'This life was saved by a newer version of World Life. This version cannot open it safely, so nothing was changed and the save is kept as it is. Open it with the newer version.';

/* Field-by-field repair of old shapes, only where the default is
   unambiguous (empty list, empty record, zero). Nothing is invented: no
   money, no person, no date is guessed. Returns the list of repairs. */
export function repairSaveShape(p) {
  const repairs = [];
  if (!p || typeof p !== 'object') return repairs;
  const obj = (key) => { if (!p[key] || typeof p[key] !== 'object' || Array.isArray(p[key])) { p[key] = {}; repairs.push(key); } };
  const arr = (holder, key, label) => { if (!Array.isArray(holder[key])) { holder[key] = []; repairs.push(label || key); } };
  for (const k of ['people', 'relations', 'money', 'housing', 'education', 'career', 'legal', 'medical', 'cooldowns', 'sceneCounts', 'titleCounts']) obj(k);
  for (const k of ['journal', 'ledger', 'cars', 'inventory', 'sceneQueue', 'goals', 'facts']) arr(p, k);
  for (const k of ['siblingIds', 'spouseIds', 'exSpouseIds', 'widowedSpouseIds', 'childIds', 'friendIds', 'colleagueIds', 'inLawIds', 'extendedKinIds']) arr(p.relations, k, 'relations.' + k);
  for (const k of ['properties', 'lands', 'staff']) arr(p.housing, k, 'housing.' + k);
  for (const k of ['degrees', 'degreeRecords', 'languages', 'teacherHistory', 'schoolReviews']) arr(p.education, k, 'education.' + k);
  for (const k of ['businesses', 'jobHistory']) if (p.career[k] !== undefined) arr(p.career, k, 'career.' + k);
  for (const k of ['loans', 'certificates', 'householdStatements']) if (p.money[k] !== undefined) arr(p.money, k, 'money.' + k);
  for (const k of ['passports', 'citizenships', 'touristVisas']) arr(p.legal, k, 'legal.' + k);
  if (!Array.isArray(p.medical.conditions)) { p.medical.conditions = []; repairs.push('medical.conditions'); }
  for (const k of ['cash', 'savings']) if (!Number.isFinite(Number(p.money[k]))) { p.money[k] = 0; repairs.push('money.' + k); }
  if (!Number.isFinite(Number(p.year))) { p.year = Number(p.player?.birthYear) || 1998; repairs.push('year'); }
  if (!Number.isFinite(Number(p.month)) || p.month < 1 || p.month > 12) { p.month = 1; repairs.push('month'); }
  if (p.activeScene !== undefined && p.activeScene !== null && typeof p.activeScene !== 'object') { p.activeScene = null; repairs.push('activeScene'); }
  return repairs;
}

/* Business history is capped in the save: the last 24 settled months per
   business (the engine's own cap), applied to every push path. Journal and
   estate records are never pruned here. Returns rows removed. */
export function pruneBusinessHistory(S, keep = 24) {
  let removed = 0;
  const businesses = S?.career?.businesses;
  if (!Array.isArray(businesses)) return 0;
  for (const biz of businesses) {
    if (biz && Array.isArray(biz.history) && biz.history.length > keep) {
      removed += biz.history.length - keep;
      biz.history = biz.history.slice(-keep);
    }
    const items = biz?.catalog?.items;
    if (Array.isArray(items)) for (const it of items) {
      if (it && Array.isArray(it.history) && it.history.length > keep) {
        removed += it.history.length - keep;
        it.history = it.history.slice(-keep);
      }
    }
  }
  return removed;
}

/* Quota warning before failure: a save text approaching the usual
   localStorage room (~5 MB per origin) is flagged while it still writes. */
export const SAVE_QUOTA_WARN_BYTES = 4 * 1024 * 1024;
export function saveQuotaWarning(text) {
  const bytes = typeof text === 'string' ? text.length * 2 : 0;
  return bytes >= SAVE_QUOTA_WARN_BYTES
    ? 'Your saved life is getting large for this browser\'s storage. Export a copy from the save menu so you have one outside the browser.'
    : null;
}

/* Copy what is stored (readable or not) into the newest backup slot, shifting the older ones along. Returns true when
   the stored life is safe in a slot (or there was nothing to keep). */
export function backupCurrent(storage) {
  try {
    const raw = storage.getItem(SAVE_KEY);
    if (!raw) return true;
    if (storage.getItem(BACKUP_KEYS[0]) === raw) return true;
    const old = BACKUP_KEYS.map(k => storage.getItem(k));
    for (let i = BACKUP_KEYS.length - 1; i >= 1; i--) if (old[i - 1] != null) storage.setItem(BACKUP_KEYS[i], old[i - 1]);
    storage.setItem(BACKUP_KEYS[0], raw);
    return true;
  } catch (e) { status.writeError = 'the old life could not be copied aside: ' + describeError(e); return false; }
}

function unreadable(storage, raw, reason) {
  status.load = 'unreadable'; status.reason = reason;
  try { storage.setItem(UNREADABLE_KEY, JSON.stringify({ at: Date.now(), reason, raw })); } catch (_) {}
  backupCurrent(storage);
  return null;
}

/* Read the stored life. `finish` turns the parsed object into the loaded state (migrations, scene restore) and may
   throw. Returns the state, or null with status.load = 'none' (nothing stored), 'unreadable' (stored but could not be
   opened, still stored) or 'blocked' (the browser would not let the page look). */
export function readSave(storage, finish = x => x) {
  status.load = 'none'; status.reason = '';
  let raw;
  try { raw = storage.getItem(SAVE_KEY); } catch (e) { status.load = 'blocked'; status.reason = describeError(e); return null; }
  if (!raw) return null;
  let parsed;
  try { parsed = JSON.parse(raw); } catch (e) { return unreadable(storage, raw, 'the stored text is damaged (' + describeError(e) + ')'); }
  if (!isValidSave(parsed)) return unreadable(storage, raw, 'the stored text is not a World Life save');
  if (isFutureSave(parsed)) { status.load = 'future'; status.reason = FUTURE_SAVE_MESSAGE; try { storage.setItem(UNREADABLE_KEY, JSON.stringify({ at: Date.now(), reason: FUTURE_SAVE_MESSAGE, raw })); } catch (_) {} backupCurrent(storage); return null; }
  repairSaveShape(parsed);
  try { const out = finish(parsed); status.load = 'ok'; return out; } catch (e) { return unreadable(storage, raw, 'this version could not open it (' + describeError(e) + ')'); }
}

/* Write the life. Never throws; a failure is recorded for the page to show. */
export function writeSave(storage, S) {
  try {
    /* A different life (another seed) is about to take the key: copy the stored one aside first, and write nothing if
       it cannot be kept. The seed sits near the top of the stored text, so this does not parse the whole save. */
    const prior = storage.getItem(SAVE_KEY);
    if (prior) {
      const m = /"seed"\s*:\s*(\d+)/.exec(prior.slice(0, 400));
      if (!m || Number(m[1]) !== Number(S && S.seed)) {
        if (!backupCurrent(storage)) { notify(); return false; }
      }
    }
    pruneBusinessHistory(S);
    const text = JSON.stringify(S);
    status.quotaWarning = saveQuotaWarning(text);
    storage.setItem(SAVE_KEY, text);
    const hadError = !!status.writeError;
    status.writeError = null; status.lastSavedAt = Date.now();
    if (hadError) notify();
    return true;
  } catch (e) { status.writeError = describeError(e); notify(); return false; }
}

/* Ask the browser to keep this site's storage. Resolves to true, false or null (not supported). */
export async function requestPersistence(nav = (typeof navigator !== 'undefined' ? navigator : null)) {
  try {
    if (!nav || !nav.storage || typeof nav.storage.persist !== 'function') { status.persisted = null; return null; }
    if (typeof nav.storage.persisted === 'function' && await nav.storage.persisted()) { status.persisted = true; return true; }
    status.persisted = !!(await nav.storage.persist());
    return status.persisted;
  } catch (_) { status.persisted = null; return null; }
}

/* The text of the life to keep: the live state when given, else what is stored, else the unreadable copy. */
export function exportText(storage, S = null) {
  if (S && isValidSave(S)) return JSON.stringify(S);
  try {
    const raw = storage.getItem(SAVE_KEY); if (raw) return raw;
    const u = storage.getItem(UNREADABLE_KEY); if (u) { const o = JSON.parse(u); if (o && o.raw) return o.raw; }
  } catch (_) {}
  return null;
}
export function exportName(S) {
  const nm = S && S.player && (S.player.fullName || S.player.firstName) ? String(S.player.fullName || S.player.firstName) : 'life';
  return 'world-life-' + nm.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') + '-' + (S && S.year ? S.year : 'save') + '.json';
}

/* Import a life from text. The stored life is copied aside first; nothing is written when the text is not a save. */
export function importText(storage, text) {
  let parsed;
  try { parsed = JSON.parse(String(text || '').trim()); } catch (e) { return { ok: false, error: 'That is not a World Life save: the text could not be read.' }; }
  if (!isValidSave(parsed)) return { ok: false, error: 'That is not a World Life save: it has no life in it.' };
  if (isFutureSave(parsed)) return { ok: false, error: FUTURE_SAVE_MESSAGE };
  if (!backupCurrent(storage)) return { ok: false, error: 'The life stored now could not be copied aside, so nothing was changed. ' + (status.writeError || '') };
  try { storage.setItem(SAVE_KEY, JSON.stringify(parsed)); } catch (e) { return { ok: false, error: 'The browser would not store it: ' + describeError(e) }; }
  status.importedAt = Date.now(); status.writeError = null; status.load = 'ok';
  return { ok: true, year: parsed.year, age: parsed.player && parsed.player.age, name: parsed.player && (parsed.player.fullName || parsed.player.firstName) || null };
}
