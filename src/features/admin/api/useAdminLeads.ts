'use client';

import type { GrozzeLead } from '@/shared/api';
import { keepPreviousData, useMutation, useQuery } from '@tanstack/react-query';
import { exportLeadsCsv } from '../lib';
import { grozzeAdmin, type AdminLeadsListParams } from './grozzeAdmin';

export function useAdminLeadsQuery(params: AdminLeadsListParams) {
  return useQuery({
    queryKey: ['grozze', 'admin', 'leads', params],
    queryFn: () => grozzeAdmin.leads(params),
    placeholderData: keepPreviousData,
    staleTime: 0,
  });
}

const EXPORT_PAGE_SIZE = 500;

/** Downloads every lead that matches the filters, not just the visible page. */
export function useExportLeadsMutation() {
  return useMutation({
    mutationFn: async (
      filters: Pick<AdminLeadsListParams, 'source' | 'search'>
    ) => {
      // By id: a lead that arrives meanwhile shifts the pages and repeats a row
      const leads = new Map<string, GrozzeLead>();
      for (let page = 1; ; page++) {
        const { items } = await grozzeAdmin.leads({
          ...filters,
          page,
          pageSize: EXPORT_PAGE_SIZE,
        });
        for (const lead of items) leads.set(lead.id, lead);
        if (items.length < EXPORT_PAGE_SIZE) break;
      }
      exportLeadsCsv([...leads.values()]);
    },
  });
}
