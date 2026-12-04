// v670 - WHEN A TRACK FIRST EXISTS. A gated track is absent before its year, not greyed out: a 1997 board does not know the
// future. And where the work existed under another name, the board prints the era's name until the modern one arrives.
import assert from 'node:assert/strict';
const store = new Map();
globalThis.localStorage = { getItem: k => store.get(k) ?? null, setItem: (k, v) => store.set(k, String(v)), removeItem: k => store.delete(k) };
const { getMergedCareerTracks } = await import('../src/systems/careerEducationEngine.js');
const has = (year, id) => id in getMergedCareerTracks(year);
const label = (year, id) => (getMergedCareerTracks(year)[id] || {}).label;
const firstRung = (year, id) => (getMergedCareerTracks(year)[id] || {}).rungs?.[0]?.title;

for (const id of ['telecom_5g', 'data_science', 'mobile_app_development', 'cloud_devops_engineer', 'social_media_management', 'cybersecurity_analyst', 'cybersecurity', 'ai_ml', 'fintech_product', 'ev_technician', 'last_mile_delivery_ops', 'digital_content_creator', 'ecommerce_growth', 'automotive_ev', 'ai_automation']) {
  assert.equal(has(1997, id), false, `${id} does not exist in 1997`);
}
assert.equal(has(2003, 'bpo'), true, 'the Egyptian BPO industry starts in 2003, not in 1997');
assert.equal(has(2005, 'cybersecurity_analyst'), true);
assert.equal(has(2008, 'mobile_app_development'), true);
assert.equal(has(2008, 'data_science'), true);
assert.equal(has(2019, 'telecom_5g'), true);
assert.equal(has(2018, 'telecom_5g'), false, 'no 5G engineer the year before the first network');

/* The 1997 board carries the work that really existed that year. These six print from getMergedCareerTracks(1997), so a gate
   that deletes one of them is deleting a track the year had - the fault this test exists to catch, and one a round count of
   ids hid once already. */
const BOARD_1997 = {
  biotech_genomics: 'Biotech, mRNA & Genomics R&D',
  semiconductor_vlsi: 'Semiconductor & Chip Design (VLSI)',
  robotics_automation: 'Industrial Robotics & Autonomous Systems',
  quant_risk: 'Quantitative Risk & Actuarial Science',
  edtech_curriculum: 'International Curriculum & EdTech Leadership',
  aerospace_sat: 'Aerospace & Satellite Systems'
};
for (const [id, name] of Object.entries(BOARD_1997)) assert.equal(label(1997, id), name, `${id} prints its own name on the 1997 board`);
/* 77 tracks in 1997 before the gate. The seven that arrive later go (bpo 2003, cybersecurity and cybersecurity_analyst 2005,
   data_science 2008, ecommerce_operations 1998, telecom_5g 2019, and renewable_energy 2005, added to ERA_TRACK_START in v705:
   "a solar installer is not a 1997 Cairo post") and nothing else does: 77 - 7 = 70. This test still said six and 71, and
   still expected a 1997 "Solar Installer", after v705 gated the track; the gate is the later, deliberate change, so the test is the stale side. */
assert.equal(Object.keys(getMergedCareerTracks(1997)).length, 70, 'the 1997 board carries the 77 tracks it had less the seven that start later');
assert.equal(has(1997, 'renewable_energy'), false, 'v705: no solar installer on the 1997 board');
assert.equal(has(2005, 'renewable_energy'), true, 'the solar installer arrives in 2005');

assert.equal(label(1997, 'web_development'), 'Webmaster');
assert.equal(label(2010, 'web_development'), 'Web Development');
assert.equal(label(1997, 'analytics'), 'Business Analyst');
assert.equal(firstRung(1997, 'web_development'), 'Webmaster');
assert.equal(firstRung(1997, 'analytics'), 'Junior Business Analyst');
assert.equal(firstRung(2010, 'analytics'), 'Junior Data Analyst', 'the modern title starts at its own year');
assert.equal(firstRung(2010, 'web_development'), 'Web Developer');

for (const id of ['business', 'accounting', 'medicine', 'law', 'engineering', 'teaching', 'trades', 'legacy_mainframe', 'legacy_typist', 'legacy_video_store', 'legacy_telegraph_operator']) {
  assert.equal(has(1997, id), true, `${id} exists in 1997`);
}
assert.equal(has(2010, 'legacy_telegraph_operator'), false, 'the telegraph desk is gone by 2010');
console.log('v670 track years ok: 1997 carries the six era tracks by name and', Object.keys(getMergedCareerTracks(1997)).length, 'tracks in all, none of them 5G, data science, mobile apps, cloud, social media or BPO');
