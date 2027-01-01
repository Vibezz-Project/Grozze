import type { NextConfig } from 'next';
import { OPTIMIZED_IMAGE_HOSTS } from './src/shared/lib/imageHosts';

/** Static test copy of the site (see src/shared/api/catalog/preview.ts). */
const preview: NextConfig = process.env.NEXT_PUBLIC_SESSIONS_API_URL
  ? {
      output: 'export',
      basePath: process.env.NEXT_PUBLIC_BASE_PATH || undefined,
    }
  : {};

const nextConfig: NextConfig = {
  ...preview,
  trailingSlash: true,
  images: {
    // Only these hosts are fetched by the optimizer (see imageHosts.ts)
    remotePatterns: OPTIMIZED_IMAGE_HOSTS.map((hostname) => ({
      protocol: 'https' as const,
      hostname,
    })),
    // 60 for posters in lists (small, many per page), 75 for everything else
    qualities: [60, 75],
    formats: ['image/webp'],
    // Catalog file names change with the image, so a long cache is safe
    minimumCacheTTL: 60 * 60 * 24 * 30,
    ...(preview.output && {
      loader: 'custom' as const,
      loaderFile: './src/shared/lib/previewImageLoader.ts',
    }),
  },
};

export default nextConfig;
