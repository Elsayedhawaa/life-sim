/* Weak30-E leaf: the room detail card out of views.js,
   byte-identical apart from the name gaining its export.
   Pure template over esc from viewHelpers.js and
   roomInfoMessage from planRoomLookup.js, both of which
   views.js already loads, so no cycle is created.
   views.js imports it back by identity and its export
   surface is unchanged. */
import { esc } from './viewHelpers.js';
import { roomInfoMessage } from './planRoomLookup.js';

/* v2.12 item 4b — the room detail a floor-plan tap opens. A hallway,
   guest toilet or open void is not a room you furnish, but tapping it
   now opens its real record (number, name, size, floor, what it is)
   instead of a bare info message — and the Close button dismisses it. */
export function renderRoomDetailCardHtml(uiState) {
  const d = uiState.roomDetail;
  if (!d) return '';
  return `
    <div class="card ui-mt-2">
      <div class="section-head">
        <h3>Room ${esc(d.no || '')}, ${esc(d.name || 'Space')}</h3>
        <button class="btn btn-sm" data-action="close-room-detail">Close</button>
      </div>
      <p style="font-size:0.9rem;line-height:1.55;margin:6px 0">${esc(roomInfoMessage(d.key || '', d.no || ''))}</p>
      <p class="muted ui-note ui-m0">${d.m2 ? `${d.m2} m²` : 'Size not listed on the plan'}${d.floor ? ` · ${esc(d.floor)}` : ''} · Part of your home's floor plan.</p>
    </div>
  `;
}
