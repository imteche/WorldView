// GDELT API client — fetches real-time geopolitical events
// API: https://api.gdeltproject.org/api/v2/
// No API key required

import type { GroundEvent } from './mockEvents';

const GDELT_GEO_BASE = 'https://api.gdeltproject.org/api/v2/geo/geo';
const GDELT_DOC_BASE = 'https://api.gdeltproject.org/api/v2/doc/doc';

// CAMEO event codes relevant to military/conflict OSINT
export const CAMEO_FILTERS = {
  MILITARY_ACTION: ['18', '19', '20'],     // 18x=assault, 19x=fight, 20x=mass violence
  COERCE: ['13', '14', '15', '16', '17'],  // 13x-17x = coercion, threats, force
  PROTEST: ['14'],                          // 14x = protest
  AID: ['07', '08'],                        // 07x-08x = aid, cooperation
} as const;

// Fetch events from GDELT GEO API
export async function fetchGdeltEvents(options?: {
  query?: string;
  timespan?: string;       // e.g. '24h', '7d'
  maxRecords?: number;
}): Promise<GroundEvent[]> {
  const params = new URLSearchParams({
    query: options?.query ?? 'conflict OR military OR missile OR strike',
    mode: 'PointData',
    format: 'GeoJSON',
    timespan: options?.timespan ?? '24h',
    maxrecords: String(options?.maxRecords ?? 50),
  });

  const url = `${GDELT_GEO_BASE}?${params}`;

  try {
    const response = await fetch(url);
    if (!response.ok) throw new Error(`GDELT API: ${response.status}`);

    const geojson = await response.json();
    if (!geojson.features) return [];

    const events: GroundEvent[] = geojson.features.map((f: any, i: number) => {
      const [lon, lat] = f.geometry.coordinates;
      const props = f.properties || {};

      return {
        id: `gdelt-${Date.now()}-${i}`,
        type: 'clash' as GroundEvent['type'],
        latitude: lat,
        longitude: lon,
        timestamp: props.urlpubtimedate
          ? new Date(props.urlpubtimedate).getTime()
          : Date.now(),
        headline: props.name || props.html || 'GDELT event',
        source: `GDELT / ${props.domain || 'unknown'}`,
        severity: 3 as const,
        country: props.country || 'Unknown',
      };
    });

    return events;
  } catch (err) {
    console.warn('GDELT fetch failed:', err);
    return [];
  }
}

// Fetch article-level events with CAMEO filtering
export async function fetchGdeltArticles(options?: {
  query?: string;
  timespan?: string;
  maxRecords?: number;
}): Promise<GroundEvent[]> {
  const params = new URLSearchParams({
    query: options?.query ?? '(military OR strike OR missile) sourcelang:eng',
    mode: 'ArtList',
    format: 'json',
    timespan: options?.timespan ?? '24h',
    maxrecords: String(options?.maxRecords ?? 30),
    sort: 'DateDesc',
  });

  const url = `${GDELT_DOC_BASE}?${params}`;

  try {
    const response = await fetch(url);
    if (!response.ok) throw new Error(`GDELT Doc API: ${response.status}`);
    const data = await response.json();
    if (!data.articles) return [];

    // Articles don't always have coords — filter those that do
    return data.articles
      .filter((a: any) => a.seendate && a.title)
      .slice(0, 20)
      .map((a: any, i: number) => ({
        id: `gdelt-art-${Date.now()}-${i}`,
        type: 'clash' as GroundEvent['type'],
        latitude: 0,  // Would need geocoding
        longitude: 0,
        timestamp: new Date(a.seendate).getTime(),
        headline: a.title,
        source: `GDELT / ${a.domain || 'article'}`,
        severity: 3 as const,
        country: a.sourcecountry || 'Unknown',
      }));
  } catch (err) {
    console.warn('GDELT articles fetch failed:', err);
    return [];
  }
}

export async function tryFetchGdeltEvents(): Promise<GroundEvent[] | null> {
  try {
    const events = await fetchGdeltEvents({ timespan: '24h', maxRecords: 40 });
    return events.length > 0 ? events : null;
  } catch {
    return null;
  }
}
