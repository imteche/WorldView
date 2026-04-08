// NOTAM Parser — parses FAA/ICAO NOTAM text into AirspaceZone objects
// Supports circular zones (center + radius) and polygon zones (coordinate list)
// Reference: ICAO Annex 15 NOTAM format

import type { AirspaceZone } from './mockAirspace';

export interface NotamPolygonZone extends AirspaceZone {
  polygon?: [number, number][];  // Array of [lat, lon] for polygon boundaries
}

// Parse DMS coordinates like "4900N03200E" or "49°00'N 032°00'E"
export function parseDMSCoord(raw: string): [number, number] | null {
  // Format: DDMMN/DDDMME (compact NOTAM style)
  const compact = raw.match(/(\d{2})(\d{2})([NS])\s*(\d{3})(\d{2})([EW])/);
  if (compact) {
    let lat = parseInt(compact[1]) + parseInt(compact[2]) / 60;
    let lon = parseInt(compact[4]) + parseInt(compact[5]) / 60;
    if (compact[3] === 'S') lat = -lat;
    if (compact[6] === 'W') lon = -lon;
    return [lat, lon];
  }

  // Format with degrees/minutes/seconds
  const full = raw.match(/(\d{1,3})[°]?\s*(\d{1,2})[']?\s*(\d{0,2})["]?\s*([NS])\s*(\d{1,3})[°]?\s*(\d{1,2})[']?\s*(\d{0,2})["]?\s*([EW])/);
  if (full) {
    let lat = parseInt(full[1]) + parseInt(full[2]) / 60 + (parseInt(full[3] || '0') || 0) / 3600;
    let lon = parseInt(full[5]) + parseInt(full[6]) / 60 + (parseInt(full[7] || '0') || 0) / 3600;
    if (full[4] === 'S') lat = -lat;
    if (full[8] === 'W') lon = -lon;
    return [lat, lon];
  }

  return null;
}

// Parse altitude strings like "FL350", "SFC", "GND", "10000FT", "UNL"
export function parseAltitude(alt: string): number {
  const trimmed = alt.trim().toUpperCase();
  if (trimmed === 'UNL' || trimmed === 'UNLIM' || trimmed === 'UNLIMITED') return 99999;
  if (trimmed === 'SFC' || trimmed === 'GND' || trimmed === 'SURFACE') return 0;

  const fl = trimmed.match(/FL\s*(\d+)/);
  if (fl) return parseInt(fl[1]) * 100;

  const ft = trimmed.match(/(\d+)\s*(?:FT|FEET)/);
  if (ft) return parseInt(ft[1]);

  const num = parseInt(trimmed);
  return isNaN(num) ? 0 : num;
}

// Parse radius like "10NM", "50KM", "25MI"
export function parseRadius(raw: string): number {
  const trimmed = raw.trim().toUpperCase();
  const nmMatch = trimmed.match(/([\d.]+)\s*(?:NM|NAUTICAL)/);
  if (nmMatch) return parseFloat(nmMatch[1]) * 1.852;

  const kmMatch = trimmed.match(/([\d.]+)\s*KM/);
  if (kmMatch) return parseFloat(kmMatch[1]);

  const miMatch = trimmed.match(/([\d.]+)\s*(?:MI|SM|STATUTE)/);
  if (miMatch) return parseFloat(miMatch[1]) * 1.609;

  return parseFloat(trimmed) || 50;
}

// Classify NOTAM type from keywords in the text
export function classifyNotam(text: string): AirspaceZone['type'] {
  const upper = text.toUpperCase();
  if (upper.includes('PROHIBITED') || upper.includes('P AREA')) return 'prohibited';
  if (upper.includes('DANGER') || upper.includes('D AREA') || upper.includes('HAZARDOUS')) return 'danger';
  if (upper.includes('RESTRICTED') || upper.includes('R AREA')) return 'restricted';
  if (upper.includes('TEMPORARY') || upper.includes('TFR') || upper.includes('TEMPO')) return 'temporary';
  if (upper.includes('ACTIVE COMBAT') || upper.includes('WAR ZONE') || upper.includes('CONFLICT')) return 'prohibited';
  if (upper.includes('MISSILE') || upper.includes('LAUNCH') || upper.includes('ROCKET')) return 'danger';
  if (upper.includes('MILITARY EXERCISE') || upper.includes('MIL EX') || upper.includes('LIVE FIRE')) return 'restricted';
  return 'temporary';
}

// Parse NOTAM validity period
export function parseNotamTime(raw: string): { start: number; end: number } {
  // Format: YYMMDDHHMI/YYMMDDHHMI or "PERM"
  const parts = raw.split('/');
  const now = Date.now();

  function parseNotamDate(d: string): number {
    if (d.trim().toUpperCase() === 'PERM') return 0;
    // YYMMDDHHMM format
    const match = d.match(/(\d{2})(\d{2})(\d{2})(\d{2})(\d{2})/);
    if (match) {
      const year = 2000 + parseInt(match[1]);
      const month = parseInt(match[2]) - 1;
      const day = parseInt(match[3]);
      const hour = parseInt(match[4]);
      const min = parseInt(match[5]);
      return new Date(Date.UTC(year, month, day, hour, min)).getTime();
    }
    return now;
  }

  return {
    start: parts[0] ? parseNotamDate(parts[0]) : now,
    end: parts[1] ? parseNotamDate(parts[1]) : 0,
  };
}

// Parse polygon boundary from NOTAM text
// Looks for patterns like "BOUNDED BY 4900N03200E - 4830N03500E - ..."
export function parsePolygonBoundary(text: string): [number, number][] | null {
  const coordPattern = /(\d{2}\d{2}[NS]\s*\d{3}\d{2}[EW])/g;
  const matches = text.match(coordPattern);

  if (!matches || matches.length < 3) return null;

  const points: [number, number][] = [];
  for (const m of matches) {
    const coord = parseDMSCoord(m);
    if (coord) points.push(coord);
  }

  return points.length >= 3 ? points : null;
}

// Full NOTAM text parser → NotamPolygonZone
export function parseNotamText(
  id: string,
  text: string,
  country: string = 'Unknown'
): NotamPolygonZone | null {
  const upper = text.toUpperCase();

  // Try to extract center + radius (circular NOTAM)
  const circleMatch = upper.match(
    /(\d{2}\d{2}[NS]\s*\d{3}\d{2}[EW])\s*(?:RADIUS|RAD|WI)\s*([\d.]+\s*(?:NM|KM|MI))/
  );

  // Try polygon boundary
  const polygon = parsePolygonBoundary(text);

  // Extract altitude limits
  const altMatch = upper.match(/(?:FL|SFC|GND|SURFACE|\d+\s*FT).*?(?:TO|[-–])\s*(FL\s*\d+|UNL|\d+\s*FT)/);
  const floorFt = 0;
  let ceilingFt = 99999;
  if (altMatch) {
    ceilingFt = parseAltitude(altMatch[1]);
  }

  // Time validity
  const timeMatch = upper.match(/(\d{10})\/(\d{10}|PERM)/);
  let startTime = Date.now();
  let endTime = 0;
  if (timeMatch) {
    const parsed = parseNotamTime(`${timeMatch[1]}/${timeMatch[2]}`);
    startTime = parsed.start;
    endTime = parsed.end;
  }

  const type = classifyNotam(text);

  if (circleMatch) {
    const center = parseDMSCoord(circleMatch[1]);
    const radiusKm = parseRadius(circleMatch[2]);
    if (!center) return null;

    return {
      id,
      type,
      name: extractNotamName(text) || `NOTAM ${id}`,
      center,
      radiusKm,
      floorFt,
      ceilingFt,
      startTime,
      endTime,
      notamId: id,
      description: text.slice(0, 200),
      country,
      polygon: undefined,
    };
  }

  if (polygon) {
    // Compute centroid for label placement
    const center = computeCentroid(polygon);
    // Approximate radius from polygon extent
    const radiusKm = computePolygonRadius(polygon, center);

    return {
      id,
      type,
      name: extractNotamName(text) || `NOTAM ${id}`,
      center,
      radiusKm,
      floorFt,
      ceilingFt,
      startTime,
      endTime,
      notamId: id,
      description: text.slice(0, 200),
      country,
      polygon,
    };
  }

  return null;
}

function extractNotamName(text: string): string | null {
  // Try to find a name pattern like "AREA: xxx" or heading
  const nameMatch = text.match(/(?:AREA|ZONE|TFR|NOTAM)[:\s]+([A-Z][A-Za-z\s/]+?)(?:\.|,|\n|$)/);
  return nameMatch ? nameMatch[1].trim() : null;
}

function computeCentroid(points: [number, number][]): [number, number] {
  let latSum = 0, lonSum = 0;
  for (const [lat, lon] of points) {
    latSum += lat;
    lonSum += lon;
  }
  return [latSum / points.length, lonSum / points.length];
}

function computePolygonRadius(points: [number, number][], center: [number, number]): number {
  let maxDist = 0;
  for (const [lat, lon] of points) {
    const dlat = (lat - center[0]) * 111.32;
    const dlon = (lon - center[1]) * 111.32 * Math.cos(center[0] * Math.PI / 180);
    const dist = Math.sqrt(dlat * dlat + dlon * dlon);
    if (dist > maxDist) maxDist = dist;
  }
  return maxDist || 50;
}

// ─── Enhanced mock NOTAM zones with polygon support ───

const now = Date.now();
const HOUR = 3600000;
const DAY = 86400000;

export const enhancedAirspaceZones: NotamPolygonZone[] = [
  // Ukraine — polygon boundary (simplified)
  {
    id: 'az-001', type: 'prohibited', name: 'Ukraine Full Airspace (UKFV)',
    center: [49.0, 32.0], radiusKm: 600,
    floorFt: 0, ceilingFt: 99999,
    startTime: now - 365 * DAY, endTime: 0,
    notamId: 'A0001/24 UKFV', description: 'Ukrainian airspace closed to civil aviation — active conflict zone',
    country: 'Ukraine',
    polygon: [
      [52.38, 22.15], [52.38, 40.22], [51.50, 40.22],
      [49.00, 40.22], [46.00, 38.00], [44.38, 33.50],
      [45.20, 29.50], [46.00, 22.15], [48.50, 22.15],
    ],
  },
  // Gaza — polygon
  {
    id: 'az-002', type: 'prohibited', name: 'Gaza/Southern Israel TFR',
    center: [31.3, 34.4], radiusKm: 80,
    floorFt: 0, ceilingFt: 99999,
    startTime: now - 180 * DAY, endTime: 0,
    notamId: 'A0234/24 LLLL', description: 'Active conflict zone — all aviation operations prohibited',
    country: 'Israel',
    polygon: [
      [31.80, 33.90], [31.80, 34.90], [31.00, 34.90],
      [31.00, 34.50], [30.80, 34.20], [31.00, 33.90],
    ],
  },
  // Red Sea / Yemen — large danger zone
  {
    id: 'az-003', type: 'danger', name: 'Yemen/Red Sea Danger Zone',
    center: [14.5, 43.0], radiusKm: 200,
    floorFt: 0, ceilingFt: 50000,
    startTime: now - 90 * DAY, endTime: 0,
    notamId: 'A0567/24 OYSC', description: 'Threat of anti-aircraft / anti-ship missile engagement',
    country: 'Yemen',
  },
  // DPRK launch zone — time-limited
  {
    id: 'az-004', type: 'danger', name: 'DPRK Eastern Sea Launch Zone',
    center: [39.5, 128.0], radiusKm: 150,
    floorFt: 0, ceilingFt: 99999,
    startTime: now - 2 * HOUR, endTime: now + 6 * HOUR,
    notamId: 'A9001/24 ZKKP', description: 'Ballistic missile launch window — NOTAM issued',
    country: 'North Korea',
  },
  // Taiwan Strait exercises — polygon
  {
    id: 'az-005', type: 'restricted', name: 'Taiwan Strait Exercise Zone',
    center: [24.5, 118.5], radiusKm: 100,
    floorFt: 0, ceilingFt: 60000,
    startTime: now - 12 * HOUR, endTime: now + 36 * HOUR,
    notamId: 'A0789/24 ZSJN', description: 'PLA military exercise — civil aircraft rerouted',
    country: 'China',
    polygon: [
      [25.50, 117.50], [25.50, 119.50], [23.50, 119.50],
      [23.50, 117.50],
    ],
  },
  // Kaliningrad
  {
    id: 'az-006', type: 'restricted', name: 'Kaliningrad Military Zone',
    center: [54.7, 20.5], radiusKm: 60,
    floorFt: 0, ceilingFt: 40000,
    startTime: now - 30 * DAY, endTime: 0,
    notamId: 'A0123/24 UMKK', description: 'Permanent military restriction zone',
    country: 'Russia',
  },
  // Syria — Khmeimim
  {
    id: 'az-007', type: 'restricted', name: 'Khmeimim AB Restriction',
    center: [35.4, 35.95], radiusKm: 50,
    floorFt: 0, ceilingFt: 30000,
    startTime: now - 365 * DAY, endTime: 0,
    notamId: 'A0456/24 OSAP', description: 'Russian military operations — civil aviation restricted',
    country: 'Syria',
  },
  // London VIP TFR
  {
    id: 'az-008', type: 'temporary', name: 'London VIP TFR',
    center: [51.5, -0.12], radiusKm: 5,
    floorFt: 0, ceilingFt: 2500,
    startTime: now - 1 * HOUR, endTime: now + 3 * HOUR,
    notamId: 'A1234/24 EGTT', description: 'VIP movement — temporary flight restriction',
    country: 'United Kingdom',
  },
  // ─── NEW Phase 3 zones ───
  // Eastern Mediterranean — Israeli military operations
  {
    id: 'az-009', type: 'restricted', name: 'Eastern Med Naval Exercise',
    center: [34.0, 33.5], radiusKm: 80,
    floorFt: 0, ceilingFt: 50000,
    startTime: now - 48 * HOUR, endTime: now + 24 * HOUR,
    notamId: 'A2001/24 LCCC', description: 'Naval exercise — temporary airspace restriction',
    country: 'Cyprus',
  },
  // Iran — Isfahan area military zone
  {
    id: 'az-010', type: 'restricted', name: 'Isfahan Military Exercise Zone',
    center: [32.65, 51.68], radiusKm: 70,
    floorFt: 0, ceilingFt: 45000,
    startTime: now - 6 * HOUR, endTime: now + 18 * HOUR,
    notamId: 'A3001/24 OIIX', description: 'IRGC air defense exercise — restricted',
    country: 'Iran',
  },
  // Black Sea — danger zone (Russian naval exercises)
  {
    id: 'az-011', type: 'danger', name: 'Black Sea Danger Zone',
    center: [43.5, 34.0], radiusKm: 120,
    floorFt: 0, ceilingFt: 60000,
    startTime: now - 7 * DAY, endTime: 0,
    notamId: 'A4001/24 URRR', description: 'Russian naval missile exercise zone — extremely dangerous',
    country: 'International Waters',
    polygon: [
      [44.50, 31.00], [44.50, 37.00], [42.50, 37.00],
      [42.50, 31.00],
    ],
  },
  // South China Sea — Spratly Islands
  {
    id: 'az-012', type: 'danger', name: 'Spratly Islands Danger Area',
    center: [10.0, 114.5], radiusKm: 90,
    floorFt: 0, ceilingFt: 50000,
    startTime: now - 14 * DAY, endTime: 0,
    notamId: 'A5001/24 ZGGG', description: 'Military patrol zone — high risk of interception',
    country: 'Disputed',
  },
];
