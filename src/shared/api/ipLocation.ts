/** Free IP geolocation service: no key, CORS enabled. */
const IP_LOCATION_URL = 'https://get.geojs.io/v1/ip/geo.json';

/**
 * Approximate position of the visitor from their IP address (city-level at
 * best; mobile carriers often resolve to another city). Null outside Brazil
 * or when the service fails, so callers just skip the suggestion.
 */
export async function ipLocation(): Promise<{
  lat: number;
  lng: number;
  /** Municipality name, when the service knows it ("Campinas"). */
  city?: string;
  /** Full state name ("São Paulo"), not the abbreviation. */
  region?: string;
} | null> {
  try {
    const res = await fetch(IP_LOCATION_URL);
    if (!res.ok) return null;
    const data = (await res.json()) as {
      country_code?: string;
      latitude?: string;
      longitude?: string;
      city?: string;
      region?: string;
    };
    if (data.country_code !== 'BR') return null;
    const lat = Number(data.latitude);
    const lng = Number(data.longitude);
    if (!Number.isFinite(lat) || !Number.isFinite(lng)) return null;
    return { lat, lng, city: data.city, region: data.region };
  } catch {
    return null;
  }
}
