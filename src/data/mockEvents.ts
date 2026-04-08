// Mock ground events — GDELT/ACLED-style conflict and geopolitical events

export interface GroundEvent {
  id: string;
  type: 'strike' | 'clash' | 'protest' | 'explosion' | 'military_movement' | 'naval_incident' | 'cyber' | 'humanitarian';
  latitude: number;
  longitude: number;
  timestamp: number;         // UTC ms
  headline: string;
  source: string;
  severity: 1 | 2 | 3 | 4 | 5;  // 1=minor, 5=major
  cameoCode?: string;        // CAMEO event code
  country: string;
}

// Generate events spanning a recent time window
function generateMockEvents(): GroundEvent[] {
  const now = Date.now();
  const HOUR = 3600000;

  const events: GroundEvent[] = [
    // Ukraine conflict
    {
      id: 'evt-001', type: 'strike', latitude: 48.62, longitude: 35.03,
      timestamp: now - 2 * HOUR, headline: 'Reported missile strikes on energy infrastructure, Dnipro',
      source: 'OSINT / Telegram', severity: 4, cameoCode: '190', country: 'Ukraine',
    },
    {
      id: 'evt-002', type: 'military_movement', latitude: 51.50, longitude: 36.20,
      timestamp: now - 6 * HOUR, headline: 'Military convoy observed moving south from Kursk',
      source: 'Satellite imagery analysis', severity: 3, cameoCode: '180', country: 'Russia',
    },
    {
      id: 'evt-003', type: 'explosion', latitude: 47.10, longitude: 37.55,
      timestamp: now - 1 * HOUR, headline: 'Multiple explosions reported in Mariupol area',
      source: 'Local reports / ACLED', severity: 3, cameoCode: '200', country: 'Ukraine',
    },
    {
      id: 'evt-004', type: 'strike', latitude: 44.60, longitude: 33.50,
      timestamp: now - 4 * HOUR, headline: 'Drone attack on Sevastopol naval base reported',
      source: 'OSINT / social media', severity: 5, cameoCode: '195', country: 'Ukraine',
    },

    // Middle East
    {
      id: 'evt-010', type: 'strike', latitude: 33.50, longitude: 36.30,
      timestamp: now - 3 * HOUR, headline: 'Airstrikes reported near Damascus suburbs',
      source: 'SOHR / GDELT', severity: 4, cameoCode: '190', country: 'Syria',
    },
    {
      id: 'evt-011', type: 'clash', latitude: 31.50, longitude: 34.45,
      timestamp: now - 0.5 * HOUR, headline: 'IDF ground operation reported in northern Gaza',
      source: 'ACLED / IDF statement', severity: 5, cameoCode: '185', country: 'Palestine',
    },
    {
      id: 'evt-012', type: 'naval_incident', latitude: 13.50, longitude: 42.80,
      timestamp: now - 5 * HOUR, headline: 'Houthi anti-ship missile launch toward Red Sea shipping',
      source: 'CENTCOM / AIS analysis', severity: 4, cameoCode: '195', country: 'Yemen',
    },
    {
      id: 'evt-013', type: 'strike', latitude: 33.90, longitude: 35.50,
      timestamp: now - 7 * HOUR, headline: 'IDF strikes on Hezbollah positions, southern Lebanon',
      source: 'GDELT / local media', severity: 3, cameoCode: '190', country: 'Lebanon',
    },
    {
      id: 'evt-014', type: 'military_movement', latitude: 32.50, longitude: 51.70,
      timestamp: now - 8 * HOUR, headline: 'IRGC military exercises near Isfahan',
      source: 'Iranian state media / satellite', severity: 2, cameoCode: '170', country: 'Iran',
    },

    // East Asia / Indo-Pacific
    {
      id: 'evt-020', type: 'military_movement', latitude: 24.45, longitude: 118.10,
      timestamp: now - 4 * HOUR, headline: 'PLA Navy exercises detected in Taiwan Strait',
      source: 'OSINT / AIS data gaps', severity: 4, cameoCode: '170', country: 'China',
    },
    {
      id: 'evt-021', type: 'naval_incident', latitude: 10.30, longitude: 114.50,
      timestamp: now - 12 * HOUR, headline: 'Water cannon incident between PH and CN vessels, Scarborough',
      source: 'Philippine coast guard', severity: 3, cameoCode: '175', country: 'Philippines',
    },
    {
      id: 'evt-022', type: 'military_movement', latitude: 39.00, longitude: 125.70,
      timestamp: now - 10 * HOUR, headline: 'DPRK ballistic missile launch detected',
      source: 'ROK JCS / US Indo-PACOM', severity: 5, cameoCode: '195', country: 'North Korea',
    },

    // Africa
    {
      id: 'evt-030', type: 'clash', latitude: 15.60, longitude: 32.55,
      timestamp: now - 6 * HOUR, headline: 'RSF-SAF clashes intensify in Khartoum',
      source: 'ACLED', severity: 4, cameoCode: '185', country: 'Sudan',
    },
    {
      id: 'evt-031', type: 'humanitarian', latitude: 8.50, longitude: 39.25,
      timestamp: now - 24 * HOUR, headline: 'Humanitarian corridor established in Tigray',
      source: 'UN OCHA', severity: 2, cameoCode: '070', country: 'Ethiopia',
    },

    // Cyber / Infrastructure
    {
      id: 'evt-040', type: 'cyber', latitude: 59.33, longitude: 18.07,
      timestamp: now - 9 * HOUR, headline: 'Subsea cable disruption detected, Baltic Sea',
      source: 'Cloudflare Radar / RIPE Atlas', severity: 3, cameoCode: '200', country: 'Sweden',
    },
    {
      id: 'evt-041', type: 'cyber', latitude: 35.68, longitude: 139.69,
      timestamp: now - 14 * HOUR, headline: 'Large-scale BGP hijack targeting Japanese financial networks',
      source: 'IODA / BGPStream', severity: 3, cameoCode: '200', country: 'Japan',
    },

    // Protests
    {
      id: 'evt-050', type: 'protest', latitude: 41.01, longitude: 28.98,
      timestamp: now - 3 * HOUR, headline: 'Mass protest in Istanbul, 50,000+ estimated',
      source: 'GDELT / social media', severity: 2, cameoCode: '140', country: 'Turkey',
    },
  ];

  return events;
}

export const mockEvents = generateMockEvents();

// Event type → visual properties
export const EVENT_STYLES: Record<GroundEvent['type'], { color: string; icon: string; pulseSize: number }> = {
  strike:             { color: '#ef4444', icon: '💥', pulseSize: 1.5 },
  clash:              { color: '#f97316', icon: '⚔',  pulseSize: 1.2 },
  explosion:          { color: '#dc2626', icon: '🔥', pulseSize: 1.4 },
  military_movement:  { color: '#f59e0b', icon: '🚛', pulseSize: 1.0 },
  naval_incident:     { color: '#06b6d4', icon: '⚓', pulseSize: 1.1 },
  protest:            { color: '#a855f7', icon: '✊', pulseSize: 0.8 },
  cyber:              { color: '#10b981', icon: '🌐', pulseSize: 0.9 },
  humanitarian:       { color: '#3b82f6', icon: '🏥', pulseSize: 0.7 },
};
