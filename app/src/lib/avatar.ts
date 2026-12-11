/** Avatar fills: tints of the palette, so they never read as a pool state. */
const AVATAR_TONES = [
  "bg-[#ffd3ca] text-foreground",
  "bg-[#bff0e1] text-foreground",
  "bg-[#ffedbf] text-foreground",
  "bg-secondary text-secondary-foreground",
  "bg-card text-card-foreground",
] as const;

/** A stable avatar fill for a name or wallet address. */
export function avatarTone(seed: string): string {
  let hash = 0;
  for (const character of seed) {
    hash = (hash * 37 + character.charCodeAt(0)) >>> 0;
  }
  return AVATAR_TONES[hash % AVATAR_TONES.length];
}
