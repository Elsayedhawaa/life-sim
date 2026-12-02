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
const status = { load: 'none', reason: '', writeError: null, persisted: null, lastSavedAt: null, importedAt: null };
export function getSaveStatus() { return status; }
/* the page registers one listener so a change in the write state is shown the moment it happens */
let listener = null;
export function onSaveStatusChange(fn) { listener = fn; }
function notify() { try { if (listener) listener(); } catch (_) {} }
export function resetSaveStatus() { Object.assign(status, { load: 'none', reason: '', writeError: null, persisted: null, lastSavedAt: null, importedAt: null }); }

export function describeError(e) {
  const n = e && e.name ? String(e.name) : 'Error';
  const m = e && e.message ? String(e.message) : String(e || 'unknown');
  if (/quota/i.test(n + ' ' + m)) return 'the browser has no room left to store it';
  if (/security|denied|not allowed/i.test(n + ' ' + m)) return 'the browser is blocking storage for this page (private browsing or blocked site data)';
  return n + ': ' + m.slice(0, 120);
}
export function isValidSave(p) { return !!(p && typeof p === 'object' && p.version && p.player); }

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
    storage.setItem(SAVE_KEY, JSON.stringify(S));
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
  if (!backupCurrent(storage)) return { ok: false, error: 'The life stored now could not be copied aside, so nothing was changed. ' + (status.writeError || '') };
  try { storage.setItem(SAVE_KEY, JSON.stringify(parsed)); } catch (e) { return { ok: false, error: 'The browser would not store it: ' + describeError(e) }; }
  status.importedAt = Date.now(); status.writeError = null; status.load = 'ok';
  return { ok: true, year: parsed.year, age: parsed.player && parsed.player.age, name: parsed.player && (parsed.player.fullName || parsed.player.firstName) || null };
}
