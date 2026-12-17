import assert from 'node:assert/strict';
import '../src/core/schema.js';
import { EVENTS_MEMORY } from '../src/data/eventsMemory.js';

const cases = [
  ['helped_money', 'They lent you 5,000 EGP when you asked, though you had never really helped them before.', 'You helped me when money was tight, and I never forgot it.'],
  ['supported_crisis', 'They stood by you when money was tight in 2026.', 'You stood by me when things were bad, and I never forgot it.'],
  ['gift', 'You gave them a car as a gift.', 'You gave me something when I needed it, and I never forgot it.'],
  ['kept_promise', 'You kept your promise to them.', 'You kept your word to me, and I never forgot it.'],
];
for (const [kind, summary, line] of cases) {
  const person = { id: 'p1', firstName: 'Omar', role: 'friend', alive: true, memories: [{ kind, summary }] };
  const S = { country: 'egy', year: 2026, people: { p1: person }, relations: { friendIds: ['p1'] } };
  const scene = EVENTS_MEMORY.find(e => e.id === 'ev_memory_favour_returns').build(S, { friend: person });
  assert(scene.text.includes(`with an envelope. "${line} Take this`), `${kind}: ${scene.text}`);
  assert(!scene.text.includes('You helped me when I needed it'), `${kind}: fixed opener repeats: ${scene.text}`);
  const quoted = [...scene.text.matchAll(/"([^"]*)"/g)].map(m => m[1]).join(' ');
  assert(!quoted.includes(summary), `${kind}: summary quoted: ${quoted}`);
  assert(!scene.text.includes(summary), `${kind}: summary printed: ${scene.text}`);
}
console.log('friend voice me OK: all four kinds first-person, no summary quoted');
