/* era-c1 0050b: real firms in the three emerging IT pools (web development, mobile apps, cloud and DevOps).
   Every name is a firm the user's world already carries a founding year for, from a company page quoted in the
   0050a commit and in its row of src/data/employerFounded.js: IBM 1911, Hewlett-Packard 1939, OpenText 1991,
   Capgemini 1967, Capgemini UK 1967, Computacenter 1981, Bechtle 1983, T-Systems 2000, SBM 1981, Elm 1988,
   CGI 1976, Atos 1997, Infosys 1981, Fujitsu 1935, KPN 1989, Etisalat 1976, ITWorx 1994. The year rides on the pool entry, so the board offers a firm
   from the year it existed and never before.
   Left out because no company page pins the year in this run, and named in the commit: stc, Wipro, Raya Holding and
   Engineering Ingegneria Informatica (their rows carry a reviewer-list or safe-later year, not a company statement).
   Left generic and named in the commit: egy emerging_web_dev, because no Egyptian IT firm in the repo predates the
   web track's first year (ITWorx 1994 is the earliest, and the track opens in 1991). Australia, Singapore and
   Brazil keep their generic names for the same reason: no company or regulator page in the repo pins a year.
   On the base this test fails: every one of these pools still held the two placeholder names. */
import assert from 'node:assert/strict';
import { V1_COMPANIES_BY_COUNTRY } from '../src/data/megaCareerEduMedical.js';
import { createNewLifeState, ensureExtendedState } from '../src/core/schema.js';
import { listAvailableJobs } from '../src/systems/careerEducationEngine.js';

const SECTORS = ['emerging_web_dev', 'emerging_mobile_apps', 'emerging_cloud_devops'];
const PLACEHOLDERS = new Set([
  'Web Design Studio', 'Software Product Company', 'Mobile Application Studio',
  'Digital Product Company', 'Cloud Infrastructure Provider', 'Software Platform Operations Team',
]);
const FIRMS = {
  usa: ['IBM', 'Hewlett-Packard', 'OpenText'],
  gbr: ['IBM', 'Capgemini UK', 'Computacenter'],
  deu: ['IBM', 'Bechtle', 'T-Systems'],
  sau: ['SBM', 'Elm'],
  can: ['IBM', 'CGI', 'OpenText'],
  fra: ['IBM', 'Capgemini', 'Atos'],
  ita: ['IBM', 'Capgemini'],
  ind: ['IBM', 'Infosys'],
  jpn: ['IBM', 'Fujitsu'],
  nld: ['IBM', 'KPN'],
  uae: ['Etisalat', 'IBM'],
  egy: ['ITWorx'],
};

for (const [country, firms] of Object.entries(FIRMS)) {
  for (const sector of SECTORS) {
    const pool = V1_COMPANIES_BY_COUNTRY[country][sector];
    assert.ok(pool && pool.length, `${country} ${sector} pool missing`);
    for (const entry of pool) {
      if (country === 'egy' && sector === 'emerging_web_dev') {
        assert.ok(PLACEHOLDERS.has(entry.name), 'egy web keeps its generic names: ' + entry.name);
        continue;
      }
      assert.ok(!PLACEHOLDERS.has(entry.name), `${country} ${sector} still prints the placeholder ${entry.name}`);
      assert.ok(firms.includes(entry.name), `${country} ${sector} carries an unexpected name ${entry.name}`);
      assert.equal(typeof entry.founded, 'number', `${country} ${sector} ${entry.name} carries no founding year`);
    }
  }
}

const offered = (country, year, track) => {
  const S = createNewLifeState({ seed: 3, country, birthYear: 1960, gender: 'm' });
  ensureExtendedState(S);
  S.year = year;
  S.player.age = year - 1960;
  const job = listAvailableJobs(S).find((j) => j.track === track);
  return job ? job.employer : null;
};

/* A board reads a real firm, never the placeholder, and only from the year the firm existed. */
assert.ok(['IBM', 'Hewlett-Packard'].includes(offered('usa', 1996, 'web_development')), 'usa web 1996 reads a firm that existed');
assert.equal(offered('sau', 1996, 'web_development'), 'SBM', 'sau web 1996: SBM (1981) is the only Saudi firm in the pool that existed');
assert.ok(['SBM', 'Elm Company'].includes(offered('sau', 2006, 'web_development')), 'sau web 2006 reads a firm that existed');
assert.equal(offered('egy', 2010, 'mobile_app_development'), 'ITWorx', 'egy mobile 2010 reads ITWorx (1994)');
assert.ok(FIRMS.gbr.includes(offered('gbr', 2010, 'cloud_devops_engineer')), 'gbr cloud 2010 reads a real firm');
for (const country of Object.keys(FIRMS)) {
  if (country === 'egy') continue; /* egy web keeps its generic names by design */
  for (const track of ['web_development', 'mobile_app_development', 'cloud_devops_engineer']) {
    const name = offered(country, 2026, track);
    if (name) assert.ok(!PLACEHOLDERS.has(name), `${country} ${track} 2026 prints ${name}`);
  }
}
console.log('0050b emerging IT pools ok');
