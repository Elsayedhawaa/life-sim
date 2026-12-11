/* THE SHARE OF THE DOOR THE RIVAL TAKES.
   Item 1, slice four. Muse's bounds (relayed 11 Dec 2026, binding):
     - the share comes from the two shops' RELATIVE PULL - size, price and quality - not a typed number;
     - it is printed on the Places row, not only felt in the month;
     - it settles monthly in the same pricer as everything else, not as a multiplier applied afterwards;
     - the three competitor-event choices change the share, not a one-off taking.

   Both pulls are built from the terms the demand chain already prices with: the same price power it applies to
   a price ratio, the same frontage factor it applies to a floor, and a quality term on the same 0 to 100 scale it
   reads from the repeat rate. The rival's own three numbers come off the block's seed - it is a shop he can see,
   with a size, a stance on price and a quality - so nothing here is typed per shop or per event.

   The rival's share of the two shops' pull is what comes off the player's door, inside demandChain's own visit
   share, once a month, every month. */
import { hashSeed } from '../core/rng.js';
import { CONVERSION } from './companyDemandChain.js';
import { blockCompetitor } from './streetNeighbours.js';

/* The same price response the chain applies to a shop's own price ratio. */
function priceFit(priceRatio) {
  return Math.max(0.35, Math.min(1.6, Math.pow(1 / Math.max(0.2, Number(priceRatio) || 1), CONVERSION.pricePower)));
}
/* The same quality response the chain applies to the shop's quality (0-100). */
function qualityFit(quality) {
  return Math.max(0.6, Math.min(1.25, 0.75 + Math.max(0, Math.min(100, Number(quality) || 0)) * 0.005));
}
/* The same frontage factor the chain applies to a floor, against the 45 m2 reference. */
function frontageFit(areaM2) {
  const a = Number(areaM2) || 0;
  return a > 0 ? Math.max(0.5, Math.min(1.41, Math.sqrt(a / 45))) : 1;
}

/* THE RIVAL, AS A SHOP WITH THREE NUMBERS. Derived from the block's own seed so the same rival always trades the
   same way, and so a shop that moves street meets a different rival. */
export function rivalPull(S, biz, rival) {
  const key = `${S && S.seed != null ? S.seed : 0}|rival|${biz && (biz.id || biz.name) || ''}|${rival && rival.name || ''}`;
  const h = hashSeed(key);
  const stance = ['undercutting', 'matching', 'premium'][h % 3];
  const priceRatio = stance === 'undercutting' ? 0.88 : stance === 'premium' ? 1.14 : 1;
  const quality = 45 + ((h >>> 9) % 31);          // 45 to 75
  const areaM2 = [45, 90, 120][(h >>> 17) % 3];
  return {
    stance, priceRatio, quality, areaM2,
    pull: priceFit(priceRatio) * qualityFit(quality) * frontageFit(areaM2),
  };
}

/* HIS OWN SHOP, ON THE SAME THREE TERMS. Size from the premises, quality from the repeat rate the month already
   prices, price from the catalogue's own multiplier. */
export function playerPull(S, biz) {
  const areaM2 = Number(biz && biz.premises && biz.premises.areaM2) || 0;
  const quality = Math.max(0, Math.min(100, (Number(biz && biz.repeatRate) || 0.5) * 100));
  const priceRatio = Math.max(0.5, Math.min(2, Number(biz && biz.priceLevel) || 1));
  return { quality, areaM2, priceRatio, pull: priceFit(priceRatio) * qualityFit(quality) * frontageFit(areaM2) };
}

/* The share of the two shops' pull that goes to the rival, 0 to 0.5: two shops on one street split the trade, so
   the rival can never take more than half of what the pair would have had, and a shop with no rival on its block
   keeps all of its own. */
export function rivalShareFor(S, biz, rival) {
  if (!biz || !rival) return 0;
  const them = rivalPull(S, biz, rival);
  const him = playerPull(S, biz);
  const total = them.pull + him.pull;
  if (!(total > 0)) return 0;
  return Math.max(0, Math.min(0.5, them.pull / total));
}

/* WHAT TWO SHOPS ON A STREET ACTUALLY FIGHT OVER (Muse's ruling, relayed 11 Dec 2026): the trade that is not
   already his. A repeat customer comes back whatever the rival does; the passing trade, the first-timers and the
   uncommitted are the contested part, and that is 1 minus his own repeat rate - read off his shop's record, so it
   moves as he earns loyalty and nothing is typed in. The rival then takes his share of that contested trade, not of
   the whole door: a shop that keeps every customer loses nothing to a rival however good it is, which is also the
   case that would have gone to -4,936 under the whole-door version. */
export function contestedShareFor(S, biz) {
  if (!biz) return 0;
  const rival = blockCompetitor(S, biz);
  if (!rival) return 0;
  const rate = Math.max(0, Math.min(1, Number(biz.repeatRate ?? 0.5)));
  const contested = 1 - rate;
  return { rival, contested, split: rivalShareFor(S, biz, rival), lost: contested * rivalShareFor(S, biz, rival) };
}
