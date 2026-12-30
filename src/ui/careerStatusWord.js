/* Weak31 slice E leaf: the one career-status wording out of
   views.js, byte-identical apart from this header and the
   isInJail import views.js already loads; views.js imports
   both names back and re-exports them by identity, so its
   export surface is unchanged. */
import { isInJail } from '../systems/jail.js';

/* ONE CAREER STATE, ONE PLACE. The header pill reads this and nothing else decides it, so a man between jobs cannot read one
   state in the header and another on the Career tab, and a retired man is not still Founder of anything. The order is the
   order of the world: prison, a soldier, a man in work is his post, a retired man is retired even if the company he founded
   still trades under his name, and only then a founder, a student, a schoolchild, and a man looking for work. */
/* v223 - "Seeking Work" is the stored title that logic keys on; the player reads the same wording as his own chip. Display only. */
export function workTitleWord(title) { return title === 'Seeking Work' ? 'No work right now' : title; }
export function careerStatusWord(S) {
  const c = S?.career || {};
  if (isInJail(S)) return `In prison until ${S.legal.jail.untilYear}`;
  if (S?.legal?.military?.status === 'active_duty') return `Military Service (${S.legal.military.monthsRemaining}m left)`;
  /* Weak13-E: a bare old-save job read "undefined · undefined" in
     the header. Only the recorded words print. */
  if (c.employed && c.job) return [c.job.title, c.job.employer].filter(Boolean).join(' · ') || 'In work';
  if (c.retired) return 'Retired';
  /* v223 T10 - A FOUNDER OF A BUSINESS THAT TRADES. career.business keeps pointing at the first company he ever opened, so the
     header read "Founder · Hawaa Tech" for a company that closed for want of funding while the Businesses list showed
     only Specialty and its branches. The header reads the same live top-level list the Businesses screen draws. */
  const liveBiz = Array.isArray(c.businesses) && c.businesses.length
    ? c.businesses.find(b => b && !b.isBranch && !b.dead)
    : (c.business && !c.business.dead ? c.business : null);
  if (liveBiz) return liveBiz.name ? `Founder · ${liveBiz.name}` : 'Founder';
  if (S?.education?.university) return S.education.university.name ? `Student · ${S.education.university.name}` : 'Student';
  if (Number(S?.player?.age) < 18) return Number(S?.player?.age) < 6 ? 'Before school' : `${S.education.schoolName || 'School Student'}`;
  /* v223 S14 - one wording for an adult with no work: the Today card says "No work right now", so the chip says the same. */
  return 'No work right now';
}
