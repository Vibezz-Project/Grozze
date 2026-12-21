'use client';

import { useState, type ReactNode } from 'react';
import {
  MutationCache,
  QueryCache,
  QueryClient,
  QueryClientProvider,
} from '@tanstack/react-query';
import { useAppStore } from '@/shared/store';
import {
  type AnalyticsEvent,
  type AnalyticsParams,
  track,
} from '@/shared/lib/analytics';
import { retryGrozzeQuery } from './grozze';

/**
 * `meta.analytics` of a mutation: `name` says what failed in `app_error`,
 * `success` (+ `params`) is the event sent when it works.
 */
interface MutationAnalytics {
  name: string;
  success?: AnalyticsEvent;
  params?: AnalyticsParams;
}

const analyticsOf = (meta: Record<string, unknown> | undefined) =>
  meta?.analytics as MutationAnalytics | undefined;

/** HTTP status of an API error, when it has one. */
const statusOf = (err: unknown) =>
  typeof (err as { status?: unknown })?.status === 'number'
    ? (err as { status: number }).status
    : undefined;

/** The error's message without anything that looks like an e-mail. */
const safeMessage = (err: unknown) =>
  (err instanceof Error ? err.message : String(err || ''))
    .replace(/\S+@\S+/g, '[e-mail]')
    .slice(0, 100);

function createQueryClient() {
  return new QueryClient({
    // Every failed mutation surfaces its message in the global toast
    mutationCache: new MutationCache({
      onError: (err, _variables, _context, mutation) => {
        useAppStore
          .getState()
          .toast(err instanceof Error ? err.message : 'Algo deu errado.');
        track('app_error', {
          error_type: 'form',
          error_context: analyticsOf(mutation.meta)?.name || 'mutation',
          error_status: statusOf(err),
          error_message: safeMessage(err),
        });
      },
      onSuccess: (_data, _variables, _context, mutation) => {
        const analytics = analyticsOf(mutation.meta);
        if (analytics?.success) track(analytics.success, analytics.params);
      },
    }),
    // A screen's data that didn't load (after the retries). 401 is just a
    // visitor without a session, not an error
    queryCache: new QueryCache({
      onError: (err, query) => {
        const status = statusOf(err);
        if (status === 401) return;
        track('app_error', {
          error_type: 'load',
          error_context: query.queryKey.slice(0, 2).join('/').slice(0, 100),
          error_status: status,
          error_message: safeMessage(err),
        });
      },
    }),
    defaultOptions: {
      queries: {
        staleTime: 60_000,
        retry: retryGrozzeQuery,
        // Coming back to the tab doesn't refetch: stale data waits for the
        // next screen that needs it
        refetchOnWindowFocus: false,
      },
      mutations: { retry: 0 },
    },
  });
}

export function QueryProvider({ children }: { children: ReactNode }) {
  const [client] = useState(createQueryClient);
  return <QueryClientProvider client={client}>{children}</QueryClientProvider>;
}
