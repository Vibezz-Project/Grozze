'use client';

import { useEffect } from 'react';
import { movie } from '@/entities/movie';
import { track } from '@/shared/lib/analytics';
import { gzTrailerOpen } from '@/shared/lib/gz';
import { videoId } from '@/shared/lib/media';
import { useAppStore } from '@/shared/store';
import { Button } from '@/shared/ui';

export function TrailerDialog({ movieId }: { movieId: string }) {
  const content = useAppStore((s) => s.content);
  const closeDialog = useAppStore((s) => s.closeDialog);
  const film = movie(movieId, content);
  const youtubeId = film ? videoId(film.trailer) : null;
  useEffect(() => {
    if (film && youtubeId) {
      track('trailer_play', {
        movie_id: film.id,
        movie_title: film.t,
        video_id: youtubeId,
      });
      // Studio pages: the embedded player gives no start signal, so this
      // counts an opening, not a play (gz_trailer_start needs the player API)
      gzTrailerOpen(film.id);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [movieId, youtubeId]);
  if (!film) return null;
  if (!youtubeId) {
    return (
      <div>
        <h2 className="text-[28px] m-0 mb-3 pr-10">Trailer</h2>
        <p className="text-sm text-muted mb-5">
          O trailer de {film.t} ainda não está disponível.
        </p>
        <Button onClick={() => closeDialog()}>Voltar ao filme</Button>
      </div>
    );
  }
  return (
    <div>
      <h2 className="text-[23px] m-0 mb-3 pr-10">{film.t}</h2>
      <iframe
        className="w-full aspect-video border-0 rounded-[13px] bg-black"
        src={`https://www.youtube-nocookie.com/embed/${youtubeId}?autoplay=1&rel=0`}
        title={`Trailer de ${film.t}`}
        allow="autoplay; encrypted-media; picture-in-picture"
        allowFullScreen
        referrerPolicy="strict-origin-when-cross-origin"
      />
      <p className="text-xs text-faint mt-2.5">
        Player externo incorporado. A disponibilidade do vídeo depende do
        provedor.
      </p>
    </div>
  );
}
