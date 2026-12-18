'use client';

import { useEffect } from 'react';
import { updateConsentMode } from '@/shared/lib/analytics';
import { useAppStore } from '@/shared/store';

/**
 * Keeps Google Tag Manager in step with the cookie choice: when the visitor
 * accepts or refuses the optional cookies (now or later, in the preferences),
 * the Consent Mode is updated. Renders nothing.
 */
export function ConsentModeSync() {
  const optional = useAppStore((s) => s.consent?.preferences);
  useEffect(() => {
    if (optional !== undefined) updateConsentMode(optional);
  }, [optional]);
  return null;
}
