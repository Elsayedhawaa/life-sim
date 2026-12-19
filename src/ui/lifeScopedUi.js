/* UI state that describes ONE life: its searches, filters, pages, picked
   business/property/study choices, sub-tabs and queued overlays. A new life
   (or the next generation) starts with none of it applied, so no tab opens
   already narrowed, paged or pointed at the last life's records, and no
   Gazette, year review or skip receipt from that life covers this one.
   Theme and the new-life draft are the player's, not a life's, and stay. */
export const LIFE_SCOPED_UI_DEFAULTS = {
  peopleSub: 'circle', peopleSubChosen: false, workSub: null, reSub: 'myhome', finSub: 'cashflow',
  lifeSub: 'cars', worldSub: 'passports',
  journalType: 'all', journalQuery: '', journalYear: 'all', journalShowAll: false,
  ledgerFilter: 'all', stmtMonth: null,
  jobQuery: '', jobShowAll: false, gigQuery: '',
  bizQuery: '', bizSector: 'all',
  carQuery: '', carClass: 'all', carPage: 0, carColorIdx: 0, carTrimId: 'base',
  shopQuery: '', shopCat: 'all', shopEra: 'all', shopPage: 0, shopShelfStart: null,
  vacQuery: '', vacRegion: 'all', vacPage: 0,
  reQuery: '', reCompare: [], reAffordableOnly: false,
  furnishQuery: '', furnishShow: 'all', landQuery: '',
  bizCompany: null, bizView: 'list', bizDesk: 'owned', bizTab: 'overview',
  bizBranch: null, bizEmployee: null, bizPlan: null,
  reUnitId: '', reFinishId: 'standard', rePlanId: 'cash', propMarket: 'local',
  roomDetail: null, furnishHomeId: null, consentHomeId: null, landSpec: null,
  previewShape: null, cadFloor: -1,
  postgradUni: {}, postgradSubject: {},
  studyDest: null, studyFunding: null, studyLevel: null, studyMajor: null, studyUni: null,
  gulfTarget: 'uae',
  turnResult: null, skipReceipt: null, statFlash: null, toastMsg: '',
  yearReview: [], yearReviewSeen: 0,
  chapterOne: false, chapterOneLife: null,
  _lastRenderedTab: null, _lastSceneKey: null,
  /* Six-lives D: the last life's confirm-arm and 3D/architecture view
     picks are that life's too. A write-off armed on the old life's
     project, or a cutaway/night view of its home, must not greet the
     next life. */
  devWriteOff: null,
  vis3dTilt: 0, vis3dNight: false, vis3dCutaway: false,
  archViewMode: 'elevation', solarTime: 'noon',
  cadCyanotype: false, cadShowMep: false
};
/* Per-business launch picks are keyed by the old life's business types
   (bizRunBy_<type>, bizLaunchMgr_<type>, bizLaunchDistrict_<type>,
   bizLaunchUnit_<type>, bizAllowDup_<type>); they are deleted, not reset,
   so no manager, district or unit from that life is pre-picked. */
const DYNAMIC_LIFE_SCOPED = /^biz(RunBy|LaunchMgr|LaunchDistrict|LaunchUnit|AllowDup)_/;
export function resetLifeScopedUi(uiState) {
  if (!uiState) return uiState;
  for (const key of Object.keys(uiState)) {
    if (DYNAMIC_LIFE_SCOPED.test(key)) delete uiState[key];
  }
  for (const [k, v] of Object.entries(LIFE_SCOPED_UI_DEFAULTS)) {
    uiState[k] = Array.isArray(v) ? [] : (v && typeof v === 'object' ? {} : v);
  }
  return uiState;
}
