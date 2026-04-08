// GPS Jamming heatmap data — derived from ADS-B NACp degradation patterns
// Uses H3 hexagonal grid cells to represent interference zones

export interface JammingCell {
  h3Index: string;        // H3 hex cell ID
  lat: number;            // center lat
  lon: number;            // center lon
  intensity: number;      // 0-1 interference score
  degradedCount: number;  // aircraft reporting NACp < 8
  totalCount: number;     // total aircraft observed in cell
  radius: number;         // approximate cell radius in meters
}

// Known GPS jamming/spoofing hotspots (publicly documented, early 2024 data)
// Sources: GPSJam.org, OPSGROUP reports, ADS-B analysis
const JAMMING_HOTSPOTS: {
  name: string;
  center: [number, number]; // [lat, lon]
  radiusKm: number;
  intensity: number;
  source: string;
}[] = [
  // Eastern Mediterranean / Syria-Lebanon — persistent Russian/Syrian jamming
  { name: 'Eastern Med / Syria', center: [35.5, 36.5], radiusKm: 200, intensity: 0.85, source: 'Khmeimim AB' },
  { name: 'Beirut approach', center: [33.8, 35.5], radiusKm: 80, intensity: 0.65, source: 'Spillover' },
  { name: 'Cyprus East', center: [35.0, 33.8], radiusKm: 100, intensity: 0.55, source: 'Spillover' },

  // Black Sea — Russian EW systems
  { name: 'Crimea / Sevastopol', center: [44.6, 33.5], radiusKm: 150, intensity: 0.90, source: 'Russian EW' },
  { name: 'Black Sea West', center: [43.5, 31.0], radiusKm: 120, intensity: 0.45, source: 'Spillover' },

  // Kaliningrad exclave
  { name: 'Kaliningrad', center: [54.7, 20.5], radiusKm: 100, intensity: 0.75, source: 'Russian EW' },

  // Northern Finland / Norway border
  { name: 'Kola Peninsula', center: [69.0, 33.0], radiusKm: 120, intensity: 0.60, source: 'Russian EW' },

  // Iraq / Iran border
  { name: 'Baghdad', center: [33.3, 44.4], radiusKm: 80, intensity: 0.50, source: 'Multiple sources' },
  { name: 'Iran West', center: [34.0, 47.0], radiusKm: 100, intensity: 0.40, source: 'Iranian EW' },

  // Northern Israel / Gaza
  { name: 'Tel Aviv / Israel', center: [32.0, 34.8], radiusKm: 120, intensity: 0.80, source: 'Israeli military / hostile jamming' },

  // Pakistan / India border (Kashmir)
  { name: 'Kashmir LoC', center: [34.5, 75.0], radiusKm: 60, intensity: 0.35, source: 'Military EW' },

  // South China Sea
  { name: 'Spratly Islands', center: [10.0, 114.0], radiusKm: 100, intensity: 0.40, source: 'Chinese installations' },

  // Ukraine conflict zone
  { name: 'Eastern Ukraine', center: [48.5, 37.5], radiusKm: 250, intensity: 0.95, source: 'Active conflict EW' },
  { name: 'Kyiv region', center: [50.4, 30.5], radiusKm: 80, intensity: 0.50, source: 'Defensive jamming' },
];

// Generate H3 hex cells from jamming hotspots
// Since we're using mock data, we generate a hex grid approximation
function generateJammingCells(): JammingCell[] {
  const cells: JammingCell[] = [];
  let cellId = 0;

  for (const hotspot of JAMMING_HOTSPOTS) {
    const [centerLat, centerLon] = hotspot.center;
    const radiusDeg = hotspot.radiusKm / 111; // rough conversion
    const hexSize = radiusDeg / 3; // ~3 hex rings

    // Generate hex grid points within the hotspot radius
    for (let ring = 0; ring <= 3; ring++) {
      if (ring === 0) {
        // Center cell
        const intensity = hotspot.intensity;
        cells.push({
          h3Index: `8a${String(cellId++).padStart(10, '0')}`,
          lat: centerLat,
          lon: centerLon,
          intensity,
          degradedCount: Math.round(intensity * 50),
          totalCount: 50,
          radius: (hotspot.radiusKm / 3) * 1000,
        });
      } else {
        // Ring cells — intensity drops with distance
        const numCells = ring * 6;
        const ringIntensity = hotspot.intensity * (1 - (ring / 4));
        const ringRadius = ring * hexSize;

        for (let i = 0; i < numCells; i++) {
          const angle = (i / numCells) * Math.PI * 2;
          // Add jitter for natural look
          const jitter = (Math.random() - 0.5) * hexSize * 0.3;
          const lat = centerLat + ringRadius * Math.cos(angle) + jitter;
          const lon = centerLon + ringRadius * Math.sin(angle) / Math.cos((centerLat * Math.PI) / 180) + jitter;

          cells.push({
            h3Index: `8a${String(cellId++).padStart(10, '0')}`,
            lat,
            lon,
            intensity: Math.max(0, ringIntensity + (Math.random() - 0.5) * 0.15),
            degradedCount: Math.round(ringIntensity * 30),
            totalCount: 30,
            radius: (hotspot.radiusKm / 3) * 1000,
          });
        }
      }
    }
  }

  return cells;
}

// Animate jamming — subtle intensity fluctuation
export function animateJamming(cells: JammingCell[]): JammingCell[] {
  return cells.map((c) => ({
    ...c,
    intensity: Math.max(0.05, Math.min(1, c.intensity + (Math.random() - 0.5) * 0.05)),
  }));
}

export const mockJammingCells = generateJammingCells();
export const jammingHotspots = JAMMING_HOTSPOTS;
