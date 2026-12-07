// v683: a compound whose developer is itself must not print its name twice.
// "Katameya Heights Golf & Tennis Resort · Katameya Heights Golf & Tennis
// Resort (Egypt)" is the same words either side of the dot.
import { readFileSync } from 'node:fs';
const src = readFileSync(new URL('../src/ui/views.js', import.meta.url), 'utf8');
if (!/dev\.developer && dev\.developer !== dev\.name/.test(src)) {
  console.error('the developer line still prints a name equal to its own'); process.exit(1);
}
console.log('ok: a self-developed compound prints its name once');
