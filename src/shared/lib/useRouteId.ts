'use client';

import { usePathname } from 'next/navigation';
import { ANY_ID } from './anyId';

/**
 * The id a page shows. The static test copy has one page per route, served
 * for any id, so there it's read from the address (always the last segment).
 */
export function useRouteId(id: string): string {
  const pathname = usePathname();
  if (id !== ANY_ID) return id;
  return pathname.split('/').filter(Boolean).pop() ?? id;
}
