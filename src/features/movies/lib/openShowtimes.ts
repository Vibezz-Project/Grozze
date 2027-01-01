import type { Showtime } from '@/entities/movie';
import { nowInSaoPaulo } from '@/shared/lib/date';

/** Sessions that haven't started yet (São Paulo time). */
export function openShowtimes(showtimes: Showtime[] | undefined): Showtime[] {
  const now = nowInSaoPaulo();
  const nowTime = `${now.hour}:${now.minute}`;
  return (showtimes || []).filter(
    (showtime) =>
      showtime.date > now.date ||
      (showtime.date === now.date && showtime.time >= nowTime)
  );
}
