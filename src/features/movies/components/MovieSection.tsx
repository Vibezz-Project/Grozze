'use client';

import Link from 'next/link';
import type { ReactNode } from 'react';
import type { Movie } from '@/entities/movie';
import { MovieCard } from './MovieCard';
import { MovieCardSkeleton } from './MovieCardSkeleton';
import { Rail } from './Rail';
import { Icon } from '@/shared/ui';

export function MovieSection({
  title,
  eyebrow,
  list,
  morePath,
  rank = false,
  id,
  scope,
  loading = false,
  note,
}: {
  title: string;
  eyebrow?: string;
  list: Movie[];
  morePath?: string;
  rank?: boolean;
  id?: string;
  scope?: string | null;
  /** Placeholder cards while the user's city program loads. */
  loading?: boolean;
  /** Line under the title (e.g. a prompt to pick a city). */
  note?: ReactNode;
}) {
  if (!list.length && !loading) return null;
  const listId = id || slug(title);

  return (
    // Measured as a list (`view_item_list` / `select_item`, see InteractionTracker)
    <section
      className="py-8 max-sm:py-6"
      id={id}
      data-list-id={listId}
      data-list-name={title}
    >
      <div className="w-[min(1220px,calc(100%-56px))] max-sm:w-[calc(100%-32px)] mx-auto">
        <div className="flex items-end justify-between gap-6 max-sm:gap-3 mb-4.5 max-sm:mb-3.5 min-w-0">
          <div>
            {eyebrow && (
              <p className="text-[11px] tracking-[0.17em] uppercase font-extrabold text-lime mb-2 max-sm:text-[10px] max-sm:mb-1.5">
                {eyebrow}
              </p>
            )}
            <h2 className="text-[32px] max-sm:text-[26px] tracking-tight leading-[1.15] m-0">
              {title}
            </h2>
            {note && (
              <div className="text-[13px] font-medium text-muted mt-1.5">
                {note}
              </div>
            )}
          </div>
          {morePath && !loading && list.length > 7 && (
            <Link
              className="min-h-11 text-[13px] max-sm:text-xs shrink-0 whitespace-nowrap inline-flex items-center gap-1.5 text-[#dce3dc] hover:text-lime transition-colors"
              href={morePath}
            >
              Ver todos <Icon name="arrow" className="w-4 h-4" />
            </Link>
          )}
        </div>
        <Rail>
          {loading &&
            Array.from({ length: 7 }, (_, index) => (
              <MovieCardSkeleton
                key={index}
                className="shrink-0 w-[178px] max-sm:w-[148px]"
              />
            ))}
          {!loading &&
            list.map((film, index) => (
              <div
                key={film.id}
                className="shrink-0 w-[178px] max-sm:w-[148px]"
              >
                <MovieCard
                  m={film}
                  rank={rank ? index + 1 : null}
                  scope={scope}
                />
              </div>
            ))}
        </Rail>
      </div>
    </section>
  );
}

/** "Top 10 da semana" → "top-10-da-semana" (list id when none is given). */
const slug = (text: string) =>
  text
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '');
