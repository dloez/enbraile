export const CARTRIDGE_COLOURS = 8;

const SKIPPED = new Set(["pokemon", "pokémon"]);

const GLYPHS: Record<string, string> = {
  A: "010101111101101",
  B: "110101110101110",
  C: "011100100100011",
  D: "110101101101110",
  E: "111100110100111",
  F: "111100110100100",
  G: "011100101101011",
  H: "101101111101101",
  I: "111010010010111",
  J: "001001001101010",
  K: "101101110101101",
  L: "100100100100111",
  M: "101111111101101",
  N: "110101101101101",
  O: "010101101101010",
  P: "110101110100100",
  Q: "010101101110011",
  R: "110101110101101",
  S: "011100010001110",
  T: "111010010010010",
  U: "101101101101111",
  V: "101101101101010",
  W: "101101111111101",
  X: "101101010101101",
  Y: "101101010010010",
  Z: "111001010100111",
  "0": "111101101101111",
  "1": "010110010010111",
  "2": "110001010100111",
  "3": "110001010001110",
  "4": "101101111001001",
  "5": "111100110001110",
  "6": "111100111101111",
  "7": "111001010010010",
  "8": "111101111101111",
  "9": "111101111001111",
};

function plain(word: string): string {
  return word.normalize("NFD").replace(/\p{Mn}/gu, "").toUpperCase();
}

export function cartridgeLetter(name: string): string | null {
  const words = name.split(/[^\p{L}\p{N}]+/u).filter(Boolean);
  const word = words.find((w) => !SKIPPED.has(w.toLowerCase())) ?? words[0];
  const letter = word ? plain(word)[0] : undefined;
  return letter && GLYPHS[letter] ? letter : null;
}

export function cartridgeColour(name: string): number {
  let hash = 2166136261;
  for (const char of name.trim().toLowerCase()) {
    hash ^= char.codePointAt(0)!;
    hash = Math.imul(hash, 16777619) >>> 0;
  }
  return (hash % CARTRIDGE_COLOURS) + 1;
}

export function glyphPath(letter: string, left: number, top: number, scale: number): string {
  const rows = GLYPHS[letter] ?? "";
  let d = "";
  for (let i = 0; i < rows.length; i += 1)
    if (rows[i] === "1") d += `M${left + (i % 3) * scale} ${top + Math.floor(i / 3) * scale}h${scale}v${scale}h-${scale}z`;
  return d;
}
