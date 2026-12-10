import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { friendAsk, driftCause, memoryQuote } from '../src/systems/recordDraw.js';
import { driftWarnText } from '../src/systems/socialEnergy.js';

const S = { year: 2026, month: 5, city: 'Cairo', country: 'egy' };
const mk = (over) => ({ id: 'f1', firstName: 'Omar', fullName: 'Omar Adel', city: 'Cairo', rel: { affection: 60, resentment: 0, memories: [] }, ...over });
const asks = [
  friendAsk(S, mk({ city: 'Alexandria' }), 'about a year'),
  friendAsk(S, mk({ career: { title: 'Teacher' } }), 'about a year'),
  friendAsk(S, mk({ rel: { affection: 40, resentment: 50, memories: [{ kind: 'refused_help', summary: 'You refused help with the shop rent.' }] } }), 'about a year'),
  friendAsk(S, mk({}), 'about a year'),
];
assert.equal(new Set(asks.map(a => a.want)).size, 4, 'four friends, four wants');
assert.match(asks[0].text, /Alexandria/);
assert.match(driftCause(S, mk({ city: 'Alexandria' })), /moved to Alexandria/);
assert.match(driftWarnText(S, mk({ city: 'Alexandria' }), 13), /moved to Alexandria/);
assert.equal(memoryQuote({ summary: 'You paid for the clinic visits.' }, 'canned'), 'You paid for the clinic visits.');
assert.equal(memoryQuote({ summary: '' }, 'canned'), 'canned');

const everyday = readFileSync(new URL('../src/data/eventsEverydayFamily.js', import.meta.url), 'utf8');
for (const gone of ['One Mosquito, All Night', 'Coffee on Your Shirt Before a Meeting', 'A Parcel for the Wrong Flat'])
  assert.ok(!everyday.includes(gone), gone + ' cut');
assert.match(everyday, /Walk past/);
assert.match(everyday, /chance\(st, 0\.05\)/);
const money = readFileSync(new URL('../src/data/eventsMoneyHealthCareer.js', import.meta.url), 'utf8');
assert.match(money, /it\.category === 'phone'/);
assert.match(money, /Replace the phone/);
const health = readFileSync(new URL('../src/systems/npcHealthLife.js', import.meta.url), 'utf8');
assert.match(health, /fell at home|hurt at work|road accident/);
assert.match(health, /Pay the treatment bill/);
console.log('record-drawn asks ok');
