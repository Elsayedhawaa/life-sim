/* One list, said the way a person says it: "A", "A and B", "A, B and C".
   Used where a sentence names the world events behind a pay change, so the
   names do not arrive as a comma run inside the clause that introduces them. */
export function listPhrase(names) {
  const list = (names || []).filter(Boolean).map(String);
  if (list.length <= 1) return list[0] || '';
  if (list.length === 2) return `${list[0]} and ${list[1]}`;
  return `${list.slice(0, -1).join(', ')} and ${list[list.length - 1]}`;
}
