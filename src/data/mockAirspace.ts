// Mock NOTAM / airspace closure zones

export interface AirspaceZone {
  id: string;
  type: 'prohibited' | 'restricted' | 'danger' | 'temporary';
  name: string;
  center: [number, number];  // [lat, lon]
  radiusKm: number;
  floorFt: number;           // lower limit in feet
  ceilingFt: number;         // upper limit in feet (99999 = unlimited)
  startTime: number;         // UTC ms
  endTime: number;           // UTC ms (0 = permanent)
  notamId: string;
  description: string;
  country: string;
}

const now = Date.now();
const HOUR = 3600000;
const DAY = 86400000;

export const mockAirspaceZones: AirspaceZone[] = [
  // Ukraine conflict — massive airspace closure
  {
    id: 'az-001', type: 'prohibited', name: 'Ukraine Full Airspace',
    center: [49.0, 32.0], radiusKm: 600,
    floorFt: 0, ceilingFt: 99999,
    startTime: now - 365 * DAY, endTime: 0,
    notamId: 'A0001/24 UKFV', description: 'Ukrainian airspace closed to civil aviation',
    country: 'Ukraine',
  },
  // Gaza
  {
    id: 'az-002', type: 'prohibited', name: 'Gaza/Southern Israel TFR',
    center: [31.3, 34.4], radiusKm: 80,
    floorFt: 0, ceilingFt: 99999,
    startTime: now - 180 * DAY, endTime: 0,
    notamId: 'A0234/24 LLLL', description: 'Active conflict zone — all operations prohibited',
    country: 'Israel',
  },
  // Red Sea / Yemen — Houthi threat zone
  {
    id: 'az-003', type: 'danger', name: 'Yemen/Red Sea Danger Zone',
    center: [14.5, 43.0], radiusKm: 200,
    floorFt: 0, ceilingFt: 50000,
    startTime: now - 90 * DAY, endTime: 0,
    notamId: 'A0567/24 OYSC', description: 'Threat of anti-aircraft / anti-ship missiles',
    country: 'Yemen',
  },
  // North Korea missile test zone
  {
    id: 'az-004', type: 'danger', name: 'DPRK Eastern Sea Launch Zone',
    center: [39.5, 128.0], radiusKm: 150,
    floorFt: 0, ceilingFt: 99999,
    startTime: now - 2 * HOUR, endTime: now + 6 * HOUR,
    notamId: 'A9001/24 ZKKP', description: 'Ballistic missile launch window — NOTAM issued',
    country: 'North Korea',
  },
  // Taiwan Strait military exercises
  {
    id: 'az-005', type: 'restricted', name: 'Taiwan Strait Exercise Zone',
    center: [24.5, 118.5], radiusKm: 100,
    floorFt: 0, ceilingFt: 60000,
    startTime: now - 12 * HOUR, endTime: now + 36 * HOUR,
    notamId: 'A0789/24 ZSJN', description: 'PLA military exercise — civil aircraft rerouted',
    country: 'China',
  },
  // Kaliningrad area restriction
  {
    id: 'az-006', type: 'restricted', name: 'Kaliningrad Military Zone',
    center: [54.7, 20.5], radiusKm: 60,
    floorFt: 0, ceilingFt: 40000,
    startTime: now - 30 * DAY, endTime: 0,
    notamId: 'A0123/24 UMKK', description: 'Permanent military restriction zone',
    country: 'Russia',
  },
  // Syria — Khmeimim airbase
  {
    id: 'az-007', type: 'restricted', name: 'Khmeimim AB Restriction',
    center: [35.4, 35.95], radiusKm: 50,
    floorFt: 0, ceilingFt: 30000,
    startTime: now - 365 * DAY, endTime: 0,
    notamId: 'A0456/24 OSAP', description: 'Russian military operations — civil aviation restricted',
    country: 'Syria',
  },
  // Temporary — London VIP TFR (example)
  {
    id: 'az-008', type: 'temporary', name: 'London VIP TFR',
    center: [51.5, -0.12], radiusKm: 5,
    floorFt: 0, ceilingFt: 2500,
    startTime: now - 1 * HOUR, endTime: now + 3 * HOUR,
    notamId: 'A1234/24 EGTT', description: 'VIP movement — temporary flight restriction',
    country: 'United Kingdom',
  },
];

export const ZONE_COLORS: Record<AirspaceZone['type'], { fill: string; border: string }> = {
  prohibited: { fill: 'rgba(239, 68, 68, 0.20)', border: 'rgba(239, 68, 68, 0.7)' },
  restricted: { fill: 'rgba(249, 115, 22, 0.15)', border: 'rgba(249, 115, 22, 0.6)' },
  danger:     { fill: 'rgba(245, 158, 11, 0.15)', border: 'rgba(245, 158, 11, 0.6)' },
  temporary:  { fill: 'rgba(168, 85, 247, 0.12)', border: 'rgba(168, 85, 247, 0.5)' },
};
