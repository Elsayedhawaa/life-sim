/* One shared pattern for a titled choice with its consequence and one
   action: doctors' operations, court claims and crimes all read the same
   way (what it is, what it costs or risks, the button, why it is locked).
   Callers pass already-escaped detail/lock HTML; title and label are
   escaped here. The button keeps the caller's data-action contract. */
const esc = (s) => String(s ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

export function actionRowHtml({ title, detailHtml = '', action, id = '', kind = '', label, primary = false, disabled = false, lockHtml = '' }) {
  const attrs = [
    `data-action="${esc(action)}"`,
    kind ? `data-kind="${esc(kind)}"` : '',
    id ? `data-id="${esc(id)}"` : '',
    disabled ? 'disabled' : ''
  ].filter(Boolean).join(' ');
  return `<div class="item-row" style="flex-wrap:wrap"><div class="item-row-main" style="min-width:180px;flex:1"><strong>${esc(title)}</strong>${detailHtml}</div><button type="button" class="btn btn-sm${primary ? ' btn-primary' : ''}" ${attrs}>${esc(label)}</button>${lockHtml}</div>`;
}
