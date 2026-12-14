export type BannerTheme = {
  label: string;
  bg: string; // flat colour behind the text / photo
  dark: boolean; // true = light text on a dark background
};

// Flat pastel colours from the homepage design, plus black. Older gradient keys still resolve (mapped to the closest colour).
const pink = { label: "Pink", bg: "#f8cfd9", dark: false };
const sun = { label: "Sun", bg: "#f7e58a", dark: false };
const lilac = { label: "Lilac", bg: "#dcd3f7", dark: false };
const peach = { label: "Peach", bg: "#fde3cf", dark: false };
const sage = { label: "Sage", bg: "#d9e8d2", dark: false };
const sky = { label: "Sky", bg: "#cfe4f8", dark: false };
const ink = { label: "Black", bg: "#141414", dark: true };

export const BANNER_THEMES: Record<string, BannerTheme> = {
  pink,
  sun,
  lilac,
  peach,
  sage,
  sky,
  ink,
  // legacy keys from the first design
  royal: ink,
  rose: pink,
  emerald: sage,
  sunset: peach,
  violet: lilac,
  mint: sage,
  blush: pink,
};

export const THEME_KEYS = ["pink", "sun", "lilac", "peach", "sage", "sky", "ink"];

export function themeOf(key: string): BannerTheme {
  return BANNER_THEMES[key] ?? pink;
}
