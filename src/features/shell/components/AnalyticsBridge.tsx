'use client';

import { useEffect } from 'react';
import { cinema } from '@/entities/cinema';
import { movie } from '@/entities/movie';
import { pageType, setAnalyticsSources } from '@/shared/lib/analytics';
import { useAppStore } from '@/shared/store';

const list = (values: string[] | undefined) =>
  values?.length ? values.join(',') : undefined;

/** "Todos" means no preference. */
const preference = (value: string | undefined) =>
  value && value !== 'Todos' ? value : undefined;

/**
 * Gives the dataLayer (`track`) the visitor's context, sent with every
 * event, and the details of movies and cinemas by id. Only the internal
 * user id goes out: never the name or e-mail. Renders nothing.
 */
export function AnalyticsBridge() {
  useEffect(
    () =>
      setAnalyticsSources({
        context: () => {
          const { account, authStatus, location } = useAppStore.getState();
          const logged = authStatus === 'authenticated' && !!account;
          const user = logged ? account : null;
          return {
            page_type: pageType(window.location.pathname),
            user_id: user?.id,
            user_logged_in: logged,
            user_role: user?.role,
            user_city: location.city,
            user_uf: location.uf,
            user_location_method: location.city
              ? location.mode
              : location.coords
                ? 'geolocation'
                : undefined,
            user_favorite_genres: list(user?.preferences.genres),
            user_language_preference: preference(user?.preferences.language),
            user_format_preference: preference(user?.preferences.format),
            user_favorite_movies: list(user?.savedMovies),
            user_favorite_movies_count: user
              ? user.savedMovies.length
              : undefined,
            user_favorite_cinemas: list(user?.savedCinemas),
            user_favorite_cinemas_count: user
              ? user.savedCinemas.length
              : undefined,
          };
        },
        details: (kind, id) => {
          if (kind === 'movie') {
            const m = movie(id, useAppStore.getState().content);
            return m
              ? {
                  movie_id: m.id,
                  movie_title: m.t,
                  movie_genre: m.genre,
                  movie_distributor: m.distLabel,
                }
              : { movie_id: id };
          }
          const c = cinema(id);
          return c
            ? {
                cinema_id: c.id,
                cinema_name: c.name,
                cinema_network: c.network,
                city: c.city,
                uf: c.uf,
              }
            : { cinema_id: id };
        },
      }),
    []
  );
  return null;
}
