// Construction company screens: crews are read on Team, Places makes no claim about missing premises.
import { crewRosterHtml } from '../src/ui/companyConstructionView.js';
const S = { propertyDev: { projects: [] } };
const biz = {
  id: 'b1', staff: [{ id: 'e1' }, { id: 'w1' }, { id: 'w2' }],
  construction: { jobs: [], crews: [{ id: 'c1', name: 'Test crew (fixture)', engineerId: 'e1', workerIds: ['w1', 'w2', 'gone'], projectId: null }] }
};
const html = crewRosterHtml(S, biz);
if (!html.includes('Test crew (fixture)') || !html.includes('3 people') || !html.includes('free')) throw new Error('crew row wrong: ' + html);
if (crewRosterHtml(S, { staff: [], construction: { crews: [] } }) !== '') throw new Error('empty crews must print nothing');
console.log('ok');
