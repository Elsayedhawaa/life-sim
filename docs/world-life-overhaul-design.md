# World Life — Overhaul Design (v3 direction)
One page. Direction only; every number and rule below is a design call to be disclosed in code when built.

## The problem in one line
The game has many good systems, but the player meets them as separate tabs full of numbers; the people and institutions behind those numbers are names on strings, so nothing feels alive or connected.

## 1. Living-world core: one roster for everything
Today: family in `S.people`, employers in `npcCompanies`, schools and banks as static data rows, landlords as strings on leases, colleagues generated per event and thrown away.

After: a single `S.world` roster. Every person, company, school, bank, landlord and neighbour is one persistent entity:

```
entity = {
  id, kind: 'person' | 'company' | 'school' | 'bank' | 'property',
  name, born/founded, alive/open, country, city,
  traits (for people), health/sentiment (for companies/institutions),
  links: [{ to: 'player', as: 'father' | 'boss' | 'teacher' | 'banker' | 'landlord' | 'friend' | 'neighbour', since }]
}
```

- One tick: `tickWorld(S)` runs each month. Every entity does its small thing: the boss's company drifts and can promote or fire; the teacher's school quality feeds the pupil's growth (already true since v2.47.2); the bank pays its own rate (already true since v2.48); the landlord ages, can sell the building, raise the rent, or die and leave it to a son who wants you out; friends call, drift, fall out.
- Existing state migrates in at load (same pattern as migrateV247Companies): today's people, companies, school, bank and lease landlords become roster entities; nothing the player has is lost.
- Every event the game fires must name its actors from the roster. "Your boss" is Hassan at CIB, not "your boss".

## 2. Main screen: the life story, not the dashboard
Today: seven icon tabs of numbers; the player hunts for what changed.

After, the first screen is the story (mockup attached):
- **Chapter header** — where and when you are, and what this stretch of life is ("Alexandria, 1963 — Sami, 8, a schoolboy at Collège Saint Marc").
- **This month in your life** — two or three plain sentences built from what actually happened this tick, each with its cause ("Your landlord raised the rent 8% — the building changed hands in March"). Tap any sentence for its chain.
- **Your world** — the cast: the five-to-eight entities that matter to you right now (boss, teacher, banker, landlord, mother, best friend), each a card with one line about how they are doing toward you.
- **Your numbers** — the vital chips (cash, health, happiness, net worth), each tap-to-explain, same cause-chain pattern the school and bank already use.
- The existing tabs stay, but they become depth behind the story, not the front door.

## 3. Cause chain everywhere (the standing acceptance test)
Any number on screen answers "what caused this?" in one tap, in plain words, with the disclosure line where a number is set for play. Pattern already proven: employer card (v2.47), school (v2.47.2), bank rate (v2.48). The overhaul extends it to vitals, rent, salary, exam scores, relationship strength.

## 4. What does not change
The painted art stays as is (the code-drawn house style is dropped, per the user). Free-only rule holds: no paid assets, no paid APIs. Realistic numbers with era/country anchoring and disclosed simplifications.

## Build slices (each one shippable, local proof before live)
- **S1 — Roster core**: `S.world`, entity model, load migration of people/companies/school/bank/landlords, `tickWorld` skeleton, regression tests that old saves keep every relationship. No visible change.
- **S2 — Story strip**: chapter header + "this month in your life" fed from the journal/world tick, on top of the current Timeline. First visible slice.
- **S3 — Cast cards**: "Your world" row, entities linked to the player with their one-line state; boss/teacher/banker/landlord cards first.
- **S4 — Entities act**: landlord lifecycle (sell/raise/inherit), company actions on the player, friend drift; events always name roster actors.
- **S5 — Cause-chain coverage**: vitals, rent, salary, relationships get the tap-to-explain treatment; headless scripted-lives regression (UK 1989 rich, Egypt 1960 poor, US 2010 middle) asserts cash reconciles and no actor is ever a placeholder name.
