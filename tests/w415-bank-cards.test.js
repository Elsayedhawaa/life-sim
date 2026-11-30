// v404: banks and credit-card screens render actionable rows as cards and keep every button's data-action.
import assert from 'node:assert/strict';
import fs from 'node:fs';
const v = fs.readFileSync(new URL('../src/ui/views.js', import.meta.url), 'utf8');
for (const a of ['bank-deposit', 'bank-withdraw', 'buy-cd', 'take-loan', 'take-staff-loan', 'open-card']) assert.ok(v.includes(`data-action="${a}"`), a);
assert.ok(v.includes('v404 BANK CARDS'), 'banks design-call comment');
assert.ok(v.includes('v404 CREDIT CARD CARDS'), 'credit card design-call comment');
assert.ok(v.includes("title: 'Savings Account'") && v.includes("title: 'High-Yield Bank Certificate'"), 'bank cards built through examCardHtml');
assert.ok(v.includes("'REQ SCORE'") && v.includes("heldText: 'IN WALLET'"), 'credit apply cards built through examCardHtml');
const banks = v.slice(v.indexOf('function renderBanksSubtabHtml'), v.indexOf('function renderCardsAndBnplSubtabHtml'));
assert.ok(!/<div class="item-row">/.test(banks), 'no plain item-rows left on the banks subtab');
console.log('w415 ok');
