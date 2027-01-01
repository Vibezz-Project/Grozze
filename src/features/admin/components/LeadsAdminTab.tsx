'use client';

import { useState } from 'react';
import type { LeadSource } from '@/shared/api';
import { Button, Chip, EmptyState, FilmLoader, inputClass } from '@/shared/ui';
import { useAdminLeadsQuery, useExportLeadsMutation } from '../api';

const PAGE_SIZE = 20;

const SOURCE_LABELS: Record<LeadSource, string> = {
  contact: 'Contato',
  newsletter: 'Newsletter',
};

const SOURCE_FILTERS: [string, LeadSource | undefined][] = [
  ['Todos', undefined],
  ['Contato', 'contact'],
  ['Newsletter', 'newsletter'],
];

const COLUMNS = ['Data', 'Nome', 'E-mail', 'Origem', 'Novidades', 'Mensagem'];

const CELL_CLASS = 'p-3.5 border-b border-line align-top whitespace-nowrap';

/** "01/09/2026, 14:30", in the site's reference timezone. */
const dateTime = new Intl.DateTimeFormat('pt-BR', {
  timeZone: 'America/Sao_Paulo',
  dateStyle: 'short',
  timeStyle: 'short',
});

/** Contact messages and newsletter sign-ups received by the API. */
export function LeadsAdminTab() {
  const [source, setSource] = useState<LeadSource | undefined>();
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(1);
  const exportCsv = useExportLeadsMutation();

  const filters = { source, search: search.trim() || undefined };
  const { data, isPending, isError, isPlaceholderData } = useAdminLeadsQuery({
    ...filters,
    page,
    pageSize: PAGE_SIZE,
  });
  const items = data?.items ?? [];
  const total = data?.total ?? 0;
  const lastPage = Math.max(1, Math.ceil(total / PAGE_SIZE));

  return (
    <div>
      <div className="flex justify-between items-end gap-6 mb-4.5">
        <div>
          <h2 className="text-2xl m-0">Leads e formulários</h2>
          <p className="text-muted text-sm mt-1">
            Mensagens de contato e cadastros na newsletter enviados pelo site.
          </p>
        </div>
        <Button
          disabled={exportCsv.isPending || total === 0}
          onClick={() => exportCsv.mutate(filters)}
        >
          {exportCsv.isPending ? 'Exportando…' : 'Exportar CSV'}
        </Button>
      </div>
      <input
        className={inputClass}
        aria-label="Buscar por nome ou e-mail"
        placeholder="Buscar por nome ou e-mail…"
        maxLength={100}
        value={search}
        onChange={(event) => {
          setSearch(event.target.value);
          setPage(1);
        }}
      />
      <div className="flex gap-1.5 flex-wrap my-3">
        {SOURCE_FILTERS.map(([label, value]) => (
          <Chip
            key={label}
            active={source === value}
            onClick={() => {
              setSource(value);
              setPage(1);
            }}
          >
            {label}
          </Chip>
        ))}
      </div>
      {isPending ? (
        <FilmLoader label="Carregando…" />
      ) : isError ? (
        <EmptyState title="Não foi possível carregar os formulários." />
      ) : items.length === 0 ? (
        <EmptyState title="Nenhum formulário recebido." />
      ) : (
        <div className="overflow-auto border border-line rounded-2xl">
          <table className="w-full border-collapse text-[13px] text-left">
            <thead>
              <tr>
                {COLUMNS.map((column) => (
                  <th
                    key={column}
                    className="p-3.5 border-b border-line text-muted font-semibold bg-surface whitespace-nowrap"
                  >
                    {column}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {items.map((lead) => (
                <tr key={lead.id}>
                  <td className={CELL_CLASS}>
                    {dateTime.format(new Date(lead.createdAt))}
                  </td>
                  <td className={CELL_CLASS}>{lead.name}</td>
                  <td className={CELL_CLASS}>{lead.email}</td>
                  <td className={CELL_CLASS}>{SOURCE_LABELS[lead.source]}</td>
                  <td className={CELL_CLASS}>
                    {lead.marketingConsent ? 'Autorizado' : 'Não autorizado'}
                  </td>
                  <td className="p-3.5 border-b border-line align-top min-w-[280px] whitespace-pre-wrap break-words">
                    {lead.message ?? '—'}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
      {lastPage > 1 && (
        <div className="flex items-center justify-between gap-2 mt-3">
          <Button
            small
            disabled={page <= 1 || isPlaceholderData}
            onClick={() => setPage((current) => Math.max(1, current - 1))}
          >
            Anterior
          </Button>
          <span className="text-xs text-muted">
            {page} / {lastPage}
          </span>
          <Button
            small
            disabled={page >= lastPage || isPlaceholderData}
            onClick={() =>
              setPage((current) => Math.min(lastPage, current + 1))
            }
          >
            Próxima
          </Button>
        </div>
      )}
      <p className="text-xs text-faint mt-4">
        Só envie novidades a quem está como “Autorizado”.
      </p>
    </div>
  );
}
