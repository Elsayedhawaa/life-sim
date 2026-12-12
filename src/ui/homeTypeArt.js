import { missingCountry } from '../data/countries.js';
import {propertyStyle} from '../data/localPropertyStyles.js';
// Static, free home-type artwork. No network calls or paid runtime services.
export function renderHomeTypeArt(shape='apartment', country=missingCountry(), size=84, styleId=null) {
 const labels={studio:'Studio building',apartment:'Apartment block',duplex:'Two-level home',penthouse:'Rooftop top-floor flat',townhouse:'Terraced townhouse',twin_house:'Attached twin home',villa:'Detached villa',chalet:'Coastal chalet',mansion:'Large estate',land:'Land plot',commercial:'Shop building'};
 const label=labels[shape]||'Home';
 /* v457: the Egypt drawings are art on cream paper (a JPEG, so the paper is part of the image). They
    carry a class instead of an inline mix-blend-mode so the theme can decide: multiply in Light, where
    the paper blends into the cream card, and its own paper chip in Dark, where multiply had nothing
    light to blend into and the building read as a black silhouette. */
 const style=propertyStyle(shape==='cabin'?'usa_rural_cabin':styleId);
 if(style)return `<img decoding="async" src="assets/homes/${style.art}" alt="${style.name}" width="${size}" height="${size}" style="object-fit:contain;flex-shrink:0;border-radius:8px">`;
 if(country==='egy'&&['apartment','villa'].includes(shape))return `<img decoding="async" class="home-art-egy" src="assets/homes/egypt-${shape}.jpg" alt="${label}" width="${size}" height="${size}" style="object-fit:contain;flex-shrink:0;border-radius:8px">`;
 const flat=['egy','sau','uae'].includes(country);const roof=(x,y,w)=>flat?`<path d="M${x-2} ${y}h${w+4}v-5h-${w+4}Z" fill="#c7b28d"/>`:`<path d="M${x-3} ${y}l${w/2+3}-15 ${w/2+3} 15Z" fill="#a08270"/>`;
 const block=(x,y,w,h)=>`<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="#ddcbaa"/>${roof(x,y,w)}${Array.from({length:Math.max(1,Math.floor(h/19))},(_,i)=>Array.from({length:Math.max(1,Math.floor(w/16))},(_,j)=>`<rect x="${x+5+j*15}" y="${y+6+i*18}" width="7" height="10" fill="#a7b3b0"/><path d="M${x+5+j*15} ${y+17+i*18}h9"/>`).join('')).join('')}`;
 const art={studio:block(28,44,58,39),apartment:block(31,16,52,69),duplex:block(20,27,48,57)+block(68,47,28,37),penthouse:block(18,53,78,32)+block(39,27,48,26)+'<path d="M18 48h78M24 41v12M32 41v12"/>',townhouse:[12,43,74].map(x=>block(x,32,29,53)).join(''),twin_house:block(15,35,42,50)+block(57,35,42,50)+'<path d="M57 30v55" stroke-width="2"/>',villa:block(22,37,70,47)+block(59,22,28,16),chalet:block(24,48,66,34)+'<path d="M12 94q20-7 40 0t40 0" stroke="#8caeb2"/>',mansion:block(10,42,28,42)+block(38,25,40,59)+block(78,42,28,42)+'<path d="M43 84V60h30v24M49 60v24M66 60v24"/>',land:'<path d="M15 81l23-40 59 9-18 39Z" fill="#bbc39b"/>',commercial:block(16,42,84,43)+'<path d="M16 57h84v12H16Z" fill="#aab18e"/>'};
 return `<svg width="${size}" height="${size}" viewBox="0 0 116 108" role="img" aria-label="${label}" style="flex-shrink:0"><rect width="116" height="108" rx="10" fill="#f6efdf"/><ellipse cx="58" cy="87" rx="49" ry="6" fill="#d8ccaf"/><g stroke="#81735e" stroke-width="1.2" stroke-linejoin="round">${art[shape]||art.apartment}</g></svg>`;
}
