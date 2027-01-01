'use client';

import { grozzeRequest, type CreateLeadRequest } from '@/shared/api';
import { track } from '@/shared/lib/analytics';
import { useMutation } from '@tanstack/react-query';

/** `lead_source` values the analytics reports already use. */
const ANALYTICS_SOURCE = {
  contact: 'Contato',
  newsletter: 'Newsletter',
} as const;

/** Sends a contact message or newsletter sign-up to the Grozze API. */
export function useCreateLeadMutation() {
  return useMutation({
    meta: { analytics: { name: 'lead' } },
    mutationFn: (body: CreateLeadRequest) =>
      grozzeRequest<null>('/leads', { method: 'POST', body }),
    // Only where the lead came from: name and e-mail stay out of GTM
    onSuccess: (_data, { source, marketingConsent }) =>
      track('generate_lead', {
        lead_source: ANALYTICS_SOURCE[source],
        marketing_consent: marketingConsent,
      }),
  });
}
