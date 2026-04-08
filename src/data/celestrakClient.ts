// CelesTrak TLE Fetcher — pulls real satellite TLE data for SGP4 propagation
// Uses Vite dev proxy to CelesTrak for CORS

import * as satellite from 'satellite.js';
import type { SatelliteState } from './mockSatellites';

const CELESTRAK_BASE = '/api/celestrak';

// Satellite groups we care about for OSINT
export const TLE_GROUPS = [
  { group: 'visual', label: 'Bright/Visible' },
  { group: 'active', label: 'Active Satellites' },
  { group: 'stations', label: 'Space Stations' },
  { group: 'military', label: 'Military' },
  { group: 'radar', label: 'Radar Calibration' },
  { group: 'resource', label: 'Earth Resources' },
  { group: 'weather', label: 'Weather' },
  { group: 'gps-ops', label: 'GPS Operational' },
  { group: 'galileo', label: 'Galileo' },
  { group: 'beidou', label: 'BeiDou' },
  { group: 'geo', label: 'Geostationary' },
];

interface TLEEntry {
  name: string;
  tle1: string;
  tle2: string;
  operator: string;
  country: string;
  purpose: string;
}

// Parse 3-line TLE format (name, tle1, tle2)
function parseTLEText(text: string): TLEEntry[] {
  const lines = text.trim().split('\n').map(l => l.trim()).filter(l => l.length > 0);
  const entries: TLEEntry[] = [];

  for (let i = 0; i < lines.length - 2; i += 3) {
    const name = lines[i];
    const tle1 = lines[i + 1];
    const tle2 = lines[i + 2];

    if (!tle1.startsWith('1 ') || !tle2.startsWith('2 ')) continue;

    // Classify by name
    const upper = name.toUpperCase();
    let purpose = 'unknown';
    let operator = 'Unknown';
    let country = 'XX';

    // Detect purpose from name
    if (/WORLDVIEW|PLEIADES|SPOT|KOMPSAT|GAOFEN|JILIN|SUPERVIEW|KANOPUS|RESOURCE|LANDSAT|SENTINEL/.test(upper)) {
      purpose = 'imagery';
    } else if (/GPS|NAVSTAR|GLONASS|BEIDOU|GALILEO|IRNSS/.test(upper)) {
      purpose = 'navigation';
    } else if (/NOAA|GOES|METEOSAT|METEOR|FENGYUN|HIMAWARI|INSAT/.test(upper)) {
      purpose = 'weather';
    } else if (/STARLINK|IRIDIUM|INTELSAT|SES|TELESAT|VIASAT|ONEWEB|ORBCOMM/.test(upper)) {
      purpose = 'comms';
    } else if (/LACROSSE|YAOGAN|PERSONA|USA-|NROL|COSMOS|MUOS|SBIRS|DSP|WGS|AEHF/.test(upper)) {
      purpose = 'sigint';
    } else if (/ISS|ZARYA|TIANGONG|CSS/.test(upper)) {
      purpose = 'comms';
    }

    // Detect country from name patterns
    if (/GAOFEN|YAOGAN|BEIDOU|FENGYUN|JILIN|TIANGONG|CSS|CZ-/.test(upper)) {
      country = 'CN'; operator = 'CNSA/PLA';
    } else if (/COSMOS|METEOR|GLONASS|PERSONA|BARS/.test(upper)) {
      country = 'RU'; operator = 'Roscosmos';
    } else if (/USA-|NROL|GPS|NAVSTAR|GOES|NOAA|LANDSAT|WORLDVIEW|LACROSSE|ISS/.test(upper)) {
      country = 'US'; operator = 'US Gov';
    } else if (/GALILEO|SENTINEL|METEOSAT|PLEIADES|SPOT/.test(upper)) {
      country = 'EU'; operator = 'ESA';
    } else if (/STARLINK/.test(upper)) {
      country = 'US'; operator = 'SpaceX';
    } else if (/IRIDIUM/.test(upper)) {
      country = 'US'; operator = 'Iridium';
    }

    entries.push({ name: name.trim(), tle1, tle2, operator, country, purpose });
  }

  return entries;
}

// Fetch TLEs from CelesTrak
export async function fetchTLEs(maxSatellites = 200): Promise<TLEEntry[]> {
  const allEntries: TLEEntry[] = [];
  const seen = new Set<string>();

  // Fetch interesting groups in parallel
  const groups = ['stations', 'military', 'resource', 'weather', 'gps-ops', 'geo'];
  const fetches = groups.map(async (group) => {
    try {
      const res = await fetch(`${CELESTRAK_BASE}/NORAD/elements/gp.php?GROUP=${group}&FORMAT=tle`, {
        signal: AbortSignal.timeout(10000),
      });
      if (!res.ok) return [];
      const text = await res.text();
      return parseTLEText(text);
    } catch {
      return [];
    }
  });

  const results = await Promise.all(fetches);
  for (const entries of results) {
    for (const entry of entries) {
      const noradId = entry.tle1.substring(2, 7).trim();
      if (!seen.has(noradId)) {
        seen.add(noradId);
        allEntries.push(entry);
      }
    }
  }

  // Limit total count
  if (allEntries.length > maxSatellites) {
    // Prioritize: military + imagery + stations first, then sample the rest
    const priority = allEntries.filter(e => ['sigint', 'imagery'].includes(e.purpose) || e.name.includes('ISS'));
    const rest = allEntries.filter(e => !priority.includes(e));
    const remaining = maxSatellites - priority.length;
    const step = Math.max(1, Math.floor(rest.length / remaining));
    const sampled = rest.filter((_, i) => i % step === 0).slice(0, remaining);
    return [...priority, ...sampled].slice(0, maxSatellites);
  }

  return allEntries;
}

// Propagate fetched TLEs to current positions
export function propagateTLEs(tles: TLEEntry[], date?: Date): SatelliteState[] {
  const now = date ?? new Date();
  const results: SatelliteState[] = [];

  for (const tle of tles) {
    try {
      const satrec = satellite.twoline2satrec(tle.tle1, tle.tle2);
      const posVel = satellite.propagate(satrec, now);

      if (typeof posVel.position === 'boolean' || !posVel.position) continue;

      const gmst = satellite.gstime(now);
      const geo = satellite.eciToGeodetic(posVel.position as satellite.EciVec3<number>, gmst);

      const lat = satellite.degreesLat(geo.latitude);
      const lon = satellite.degreesLong(geo.longitude);
      const alt = geo.height;

      let velocity = 0;
      if (posVel.velocity && typeof posVel.velocity !== 'boolean') {
        const v = posVel.velocity as satellite.EciVec3<number>;
        velocity = Math.sqrt(v.x * v.x + v.y * v.y + v.z * v.z);
      }

      const inclination = satrec.inclo * (180 / Math.PI);
      const meanMotion = satrec.no * (1440 / (2 * Math.PI));
      const period = meanMotion > 0 ? 1440 / meanMotion : 0;

      let orbitType: SatelliteState['orbitType'] = 'LEO';
      if (alt > 35000) orbitType = 'GEO';
      else if (alt > 2000) orbitType = 'MEO';
      else if (inclination > 90 && alt < 2000) orbitType = 'SSO';

      results.push({
        noradId: tle.tle1.substring(2, 7).trim(),
        name: tle.name,
        operator: tle.operator,
        country: tle.country,
        purpose: tle.purpose,
        latitude: lat,
        longitude: lon,
        altitude: alt,
        velocity,
        inclination,
        period,
        orbitType,
        satrec,
      });
    } catch {
      // Skip failed propagations
    }
  }

  return results;
}
