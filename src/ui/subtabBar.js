/* Weak29-E leaf: the subtab bar out of views.js,
   byte-identical apart from the name gaining its export.
   Pure template over esc from viewHelpers.js, which
   views.js already loads, so no cycle is created.
   views.js imports it back by identity and its export
   surface is unchanged. */
import { esc } from './viewHelpers.js';

export function renderSubtabs(tabId, subtabs, currentSub) {
  return `
    <div class="subtab-bar" role="tablist">
      ${subtabs.map(st => `
        <button type="button" class="subtab-pill ${currentSub === st.id ? 'active' : ''}" data-action="switch-subtab" data-tab="${tabId}" data-sub="${st.id}" aria-pressed="${currentSub === st.id}">
          ${esc(st.label)}
        </button>
      `).join('')}
    </div>
  `;
}
