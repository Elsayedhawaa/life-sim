/* Weak37 slice E leaf: the chapter accent colour out of
   views.js, byte-identical apart from this header and the
   imports views.js already loads; views.js imports the name
   back and re-exports it by identity, so its export surface is
   unchanged. */
import { CHAPTER_ACCENTS } from './chapterWording.js';
import { getCurrentChapter } from '../systems/storyLibrary.js';

export function chapterAccentCssVar(S) {
  const ch = getCurrentChapter(S);
  return CHAPTER_ACCENTS[ch.id] || '#A63820';
}
