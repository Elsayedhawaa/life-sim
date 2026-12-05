/* era-c1 0050a: the IT help desk and security operations boards printed a placeholder employer in every
   country ("Corporate IT Help Desk", "Corporate Security Operations Centre"). Both sectors are now written
   with real firms for the countries where a company page pins the year, and the placeholder is gone there.
   Countries left on the placeholder are named in the commit message: no company or regulator page pins a
   plausible firm for them yet, and a generic name is honest where a wrong name is not. che, swe and tur
   carry no emerging sector at all, which is an older gap and not this patch.
   Every firm below is a brand-existence bound: the board may offer it from the year the company existed. */
import assert from 'node:assert/strict';
import { V1_COMPANIES_BY_COUNTRY } from '../src/data/megaCareerEduMedical.js';
import { employerCandidates, getMergedCareerTracks } from '../src/systems/careerEducationEngine.js';

const PLACEHOLDERS = {
  emerging_pc_support: ['Local Computer Repair & Support Firm', 'Corporate IT Help Desk'],
  emerging_cybersecurity: ['Managed Security Service Provider', 'Corporate Security Operations Centre'],
};
const REAL = {
  usa: ['IBM', 'Hewlett-Packard'],
  egy: ['Raya Holding', 'ITWorx'],
  gbr: ['Computacenter', 'Capgemini UK'],
  deu: ['Bechtle', 'T-Systems'],
  sau: ['Saudi Business Machines', 'Elm'],
  can: ['CGI', 'OpenText'],
  fra: ['Atos', 'Capgemini'],
  ita: ['Engineering Ingegneria Informatica', 'Capgemini'],
  ind: ['Infosys', 'Wipro'],
  jpn: ['Fujitsu'],
  nld: ['KPN'],
  uae: ['Etisalat'],
};
for (const [country, names] of Object.entries(REAL)) {
  for (const [sector, placeholders] of Object.entries(PLACEHOLDERS)) {
    const pool = V1_COMPANIES_BY_COUNTRY[country][sector].map(e => e.name);
    for (const p of placeholders) assert.ok(!pool.includes(p), `${country} ${sector} still offers the placeholder ${p}`);
    for (const n of names) assert.ok(pool.includes(n), `${country} ${sector} is missing ${n}`);
    for (const e of V1_COMPANIES_BY_COUNTRY[country][sector]) assert.ok(Number.isInteger(e.founded) && e.founded > 1900, `${country} ${sector} ${e.name} needs a founded year`);
  }
}
/* A board is never left without an employer where the track is offered. */
for (const country of Object.keys(REAL)) {
  for (const [track, year] of [['legacy_pc_support', 2000], ['cybersecurity_analyst', 2010]]) {
    const industry = getMergedCareerTracks(year)[track]?.industry;
    assert.ok(employerCandidates(country, year, track, industry).length > 0, `${country} has no ${track} employer in ${year}`);
  }
}
/* The countries still on the placeholder keep it, so a later patch that forgets them shows up here. */
for (const country of ['aus', 'sgp', 'bra']) {
  for (const [sector, placeholders] of Object.entries(PLACEHOLDERS)) {
    const pool = V1_COMPANIES_BY_COUNTRY[country][sector].map(e => e.name);
    assert.ok(placeholders.some(p => pool.includes(p)), `${country} ${sector} should still read a placeholder`);
  }
}
console.log('placeholder employers ok');
