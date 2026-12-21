import sharp from 'sharp';
import { paletteOfPixels, type PosterPalette } from '@/entities/movie';

// Server only (sharp): kept next to the page that uses it, out of the
// entity barrel that client components import.

const memo = new Map<string, Promise<PosterPalette | null>>();

/**
 * Palette of a poster image (server only, cached by URL). Null when the
 * image can't be read or has no color: callers keep their theme.
 */
export function posterPalette(url: string): Promise<PosterPalette | null> {
  if (!/^https:\/\//.test(url)) return Promise.resolve(null);
  let pending = memo.get(url);
  if (!pending) {
    pending = (async () => {
      try {
        const response = await fetch(url, {
          next: { revalidate: 86400 },
          signal: AbortSignal.timeout(4000),
        });
        if (!response.ok) return null;
        const input = Buffer.from(await response.arrayBuffer());
        const { data, info } = await sharp(input)
          .resize(40, 60, { fit: 'cover' })
          .removeAlpha()
          .raw()
          .toBuffer({ resolveWithObject: true });
        return paletteOfPixels(data, info.channels);
      } catch {
        return null;
      }
    })();
    memo.set(url, pending);
    // A failure isn't kept: the next render tries again
    void pending.then((palette) => {
      if (!palette) memo.delete(url);
    });
  }
  return pending;
}
