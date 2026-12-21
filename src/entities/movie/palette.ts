/** A page palette taken from a poster (same tokens as a studio theme). */
export interface PosterPalette {
  accent: string;
  accentHover: string;
  onAccent: string;
  accentSoft: string;
  bg: string;
  surface: string;
  surface2: string;
  hero: string;
}

type Hsl = [h: number, s: number, l: number];

const clamp = (v: number, min: number, max: number) =>
  Math.min(max, Math.max(min, v));

function rgbToHsl(r: number, g: number, b: number): Hsl {
  r /= 255;
  g /= 255;
  b /= 255;
  const max = Math.max(r, g, b);
  const min = Math.min(r, g, b);
  const l = (max + min) / 2;
  if (max === min) return [0, 0, l];
  const d = max - min;
  const s = l > 0.5 ? d / (2 - max - min) : d / (max + min);
  const h =
    max === r
      ? ((g - b) / d + (g < b ? 6 : 0)) * 60
      : max === g
        ? ((b - r) / d + 2) * 60
        : ((r - g) / d + 4) * 60;
  return [h, s, l];
}

function hslToRgb([h, s, l]: Hsl): [number, number, number] {
  const k = (n: number) => (n + h / 30) % 12;
  const a = s * Math.min(l, 1 - l);
  const f = (n: number) =>
    l - a * Math.max(-1, Math.min(k(n) - 3, Math.min(9 - k(n), 1)));
  return [f(0), f(8), f(4)].map((v) => Math.round(v * 255)) as [
    number,
    number,
    number,
  ];
}

const hex = (hsl: Hsl) =>
  '#' +
  hslToRgb(hsl)
    .map((v) => v.toString(16).padStart(2, '0'))
    .join('');

/** WCAG relative luminance and contrast ratio. */
function luminance(hsl: Hsl): number {
  const [r, g, b] = hslToRgb(hsl).map((v) => {
    const c = v / 255;
    return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}
const contrast = (a: Hsl, b: Hsl) => {
  const [x, y] = [luminance(a), luminance(b)].sort((p, q) => q - p);
  return (x + 0.05) / (y + 0.05);
};

const BINS = 18;
/** Under this share of colored pixels the poster counts as black and white. */
const MIN_COLORED_SHARE = 0.08;

/**
 * Palette of a poster's pixels: `bg`/`surface`/`hero` from its most
 * present color (kept very dark, so text stays readable), the accent from
 * its most vivid one (lightened until it reads on that background).
 * Null for a black-and-white poster: the page keeps its theme.
 */
export function paletteOfPixels(
  data: Uint8Array | Buffer,
  channels: number
): PosterPalette | null {
  const count = new Array<number>(BINS).fill(0);
  const vivid = new Array<number>(BINS).fill(0);
  const satSum = new Array<number>(BINS).fill(0);
  const hueSin = new Array<number>(BINS).fill(0);
  const hueCos = new Array<number>(BINS).fill(0);
  let pixels = 0;
  let colored = 0;
  for (let i = 0; i + 2 < data.length; i += channels) {
    pixels++;
    const [h, s, l] = rgbToHsl(data[i], data[i + 1], data[i + 2]);
    if (l < 0.07 || l > 0.95 || s < 0.15) continue;
    colored++;
    const bin = Math.floor(h / (360 / BINS)) % BINS;
    count[bin]++;
    vivid[bin] += s * (1 - Math.abs(l - 0.5) * 2);
    satSum[bin] += s;
    hueSin[bin] += Math.sin((h * Math.PI) / 180);
    hueCos[bin] += Math.cos((h * Math.PI) / 180);
  }
  if (!pixels || colored / pixels < MIN_COLORED_SHARE) return null;
  const top = (scores: number[]) =>
    scores.reduce((best, v, i) => (v > scores[best] ? i : best), 0);
  const hueOf = (bin: number) =>
    ((Math.atan2(hueSin[bin], hueCos[bin]) * 180) / Math.PI + 360) % 360;

  const baseBin = top(count);
  const accentBin = top(vivid);
  const baseHue = hueOf(baseBin);
  const accentHue = hueOf(accentBin);
  const baseSat = clamp((satSum[baseBin] / count[baseBin]) * 0.6, 0.18, 0.45);
  const accentSat = clamp(satSum[accentBin] / count[accentBin], 0.55, 0.9);

  const bg: Hsl = [baseHue, baseSat, 0.055];
  let accent: Hsl = [accentHue, accentSat, 0.6];
  // Eyebrows and links are accent text on the page background
  while (contrast(accent, bg) < 7 && accent[2] < 0.85)
    accent = [accentHue, accentSat, accent[2] + 0.02];
  let onAccent: Hsl = [accentHue, 0.6, 0.12];
  while (contrast(onAccent, accent) < 4.5 && onAccent[2] > 0.02)
    onAccent = [accentHue, 0.6, onAccent[2] - 0.02];
  const [r, g, b] = hslToRgb(accent);

  return {
    accent: hex(accent),
    accentHover: hex([accentHue, accentSat, Math.min(0.92, accent[2] + 0.08)]),
    onAccent: hex(onAccent),
    accentSoft: `rgba(${r}, ${g}, ${b}, 0.12)`,
    bg: hex(bg),
    surface: hex([baseHue, baseSat * 0.85, 0.1]),
    surface2: hex([baseHue, baseSat * 0.8, 0.14]),
    hero: hex([baseHue, baseSat, 0.085]),
  };
}
