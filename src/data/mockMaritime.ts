// Mock AIS maritime vessel data — realistic vessel traffic in key waterways

export interface VesselState {
  mmsi: string;
  name: string;
  shipType: 'tanker' | 'cargo' | 'military' | 'fishing' | 'passenger' | 'sar' | 'unknown';
  flag: string;
  latitude: number;
  longitude: number;
  speed: number;          // knots
  course: number;         // degrees true
  heading: number;        // degrees
  destination: string;
  length: number;         // meters
  draught: number;        // meters
  status: string;         // AIS nav status
}

function generateMockVessels(): VesselState[] {
  const vessels: VesselState[] = [];

  // --- Strait of Hormuz traffic ---
  vessels.push(
    {
      mmsi: '538006820', name: 'PACIFIC VOYAGER', shipType: 'tanker', flag: 'Marshall Islands',
      latitude: 26.55, longitude: 56.25, speed: 12.5, course: 135, heading: 135,
      destination: 'FUJAIRAH', length: 333, draught: 16.2, status: 'Under way',
    },
    {
      mmsi: '477328100', name: 'ORIENT SPIRIT', shipType: 'tanker', flag: 'Hong Kong',
      latitude: 26.42, longitude: 56.45, speed: 11.8, course: 310, heading: 308,
      destination: 'RAS TANURA', length: 274, draught: 14.5, status: 'Under way',
    },
    {
      mmsi: '636019550', name: 'GULF PEARL', shipType: 'tanker', flag: 'Liberia',
      latitude: 26.30, longitude: 56.60, speed: 13.2, course: 145, heading: 144,
      destination: 'SINGAPORE', length: 336, draught: 17.1, status: 'Under way',
    },
    {
      mmsi: '412000001', name: 'CHANG JIANG 1', shipType: 'cargo', flag: 'China',
      latitude: 26.48, longitude: 56.35, speed: 14.0, course: 280, heading: 278,
      destination: 'JEBEL ALI', length: 366, draught: 12.8, status: 'Under way',
    },
  );

  // --- Suez Canal / Red Sea ---
  vessels.push(
    {
      mmsi: '229000012', name: 'MAERSK EDINBURGH', shipType: 'cargo', flag: 'Malta',
      latitude: 30.45, longitude: 32.35, speed: 8.0, course: 170, heading: 170,
      destination: 'SINGAPORE', length: 399, draught: 14.5, status: 'Under way',
    },
    {
      mmsi: '256123456', name: 'EVER GIVEN II', shipType: 'cargo', flag: 'Panama',
      latitude: 30.85, longitude: 32.32, speed: 7.5, course: 350, heading: 348,
      destination: 'ROTTERDAM', length: 400, draught: 16.0, status: 'Under way',
    },
    {
      mmsi: '538004321', name: 'AL DAFNA', shipType: 'tanker', flag: 'Marshall Islands',
      latitude: 14.20, longitude: 42.50, speed: 14.5, course: 340, heading: 338,
      destination: 'SUEZ', length: 333, draught: 15.8, status: 'Under way',
    },
  );

  // --- South China Sea ---
  vessels.push(
    {
      mmsi: '413456789', name: 'DONG FANG HONG 3', shipType: 'military', flag: 'China',
      latitude: 15.50, longitude: 114.20, speed: 16.0, course: 210, heading: 210,
      destination: 'PATROL', length: 155, draught: 6.2, status: 'Under way',
    },
    {
      mmsi: '503000234', name: 'HMAS HOBART', shipType: 'military', flag: 'Australia',
      latitude: 14.80, longitude: 115.50, speed: 18.0, course: 45, heading: 44,
      destination: 'FON OP', length: 147, draught: 5.0, status: 'Under way',
    },
    {
      mmsi: '477789012', name: 'COSCO UNIVERSE', shipType: 'cargo', flag: 'Hong Kong',
      latitude: 16.20, longitude: 113.50, speed: 13.5, course: 225, heading: 224,
      destination: 'SINGAPORE', length: 366, draught: 14.0, status: 'Under way',
    },
  );

  // --- Taiwan Strait ---
  vessels.push(
    {
      mmsi: '416000789', name: 'YUZHENG 301', shipType: 'fishing', flag: 'China',
      latitude: 24.20, longitude: 118.80, speed: 5.5, course: 190, heading: 188,
      destination: 'FISHING', length: 45, draught: 3.0, status: 'Engaged in fishing',
    },
  );

  // --- Baltic Sea / Kaliningrad ---
  vessels.push(
    {
      mmsi: '273456789', name: 'AKADEMIK CHERSKY', shipType: 'cargo', flag: 'Russia',
      latitude: 55.20, longitude: 19.50, speed: 10.0, course: 270, heading: 268,
      destination: 'BALTIYSK', length: 180, draught: 8.5, status: 'Under way',
    },
    {
      mmsi: '211000567', name: 'FGS SACHSEN', shipType: 'military', flag: 'Germany',
      latitude: 55.80, longitude: 18.50, speed: 15.0, course: 90, heading: 92,
      destination: 'PATROL', length: 143, draught: 5.0, status: 'Under way',
    },
  );

  // --- Eastern Mediterranean ---
  vessels.push(
    {
      mmsi: '241000123', name: 'OLYMPIA II', shipType: 'passenger', flag: 'Greece',
      latitude: 37.50, longitude: 23.70, speed: 18.5, course: 180, heading: 178,
      destination: 'HERAKLION', length: 214, draught: 7.2, status: 'Under way',
    },
    {
      mmsi: '353000789', name: 'REPSOL EXPLORER', shipType: 'tanker', flag: 'Panama',
      latitude: 34.80, longitude: 33.50, speed: 11.0, course: 250, heading: 248,
      destination: 'LIMASSOL', length: 250, draught: 12.5, status: 'Under way',
    },
  );

  // --- English Channel ---
  vessels.push(
    {
      mmsi: '235000456', name: 'SPIRIT OF BRITAIN', shipType: 'passenger', flag: 'United Kingdom',
      latitude: 51.00, longitude: 1.45, speed: 20.0, course: 135, heading: 134,
      destination: 'CALAIS', length: 213, draught: 6.8, status: 'Under way',
    },
    {
      mmsi: '244000789', name: 'MSC ANJA', shipType: 'cargo', flag: 'Netherlands',
      latitude: 50.90, longitude: 1.25, speed: 14.0, course: 225, heading: 224,
      destination: 'LE HAVRE', length: 366, draught: 14.5, status: 'Under way',
    },
  );

  // --- Black Sea ---
  vessels.push(
    {
      mmsi: '273999888', name: 'MOSKVA II', shipType: 'military', flag: 'Russia',
      latitude: 44.50, longitude: 34.20, speed: 12.0, course: 180, heading: 178,
      destination: 'SEVASTOPOL', length: 186, draught: 7.8, status: 'Under way',
    },
    {
      mmsi: '272345678', name: 'SORMOVSKIY-3068', shipType: 'cargo', flag: 'Ukraine',
      latitude: 43.20, longitude: 36.50, speed: 9.5, course: 270, heading: 268,
      destination: 'ODESSA', length: 115, draught: 4.2, status: 'Under way',
    },
  );

  return vessels;
}

// Animate vessel positions
export function animateVessels(vessels: VesselState[], deltaSeconds: number): VesselState[] {
  return vessels.map((v) => {
    const speedMs = v.speed * 0.5144; // knots to m/s
    const courseRad = (v.course * Math.PI) / 180;
    const distanceM = speedMs * deltaSeconds;

    const dLat = (distanceM * Math.cos(courseRad)) / 111320;
    const dLon = (distanceM * Math.sin(courseRad)) / (111320 * Math.cos((v.latitude * Math.PI) / 180));

    // Slight course drift for realism
    const courseDrift = (Math.random() - 0.5) * 0.2;

    return {
      ...v,
      latitude: v.latitude + dLat,
      longitude: v.longitude + dLon,
      course: (v.course + courseDrift + 360) % 360,
      heading: (v.heading + courseDrift + 360) % 360,
    };
  });
}

export const mockVessels = generateMockVessels();
