import { canOptimizeImage } from './imageHosts';

/** Live site whose image optimizer the static test copy borrows. */
const OPTIMIZER = 'https://grozze.com/_next/image/';

/**
 * `next/image` loader of the static test copy, which has no server to
 * resize images: catalog posters (~3 MB each) come resized from the live
 * site, exactly as visitors get them there. Local files load as they are.
 */
export default function previewImageLoader({
  src,
  width,
  quality,
}: {
  src: string;
  width: number;
  quality?: number;
}): string {
  if (!canOptimizeImage(src))
    return src.startsWith('/')
      ? `${process.env.NEXT_PUBLIC_BASE_PATH || ''}${src}?w=${width}`
      : src;
  const params = new URLSearchParams({
    url: src,
    w: String(width),
    q: String(quality ?? 75),
  });
  return `${OPTIMIZER}?${params}`;
}
