export function hashStringToUint32(input: string): number {
  // FNV-1a 32-bit
  let h = 0x811c9dc5;
  for (let i = 0; i < input.length; i++) {
    h ^= input.charCodeAt(i);
    h = Math.imul(h, 0x01000193);
  }
  return h >>> 0;
}

export function pickFromList<T>(key: string, list: readonly T[]): T {
  if (!list.length) {
    throw new Error("pickFromList: empty list");
  }
  const idx = hashStringToUint32(key) % list.length;
  return list[idx]!;
}
