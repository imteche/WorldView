// Internet Blackout Overlay — data from IODA (Internet Outage Detection & Analysis)
// and Cloudflare Radar patterns. Shows country/region-level connectivity disruptions.

export interface InternetBlackout {
  id: string;
  country: string;
  countryCode: string;
  region?: string;
  severity: 'partial' | 'significant' | 'total';
  percentDown: number;          // 0-100 — percentage of connectivity lost
  startTime: number;
  endTime: number | null;       // null = ongoing
  source: string;
  description: string;
  // Country polygon centroid for visualization
  latitude: number;
  longitude: number;
  // Simplified country boundary for overlay
  boundary?: [number, number][];
}

const now = Date.now();
const HOUR = 3600000;
const DAY = 86400000;

// Mock blackout data reflecting real-world OSINT patterns
export const mockBlackouts: InternetBlackout[] = [
  {
    id: 'ib-001',
    country: 'Myanmar', countryCode: 'MM',
    region: 'Rakhine State',
    severity: 'total',
    percentDown: 95,
    startTime: now - 30 * DAY,
    endTime: null,
    source: 'IODA / NetBlocks',
    description: 'Military junta imposed total internet shutdown in conflict zones',
    latitude: 20.15, longitude: 92.87,
    boundary: [
      [21.50, 92.00], [21.50, 93.50], [19.50, 93.50],
      [19.50, 94.00], [18.00, 94.50], [18.00, 92.00],
    ],
  },
  {
    id: 'ib-002',
    country: 'Sudan', countryCode: 'SD',
    severity: 'significant',
    percentDown: 78,
    startTime: now - 7 * DAY,
    endTime: null,
    source: 'Cloudflare Radar / IODA',
    description: 'Widespread disruption during RSF-SAF conflict escalation',
    latitude: 15.60, longitude: 32.53,
    boundary: [
      [22.00, 21.80], [22.00, 38.60], [15.00, 38.60],
      [8.70, 34.00], [8.70, 21.80],
    ],
  },
  {
    id: 'ib-003',
    country: 'Ethiopia', countryCode: 'ET',
    region: 'Amhara Region',
    severity: 'partial',
    percentDown: 45,
    startTime: now - 3 * DAY,
    endTime: null,
    source: 'IODA / AccessNow',
    description: 'Regional shutdown amid security operations',
    latitude: 11.60, longitude: 37.95,
  },
  {
    id: 'ib-004',
    country: 'Iran', countryCode: 'IR',
    severity: 'partial',
    percentDown: 35,
    startTime: now - 12 * HOUR,
    endTime: now - 2 * HOUR,
    source: 'Cloudflare Radar',
    description: 'Bandwidth throttling during military exercises, now restored',
    latitude: 32.43, longitude: 53.69,
  },
  {
    id: 'ib-005',
    country: 'Pakistan', countryCode: 'PK',
    region: 'Balochistan',
    severity: 'significant',
    percentDown: 70,
    startTime: now - 48 * HOUR,
    endTime: null,
    source: 'NetBlocks / IODA',
    description: 'Counter-terrorism operations, mobile data suspended',
    latitude: 28.50, longitude: 65.50,
  },
  {
    id: 'ib-006',
    country: 'Gaza Strip', countryCode: 'PS',
    severity: 'total',
    percentDown: 98,
    startTime: now - 90 * DAY,
    endTime: null,
    source: 'Cloudflare Radar / Paltel',
    description: 'Near-total communications blackout — infrastructure destroyed',
    latitude: 31.35, longitude: 34.31,
  },
  {
    id: 'ib-007',
    country: 'Russia', countryCode: 'RU',
    region: 'Occupied Ukraine',
    severity: 'partial',
    percentDown: 40,
    startTime: now - 14 * DAY,
    endTime: null,
    source: 'RIPE Atlas / OONI',
    description: 'Selective blocking and routing disruption in occupied territories',
    latitude: 47.00, longitude: 37.50,
  },
];

// Severity → visual properties
export const BLACKOUT_STYLES = {
  total:       { color: 'rgba(239, 68, 68, 0.35)', border: '#ef4444', icon: '🔴' },
  significant: { color: 'rgba(249, 115, 22, 0.25)', border: '#f97316', icon: '🟠' },
  partial:     { color: 'rgba(245, 158, 11, 0.18)', border: '#f59e0b', icon: '🟡' },
} as const;

// IODA API client (would need CORS proxy in production)
const IODA_BASE = 'https://api.ioda.inetintel.cc.gatech.edu/v2';

export async function fetchIODAOutages(): Promise<InternetBlackout[]> {
  try {
    const response = await fetch(`${IODA_BASE}/outages/overall?from=-24h&until=now`);
    if (!response.ok) throw new Error(`IODA: ${response.status}`);
    const data = await response.json();

    // Transform IODA format to our InternetBlackout interface
    if (!data.data) return [];
    return data.data
      .filter((d: any) => d.scores && d.scores.overall > 0.3)
      .map((d: any, i: number) => ({
        id: `ioda-${Date.now()}-${i}`,
        country: d.entity?.name || 'Unknown',
        countryCode: d.entity?.code || '??',
        severity: d.scores.overall > 0.8 ? 'total' : d.scores.overall > 0.5 ? 'significant' : 'partial',
        percentDown: Math.round(d.scores.overall * 100),
        startTime: d.from ? d.from * 1000 : Date.now(),
        endTime: d.until ? d.until * 1000 : null,
        source: 'IODA',
        description: `Internet outage detected: ${Math.round(d.scores.overall * 100)}% disruption`,
        latitude: d.entity?.latitude || 0,
        longitude: d.entity?.longitude || 0,
      }));
  } catch (err) {
    console.warn('IODA fetch failed:', err);
    return [];
  }
}
