const tones = [
  "bg-blue-600/20 text-blue-700 dark:text-blue-300",
  "bg-emerald-600/20 text-emerald-700 dark:text-emerald-300",
  "bg-amber-600/20 text-amber-700 dark:text-amber-300",
  "bg-violet-600/20 text-violet-700 dark:text-violet-300",
  "bg-rose-600/20 text-rose-700 dark:text-rose-300",
  "bg-cyan-600/20 text-cyan-700 dark:text-cyan-300",
];

/** The same name always gets the same color, to tell people and places apart. */
export function toneOf(name: string): string {
  let sum = 0;
  for (const letter of name) sum = (sum * 31 + letter.charCodeAt(0)) >>> 0;
  return tones[sum % tones.length];
}
