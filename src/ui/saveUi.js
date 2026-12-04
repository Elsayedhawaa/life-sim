/* v530 — the save notice and the Save & export panel. Drawn into #save-notice, outside the app root, so it shows on the
   new-life screen, over a dead life, and after any re-render. It listens for data-save="..." buttons only. */
import { onSaveStatusChange, getSaveStatus, exportText, exportName, importText, requestPersistence, backupCurrent, UNREADABLE_KEY } from '../core/saveSafety.js';

let panelOpen = false, note = '', noteBad = false, pasteBox = false, getState = () => null;
const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const cap = t => String(t).charAt(0).toUpperCase() + String(t).slice(1);
const store = () => { try { return localStorage; } catch (_) { return null; } };

export function saveNoticeHtml() {
  const st = getSaveStatus();
  let banner = '';
  if (st.load === 'unreadable') banner = `<div class="save-banner bad" role="alert"><strong>Your life could not be opened, it is still stored.</strong> Reason: ${esc(st.reason)}. Nothing was deleted and starting a new life will not erase it: the stored text is kept in this browser. <button type="button" class="btn btn-sm" data-save="open">Save &amp; export</button></div>`;
  else if (st.load === 'blocked') banner = `<div class="save-banner bad" role="alert"><strong>This browser will not let this page look for your life.</strong> ${esc(st.reason)}. It cannot keep a life here. <button type="button" class="btn btn-sm" data-save="open">Save &amp; export</button></div>`;
  else if (st.writeError) banner = `<div class="save-banner bad" role="alert"><strong>This browser is not keeping your life.</strong> ${esc(cap(st.writeError))}. Export your life now so it is not lost. <button type="button" class="btn btn-sm" data-save="open">Save &amp; export</button></div>`;
  let panel = '';
  if (panelOpen) {
    const keep = st.persisted === true ? 'This browser has agreed to keep your life\'s storage.' : st.persisted === false ? 'This browser did not agree to keep your life\'s storage, so it may clear it. An exported file is the safe copy.' : 'This browser does not say whether it will keep your life\'s storage. An exported file is the safe copy.';
    const saved = st.lastSavedAt ? 'Last saved ' + new Date(st.lastSavedAt).toLocaleTimeString() + '.' : 'Not saved yet in this visit.';
    panel = `<div class="save-panel" role="dialog" aria-label="Save and export"><div class="save-card">
      <h3>Save &amp; export</h3>
      <p>Your life is kept in this browser only. ${esc(saved)} ${esc(keep)}</p>
      <div class="save-row"><button type="button" class="btn btn-primary" data-save="export">Export my life to a file</button> <button type="button" class="btn" data-save="copy">Copy it as text</button></div>
      <div class="save-row"><label class="btn" for="save-file">Import a life from a file</label><input id="save-file" type="file" accept=".json,application/json,text/plain" data-save-file="1" style="position:absolute;left:-9999px"> <button type="button" class="btn" data-save="paste">Import pasted text</button></div>
      ${pasteBox ? `<textarea id="save-paste" rows="5" style="width:100%" placeholder="Paste the exported text here"></textarea><div class="save-row"><button type="button" class="btn btn-primary" data-save="import-paste">Import this text</button></div>` : ''}
      ${note ? `<p class="${noteBad ? 'save-bad' : 'save-ok'}" role="status">${esc(note)}</p>` : ''}
      <p class="muted">Importing replaces the life shown now. The life stored now is copied aside first, so nothing is lost.</p>
      <div class="save-row"><button type="button" class="btn" data-save="close">Close</button></div></div></div>`;
  }
  return banner + panel;
}
export function renderSaveNotice() { const el = typeof document !== 'undefined' && document.getElementById('save-notice'); if (el) el.innerHTML = saveNoticeHtml(); }

/* v618 - AN EXPORT THAT SAYS WHERE IT WENT, AND A WAY OUT WHEN THE BROWSER REFUSES IT. The button produced a file on a
   desktop and nothing at all in a phone browser or an in-app view that will not take a download: no file, and the only
   line about it was under the fold of the panel. The anchor is still tried first; a browser without `download` gets the
   blob opened in its own tab so it can be saved by hand, and the note names the file either way. */
function download(name, text) {
  const blob = new Blob([text], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  const takesDownload = 'download' in a;
  a.href = url; a.download = name; a.rel = 'noopener';
  document.body.appendChild(a);
  try { a.click(); } catch (_) {}
  if (!takesDownload) { try { window.open(url, '_blank'); } catch (_) {} }
  setTimeout(() => { URL.revokeObjectURL(url); a.remove(); }, 60000);
  return takesDownload;
}
function afterImport(r) {
  if (!r.ok) { note = r.error; noteBad = true; renderSaveNotice(); return; }
  /* THE IMPORT RELOADS ITSELF, NOW. The life in memory is still the old one until the page comes back, so anything that
     runs in between - a render, a queued save - can put the old life back over the imported one. The write has already
     landed in storage when importText returns, so the page goes straight to it: no delay, no render, nothing in between. */
  note = 'Imported' + (r.name ? ' ' + r.name : '') + (r.age != null ? ', age ' + r.age : '') + '. Reloading now.'; noteBad = false;
  location.reload();
}

export function initSaveUi(getS) {
  getState = getS || getState;
  onSaveStatusChange(renderSaveNotice);
  renderSaveNotice();
  requestPersistence().then(() => { if (panelOpen) renderSaveNotice(); });
  document.addEventListener('click', e => {
    const b = e.target.closest && e.target.closest('[data-save]'); if (!b) return;
    const act = b.dataset.save, s = store(); const S = getState();
    if (act === 'open') { panelOpen = true; note = ''; pasteBox = false; }
    else if (act === 'close') { panelOpen = false; }
    else if (act === 'export') {
      const t = s && exportText(s, S);
      if (!t) { note = 'There is no life to export yet.'; noteBad = true; }
      else {
        const fname = exportName(S);
        const took = download(fname, t);
        note = took
          ? `${fname} is in your downloads. If nothing appeared, copy it as text instead.`
          : `${fname} is open in a new tab: save it from there. If it did not open, copy it as text instead.`;
        noteBad = false;
      }
    } else if (act === 'copy') {
      const t = s && exportText(s, S);
      if (!t) { note = 'There is no life to copy yet.'; noteBad = true; }
      else if (navigator.clipboard && navigator.clipboard.writeText) { navigator.clipboard.writeText(t).then(() => { note = 'Copied. Paste it into a note or a message to yourself.'; noteBad = false; renderSaveNotice(); }, () => { note = 'The browser would not copy it. Use the file export instead.'; noteBad = true; renderSaveNotice(); }); return; }
      else { note = 'This browser cannot copy. Use the file export instead.'; noteBad = true; }
    } else if (act === 'paste') { pasteBox = !pasteBox; }
    else if (act === 'import-paste') { const ta = document.getElementById('save-paste'); afterImport(importText(s, ta ? ta.value : '')); return; }
    renderSaveNotice();
  });
  document.addEventListener('change', e => {
    const f = e.target && e.target.dataset && e.target.dataset.saveFile ? e.target : null; if (!f || !f.files || !f.files[0]) return;
    const rd = new FileReader(); rd.onload = () => afterImport(importText(store(), String(rd.result || ''))); rd.onerror = () => afterImport({ ok: false, error: 'The file could not be read.' }); rd.readAsText(f.files[0]);
  });
}
