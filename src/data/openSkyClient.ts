import type { AircraftState, OpenSkyResponse } from '../types';

// Use Vite dev proxy to avoid CORS
const OPENSKY_BASE = '/api/opensky';

function classifyAircraft(icao24: string, callsign: string): AircraftState['subtype'] {
  const cs = callsign.trim().toUpperCase();

  // Known military callsign prefixes
  const milPrefixes = [
    'FORTE', 'HOMER', 'GORDO', 'JAKE', 'LAGR', 'DUKE', 'NCHO',
    'RRR', 'CNV', 'TOPCAT', 'VIPER', 'EVAC', 'SAM', 'EXEC',
    'REACH', 'RCH', 'CASA', 'NATO', 'SPAR', 'ISTRY', 'MMF',
    'IAM', 'TUAF', 'PAT', 'ASCOT', 'RAFR', 'BOXER', 'TARTN',
  ];
  if (milPrefixes.some((p) => cs.startsWith(p))) return 'military';

  // Military ICAO24 ranges (US military AE/AF prefix)
  if (icao24.startsWith('ae') || icao24.startsWith('af') || icao24.startsWith('43c')) return 'military';

  // Government aviation
  const govPrefixes = ['SAM', 'EXEC', 'GOVT'];
  if (govPrefixes.some((p) => cs.startsWith(p))) return 'government';

  // Cargo airlines
  const cargoPrefixes = ['FDX', 'UPS', 'GTI', 'CLX', 'ABW', 'GEC', 'MPH', 'CKS', 'BOX', 'QY', 'ATN'];
  if (cargoPrefixes.some((p) => cs.startsWith(p))) return 'cargo';

  return 'commercial';
}

export async function fetchLiveAircraft(
  bounds?: { lamin: number; lamax: number; lomin: number; lomax: number }
): Promise<AircraftState[]> {
  const params = new URLSearchParams();
  if (bounds) {
    params.set('lamin', bounds.lamin.toString());
    params.set('lamax', bounds.lamax.toString());
    params.set('lomin', bounds.lomin.toString());
    params.set('lomax', bounds.lomax.toString());
  }

  const url = `${OPENSKY_BASE}/states/all${bounds ? '?' + params.toString() : ''}`;

  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 15000);

  try {
    const response = await fetch(url, { signal: controller.signal });
    clearTimeout(timeout);

    if (!response.ok) {
      throw new Error(`OpenSky API error: ${response.status} ${response.statusText}`);
    }

    const data: OpenSkyResponse = await response.json();
    if (!data.states) return [];

    return data.states
      .filter((s) => s[5] !== null && s[6] !== null) // Must have position
      .map((s) => ({
        icao24: s[0],
        callsign: (s[1] ?? '').trim(),
        origin_country: s[2],
        longitude: s[5]!,
        latitude: s[6]!,
        baro_altitude: s[7],
        velocity: s[9],
        heading: s[10],
        vertical_rate: s[11],
        on_ground: s[8],
        subtype: classifyAircraft(s[0], s[1] ?? ''),
        last_contact: s[4],
      }));
  } catch (err) {
    clearTimeout(timeout);
    throw err;
  }
}

export async function tryFetchLive(): Promise<AircraftState[] | null> {
  try {
    const aircraft = await fetchLiveAircraft();
    if (aircraft.length > 0) {
      console.log(`[OpenSky] Fetched ${aircraft.length} live aircraft`);
      return aircraft;
    }
    return null;
  } catch (err) {
    console.warn('[OpenSky] API unavailable, falling back to mock data:', err);
    return null;
  }
}

// Fetch aircraft for a specific region (reduces data volume)
export async function fetchRegionAircraft(
  region: 'europe' | 'mideast' | 'asia' | 'americas' | 'global'
): Promise<AircraftState[] | null> {
  const bounds: Record<string, { lamin: number; lamax: number; lomin: number; lomax: number }> = {
    europe: { lamin: 35, lamax: 72, lomin: -12, lomax: 45 },
    mideast: { lamin: 12, lamax: 42, lomin: 25, lomax: 65 },
    asia: { lamin: -10, lamax: 55, lomin: 60, lomax: 150 },
    americas: { lamin: -55, lamax: 72, lomin: -170, lomax: -30 },
  };

  try {
    if (region === 'global') return await fetchLiveAircraft();
    return await fetchLiveAircraft(bounds[region]);
  } catch {
    return null;
  }
}
