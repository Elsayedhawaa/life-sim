/* Weak28-E leaf: the HUD vital bar out of views.js,
   byte-identical apart from the name gaining its export.
   Pure template over esc from viewHelpers.js, which
   views.js already loads, so no cycle is created.
   views.js imports it back by identity and its export
   surface is unchanged. */
import { esc } from './viewHelpers.js';

export function vitalBarHtml(label, val, color, flash) {
  const v = Math.max(0, Math.min(100, Math.round(Number(val) || 0)));
  return `
    <div class="vital-item${flash ? ' vital-flash' : ''}">
      <div class="vital-head"><span>${esc(label)}</span><span class="figs">${v}%</span></div>
      <div class="vital-track"><div class="vital-fill" style="width:${v}%;background:${color}"></div></div>
    </div>
  `;
}
