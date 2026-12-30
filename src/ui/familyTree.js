/* Weak9 slice A — the family tree, rebuilt as clear generations.
 *
 * Audit of the old People tab (base 824c7d34, headless seeded lives):
 * there was no family tree at all. Family stood in one flat card list
 * ordered spouse, partner, children, father, mother, siblings, uncles,
 * friends, colleagues, boss, in-laws, then grandchildren — so a child
 * stood above a parent, friends and a boss stood inside the family,
 * and the only way to read who belonged to which generation was to
 * open every card. An ex-spouse was invisible (exSpouseIds is never
 * listed), a widowed spouse appeared only in the memorial garden, an
 * orphan's guardian appeared nowhere (guardianId is never listed),
 * and the dead were split away from their generation into that
 * garden. Grandparents are almost never recorded by the engine, so
 * no row may invent them.
 *
 * This leaf reads recorded state only and draws generation rows:
 * grandparents; parents, uncles and aunts; you and your generation
 * (siblings, spouse, partner, ex-spouse); children; grandchildren;
 * great-grandchildren (weak10-E: a grandchild's or cousin's baby,
 * left by the autonomy engine as role 'friend' with a recorded
 * "<mother>'s Son" label, used to vanish; parentage now places it).
 * A row with nobody on record is not drawn. Absent people (the parent
 * a single-parent or orphan start never had) are never shown and
 * never invented. The dead stay in their generation, marked with
 * their recorded years. Half- and step- words print only when the
 * record itself carries them; they are never worked out from who a
 * child's other parent was. Friends, colleagues and tenants are not
 * family and stay out. A recorded family member whose generation the
 * record does not state stands in a last "Also on record" row rather
 * than being placed by a guess or dropped.
 */

import { inLawLabelFor } from '../core/stateTruth.js';

const esc = s => String(s ?? '')
  .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
  .replace(/"/g, '&quot;');

const recordedLabel = p => String((p && p.relationLabel) || '').trim();
const yearOf = v => (Number.isFinite(Number(v)) && Number(v) > 0 ? Math.round(Number(v)) : null);

/* One entry's second line: age while alive, recorded years when dead.
   A year the record does not hold is left out, never guessed. */
function detailOf(S, p) {
  if (p.alive === false) {
    const born = yearOf(p.birthYear), died = yearOf(p.deathYear);
    if (born && died) return `${born}–${died}`;
    if (died) return `died ${died}`;
    if (born) return `born ${born}, died`;
    return 'died';
  }
  let age = Number(p.age);
  if (!Number.isFinite(age) && yearOf(p.birthYear) && Number.isFinite(Number(S.year)))
    age = Math.max(0, Number(S.year) - yearOf(p.birthYear));
  return Number.isFinite(age) ? `Age ${Math.max(0, Math.round(age))}` : '';
}

/* Oldest first where the record allows it: birth year, then age.
   People with neither keep their recorded order after those with. */
const oldestFirst = (a, b) => {
  const ay = yearOf(a.birthYear), by = yearOf(b.birthYear);
  if (ay && by) return ay - by;
  if (ay) return -1;
  if (by) return 1;
  const aa = Number(a.age), ba = Number(b.age);
  if (Number.isFinite(aa) && Number.isFinite(ba)) return ba - aa;
  return 0;
};

export function familyTreeRows(S) {
  if (!S || !S.player) return [];
  const people = S.people || {};
  const rel = S.relations || {};
  const rows = {
    grandparents: { id: 'grandparents', title: 'Grandparents', entries: [] },
    parents: { id: 'parents', title: 'Parents, uncles and aunts', entries: [] },
    yours: { id: 'yours', title: 'You and your generation', entries: [] },
    children: { id: 'children', title: 'Children', entries: [] },
    grandchildren: { id: 'grandchildren', title: 'Grandchildren', entries: [] },
    greatGrandchildren: { id: 'greatGrandchildren', title: 'Great-grandchildren', entries: [] },
    other: { id: 'other', title: 'Also on record', entries: [] }
  };
  const seen = new Set(['player']);
  if (S.player.id) seen.add(S.player.id);

  /* The parent a single-parent or orphan start never had is absent on
     the record; the tree does not show or invent them. The same rule
     the person cards already use. */
  const absentParent = p =>
    (p.id === rel.fatherId && ['single_mother', 'orphan'].includes(S.familyStructure))
    || (p.id === rel.motherId && ['single_father', 'orphan'].includes(S.familyStructure));

  const add = (row, p, label) => {
    if (!p || !p.id || seen.has(p.id) || p.absent || absentParent(p)) return false;
    seen.add(p.id);
    rows[row].entries.push({
      id: p.id,
      name: p.fullName || [p.firstName, p.familyName].filter(Boolean).join(' ') || 'Family',
      label,
      detail: detailOf(S, p),
      dead: p.alive === false,
      isPlayer: false
    });
    return true;
  };
  const byId = id => (id ? people[id] : null);
  const all = Object.values(people).filter(p => p && p.id);
  const spouseWord = p => (/wife/i.test(recordedLabel(p)) ? 'Wife'
    : /husband/i.test(recordedLabel(p)) ? 'Husband'
    : p.gender === 'f' ? 'Wife' : p.gender === 'm' ? 'Husband' : 'Spouse');

  /* A sibling's or child's partner, from their own record. A widowed
     partner is still family; an ended or divorced record is history,
     not family on the tree — the same rule the person cards use. */
  const activePartnerOf = p => {
    const ids = [...(p.spouseIds || []), ...(p.spouseId ? [p.spouseId] : [])];
    const rec = p.partnerRecord;
    if (rec && ['introduced', 'engaged', 'married', 'widowed'].includes(rec.stage) && rec.partnerId)
      ids.push(rec.partnerId);
    /* Weak10-E: the kin's own record ending the partnership counts
       too. A sibling whose partnerRecord reads divorced but whose
       spouseIds still lists the ex (the shape a divorce leaves on
       some saves) drew the ex as a sister-in-law, because only the
       partner's record was asked. */
    const kinEndedId = rec && ['ended', 'divorced'].includes(rec.stage) ? rec.partnerId : null;
    return ids.map(byId).filter(x => x && x.id !== p.id && x.id !== kinEndedId
      && !['ended', 'divorced'].includes(x.partnerRecord?.stage)
      && !/ex-|former/i.test(recordedLabel(x)));
  };
  const partnerLabelOf = (kin, partner, marriedWord) => {
    const raw = recordedLabel(partner);
    if (/in-law/i.test(raw) || /'s partner$/i.test(raw)) return raw;
    const married = (kin.spouseIds || []).includes(partner.id)
      || kin.spouseId === partner.id
      || kin.partnerRecord?.stage === 'married';
    return married ? marriedWord : `${kin.firstName}'s partner`;
  };
  /* Kin with their partners kept beside them, oldest kin first. */
  const addUnits = (row, kin, labelOf, marriedWordOf) => {
    for (const p of [...kin].sort(oldestFirst)) {
      if (!add(row, p, labelOf(p))) continue;
      for (const partner of activePartnerOf(p))
        add(row, partner, partnerLabelOf(p, partner, marriedWordOf(partner)));
    }
  };

  /* Grandparents: only where recorded — a parent's own parentIds, a
     grandparent role or label, or a great-uncle/aunt left by a
     continue-as-child life. The engine records none for a new life,
     so that row simply does not appear. */
  const grandIds = new Set();
  for (const parentId of [rel.fatherId, rel.motherId])
    for (const id of byId(parentId)?.parentIds || []) grandIds.add(id);
  const grandparents = all.filter(p => grandIds.has(p.id)
    || ['grandfather', 'grandmother', 'grandparent', 'paternalGrandfather',
      'great_uncle', 'great_aunt'].includes(p.role)
    || /^grand(father|mother|parent)\b/i.test(recordedLabel(p))
    || /^great-(uncle|aunt)\b/i.test(recordedLabel(p)));
  for (const p of grandparents.sort(oldestFirst)) {
    const raw = recordedLabel(p);
    add('grandparents', p, /^(grand|great-)/i.test(raw) ? raw
      : p.gender === 'f' ? 'Grandmother' : p.gender === 'm' ? 'Grandfather' : 'Grandparent');
  }

  /* Parents, uncles and aunts. */
  const parentLabel = (p, word) =>
    (/^(step|half)[-\s]?(father|mother|parent)/i.test(recordedLabel(p))
      ? recordedLabel(p) : word);
  if (byId(rel.fatherId)) add('parents', byId(rel.fatherId), parentLabel(byId(rel.fatherId), 'Father'));
  if (byId(rel.motherId)) add('parents', byId(rel.motherId), parentLabel(byId(rel.motherId), 'Mother'));
  /* A step-parent recorded as their own person, not as father/mother. */
  for (const p of all.filter(p => ['stepfather', 'stepmother', 'step_parent'].includes(p.role)
    || /^step[-\s]?(father|mother|parent)\b/i.test(recordedLabel(p))))
    add('parents', p, recordedLabel(p) || (p.gender === 'f' ? 'Stepmother' : 'Stepfather'));
  /* The guardian who raised an orphan: on record, and until now
     shown nowhere on the People tab. */
  const guardian = byId(rel.guardianId) || all.find(p => p.role === 'guardian');
  if (guardian) add('parents', guardian, recordedLabel(guardian) || 'Guardian');
  const unclesAunts = all.filter(p => ['uncle', 'aunt'].includes(p.role)
    || ((rel.extendedKinIds || []).includes(p.id) && /^(uncle|aunt)\b/i.test(recordedLabel(p))));
  for (const p of unclesAunts.sort(oldestFirst))
    add('parents', p, /^(uncle|aunt)\b/i.test(recordedLabel(p)) ? recordedLabel(p)
      : p.gender === 'f' ? 'Aunt' : 'Uncle');
  /* A spouse's or partner's father or mother on record (the wali, or
     an in-law labelled as such) stands with the parents. */
  const spousePartnerIds = [...(rel.spouseIds || []), rel.partnerId].filter(Boolean);
  const inLawParents = all.filter(p => {
    if (!(rel.inLawIds || []).includes(p.id)
      && !spousePartnerIds.some(id => byId(id)?.waliId === p.id)) return false;
    const raw = recordedLabel(p);
    if (/^(father|mother)-in-law$/i.test(raw)) return true;
    const poss = /^(.+)'s (Father|Mother)$/.exec(raw);
    return !!(poss && spousePartnerIds.some(id => byId(id)?.firstName === poss[1]));
  });
  for (const p of inLawParents.sort(oldestFirst)) {
    /* Weak18-A: father-in-law only once married to his child; a fiancée's
       father stands here as her father until the wedding. */
    add('parents', p, inLawLabelFor(S, p));
  }

  /* You and your generation: you first, then spouse, partner, a
     spouse who died, an ex-spouse shown as ex, then siblings with
     their partners, then cousins. */
  rows.yours.entries.push({
    id: S.player.id || 'player',
    name: S.player.fullName
      || [S.player.firstName, S.player.familyName].filter(Boolean).join(' ') || 'You',
    label: 'You',
    detail: detailOf(S, S.player),
    dead: S.player.alive === false,
    isPlayer: true
  });
  for (const id of rel.spouseIds || []) {
    const p = byId(id);
    if (p) add('yours', p, spouseWord(p));
  }
  if (byId(rel.partnerId)) add('yours', byId(rel.partnerId), 'Partner');
  for (const id of rel.widowedSpouseIds || []) {
    const p = byId(id);
    if (p) add('yours', p, spouseWord(p));
  }
  const exSpouses = [...(rel.exSpouseIds || []).map(byId).filter(Boolean),
    ...all.filter(p => p.role === 'ex_spouse')];
  for (const p of exSpouses)
    add('yours', p, p.gender === 'f' ? 'Ex-wife' : p.gender === 'm' ? 'Ex-husband' : 'Ex-spouse');
  for (const p of all.filter(p => p.role === 'ex_partner')) add('yours', p, 'Ex-partner');

  const siblings = [...new Set([...(rel.siblingIds || []),
    ...all.filter(p => ['sibling', 'half_sibling', 'step_sibling'].includes(p.role)).map(p => p.id)])]
    .map(byId).filter(Boolean);
  addUnits('yours', siblings,
    p => (/^(half[-\s]?|step[-\s]?)?(brother|sister)$/i.test(recordedLabel(p))
      ? recordedLabel(p)
      : p.gender === 'f' ? 'Sister' : p.gender === 'm' ? 'Brother' : 'Sibling'),
    partner => (partner.gender === 'f' ? 'Sister-in-law' : 'Brother-in-law'));
  /* Weak10-E: an uncle's or aunt's recorded child is a cousin in
     your generation (the autonomy engine leaves such a baby as
     role 'friend' labelled "<mother>'s Son", so parentage is the
     only record of the generation). */
  const uncleAuntIds = new Set(unclesAunts.map(p => p.id));
  const cousins = all.filter(p => p.role === 'cousin' || /^cousin$/i.test(recordedLabel(p))
    || (p.parentIds || []).some(id => uncleAuntIds.has(id)));
  for (const p of cousins.sort(oldestFirst))
    add('yours', p, /^cousin$/i.test(recordedLabel(p)) || p.role === 'cousin'
      ? 'Cousin' : recordedLabel(p) || 'Cousin');

  /* Children, with their partners, then nephews and nieces. A child
     is a child from childIds, from their own parentIds naming the
     player, or from a recorded child role — never from a guess. */
  const childIds = new Set(rel.childIds || []);
  const children = all.filter(p => childIds.has(p.id)
    || (p.parentIds || []).includes('player')
    || (['child', 'son', 'daughter', 'stepchild'].includes(p.role)
      /* Weak28-B: a spouse's child by someone else is a stepchild
         below, not a daughter or son here. */
      && !((p.parentIds || []).some(id => (rel.spouseIds || []).includes(id))
        && !(p.parentIds || []).includes('player'))));
  addUnits('children', children,
    p => (/^(step[-\s]?)?(son|daughter)$/i.test(recordedLabel(p)) ? recordedLabel(p)
      : p.adoptedByStepParent ? (p.gender === 'f' ? 'Daughter (adopted)' : p.gender === 'm' ? 'Son (adopted)' : 'Child (adopted)')
      : p.role === 'stepchild' ? (p.gender === 'f' ? 'Stepdaughter' : 'Stepson')
      : p.gender === 'f' ? 'Daughter' : p.gender === 'm' ? 'Son' : 'Child'),
    partner => (partner.gender === 'f' ? 'Daughter-in-law' : 'Son-in-law'));
  /* Weak28-B: a current spouse's child who is not the player's child
     is a stepchild, shown as one — never as a son or daughter, and
     with no legal duty implied. An adopted stepchild carries the
     player's parentage on the record and reads as adopted. */
  const stepchildren = all.filter(p => p.alive !== false && p.age < 18
    && !(p.parentIds || []).includes('player')
    && (p.parentIds || []).some(id => (rel.spouseIds || []).includes(id)));
  addUnits('children', stepchildren,
    p => (p.gender === 'f' ? 'Stepdaughter' : p.gender === 'm' ? 'Stepson' : 'Stepchild'),
    partner => (partner.gender === 'f' ? 'Daughter-in-law' : 'Son-in-law'));
  const nephewsNieces = all.filter(p => ['nephew', 'niece'].includes(p.role));
  addUnits('children', nephewsNieces,
    p => (/^(nephew|niece)$/i.test(recordedLabel(p)) ? recordedLabel(p)
      : p.gender === 'f' ? 'Niece' : 'Nephew'),
    () => 'In-law');
  /* Weak10-E: a cousin's recorded child stands in the children
     generation under their recorded label ("Cousin's son"); the
     engine leaves that baby as role 'friend', so it used to vanish
     from the tree altogether. */
  const cousinIds = new Set(cousins.map(p => p.id));
  const cousinChildren = all.filter(p => (p.parentIds || []).some(id => cousinIds.has(id)));
  for (const p of cousinChildren.sort(oldestFirst))
    add('children', p, recordedLabel(p) || (p.gender === 'f' ? "Cousin's daughter" : "Cousin's son"));

  /* Grandchildren: recorded role, a child's own child list, or
     parentIds naming one of the children — or a nephew or niece,
     whose child is the same generation. Their partners stand
     beside them, as a child's do; a grandchild's husband used to
     fall into "Also on record". */
  const placedChildIds = new Set(children.map(p => p.id));
  const nephewNieceIds = new Set(nephewsNieces.map(p => p.id));
  const grandchildIds = new Set();
  for (const child of children)
    for (const id of child.childIds || []) grandchildIds.add(id);
  const grandchildren = all.filter(p => grandchildIds.has(p.id)
    || p.role === 'grandchild'
    || (p.parentIds || []).some(id => placedChildIds.has(id) || nephewNieceIds.has(id)));
  addUnits('grandchildren', grandchildren,
    p => (/^grand(son|daughter)$/i.test(recordedLabel(p)) ? recordedLabel(p)
      : p.role === 'grandchild' || (p.parentIds || []).some(id => placedChildIds.has(id))
        ? (p.gender === 'f' ? 'Granddaughter' : p.gender === 'm' ? 'Grandson' : 'Grandchild')
        : recordedLabel(p) || `${(nephewsNieces.find(n => (p.parentIds || []).includes(n.id))?.firstName) || 'Family'}'s ${p.gender === 'f' ? 'daughter' : 'son'}`),
    () => 'In-law');

  /* Great-grandchildren: a grandchild's recorded child, or the
     recorded word itself. The engine leaves that baby as role
     'friend' labelled "<mother>'s Son"; it used to be dropped. */
  const grandchildPlacedIds = new Set(grandchildren.map(p => p.id));
  const greatGrandchildren = all.filter(p => ['great_grandchild', 'great-grandchild'].includes(p.role)
    || /^great-grand(son|daughter|child)\b/i.test(recordedLabel(p))
    || (p.parentIds || []).some(id => grandchildPlacedIds.has(id)));
  addUnits('greatGrandchildren', greatGrandchildren,
    p => (/^great-grand(son|daughter|child)$/i.test(recordedLabel(p)) ? recordedLabel(p)
      : p.gender === 'f' ? 'Great-granddaughter' : p.gender === 'm' ? 'Great-grandson' : 'Great-grandchild'),
    () => 'In-law');

  /* Recorded family whose generation the record does not state is
     kept, plainly, rather than placed by a guess or dropped. */
  /* Weak10-E: an ex named by the kin's ended record is history even
     when their own label still reads in-law and inLawIds still lists
     them — they used to reappear here as "Also on record". */
  const endedPartnerIds = new Set(all
    .filter(p => ['ended', 'divorced'].includes(p.partnerRecord?.stage) && p.partnerRecord.partnerId)
    .map(p => p.partnerRecord.partnerId));
  const unplaced = all.filter(p => ((rel.extendedKinIds || []).includes(p.id)
    || (rel.inLawIds || []).includes(p.id)
    || ['extended_kin', 'in-law', 'in_law'].includes(p.role))
    /* A child's or sibling's ex is history, not family: the breakup
       record labels them ex and ends their partner record. */
    && !endedPartnerIds.has(p.id)
    && !/ex-|former/i.test(recordedLabel(p))
    && !['ended', 'divorced'].includes(p.partnerRecord?.stage));
  for (const p of unplaced.sort(oldestFirst)) {
    const raw = recordedLabel(p);
    add('other', p, raw && !/^(acquaintance|family)$/i.test(raw) ? raw : 'Family');
  }

  return Object.values(rows).filter(r => r.entries.length);
}

export function renderFamilyTreeHtml(S) {
  const rows = familyTreeRows(S);
  const count = rows.reduce((n, r) => n + r.entries.length, 0);
  /* A tree of one person is not a tree; the cards below say the rest. */
  if (count < 2) return '';
  const body = rows.map(row => `
      <div class="ft-row">
        <h4>${esc(row.title)}</h4>
        <ul class="ft-people">${row.entries.map(e => `
          <li class="ft-person${e.isPlayer ? ' ft-you' : ''}${e.dead ? ' ft-dead' : ''}"><strong>${esc(e.name)}</strong> <span class="muted">${esc(e.label)}${e.detail ? ` · ${esc(e.detail)}` : ''}</span></li>`).join('')}
        </ul>
      </div>`).join('');
  return `
    <details class="card tap-section ft-tree" data-panel="people-family-tree">
      <summary><span>Family tree</span><span class="hud-pill">${count} ${count === 1 ? 'person' : 'people'} · tap to open</span></summary>
      <div class="ft-rows">${body}
      </div>
      <p class="muted ft-note">Only family on record is shown.</p>
    </details>`;
}
