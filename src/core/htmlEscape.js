/* One HTML escaper. Slice E: ~20 modules each carried a byte-identical copy
   of this function; they now import this one. Behaviour is unchanged. */
export function escHtml(v) {
  return String(v ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
}
export const esc = escHtml;
