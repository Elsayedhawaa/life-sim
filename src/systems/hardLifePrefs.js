// v414: Hard life events toggle state.
// Design call (disclosed): the flip is written to the save on the click itself. The reload path
// reads prefs out of the saved state, so a flip that only touched memory came back On after a
// refresh (the reviewer found this on the shipped build too). One writer for the preference keeps
// the view, the handler and the save in step.
import { saveGameToStorage } from '../core/gameLoop.js';

export function toggleHardLifeEvents(S) {
  S.prefs ??= {};
  // Undefined means On (the default), so the first click turns the events off.
  S.prefs.hardLifeEvents = S.prefs.hardLifeEvents === false;
  saveGameToStorage(S);
  return S.prefs.hardLifeEvents;
}
