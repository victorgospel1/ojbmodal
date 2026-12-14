/** Soft pastel fills (from the design) used behind product photos and as the empty-photo placeholder. */
export const PASTELS = ["#f8cfd9", "#f7e58a", "#dcd3f7", "#fde3cf", "#d9e8d2", "#cfe4f8"];

export function pastelFor(seed: string) {
  let h = 0;
  for (let i = 0; i < seed.length; i++) h = (h * 31 + seed.charCodeAt(i)) >>> 0;
  return PASTELS[h % PASTELS.length];
}
