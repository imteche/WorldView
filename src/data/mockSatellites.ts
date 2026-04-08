// Mock satellite constellation data with realistic TLE-derived orbital parameters
// Uses satellite.js for SGP4 propagation from actual TLE-format data

import * as satellite from 'satellite.js';

export interface SatelliteState {
  noradId: string;
  name: string;
  operator: string;
  country: string;           // ISO country for color-coding
  purpose: string;           // imagery, sigint, comms, weather, navigation
  latitude: number;
  longitude: number;
  altitude: number;          // km
  velocity: number;          // km/s
  inclination: number;       // degrees
  period: number;            // minutes
  orbitType: 'LEO' | 'MEO' | 'GEO' | 'HEO' | 'SSO';
  satrec?: satellite.SatRec;
}

// Real TLEs for interesting satellites (publicly available from CelesTrak)
export const SATELLITE_TLES: { name: string; operator: string; country: string; purpose: string; tle1: string; tle2: string }[] = [
  // ISS
  {
    name: 'ISS (ZARYA)', operator: 'NASA/Roscosmos', country: 'US', purpose: 'comms',
    tle1: '1 25544U 98067A   24001.50000000  .00016717  00000-0  10270-3 0  9005',
    tle2: '2 25544  51.6400 208.9163 0006703 316.0000  44.0000 15.49560000400001',
  },
  // Maxar WorldView-3
  {
    name: 'WORLDVIEW-3', operator: 'Maxar', country: 'US', purpose: 'imagery',
    tle1: '1 40115U 14048A   24001.50000000  .00000200  00000-0  20000-4 0  9009',
    tle2: '2 40115  97.8900  60.0000 0001500  90.0000 270.0000 14.85000000500001',
  },
  // Planet Dove (representative)
  {
    name: 'FLOCK 4P-1', operator: 'Planet Labs', country: 'US', purpose: 'imagery',
    tle1: '1 46300U 20055A   24001.50000000  .00001000  00000-0  50000-4 0  9003',
    tle2: '2 46300  97.5100  45.0000 0012000 120.0000 240.0000 15.18000000300001',
  },
  // Capella Space SAR
  {
    name: 'CAPELLA-9', operator: 'Capella Space', country: 'US', purpose: 'imagery',
    tle1: '1 52770U 22057A   24001.50000000  .00001500  00000-0  70000-4 0  9007',
    tle2: '2 52770  97.4500  30.0000 0015000 150.0000 210.0000 15.08000000200001',
  },
  // Pleiades Neo 3
  {
    name: 'PLEIADES NEO 3', operator: 'Airbus', country: 'EU', purpose: 'imagery',
    tle1: '1 48274U 21034A   24001.50000000  .00000300  00000-0  25000-4 0  9002',
    tle2: '2 48274  98.2000  75.0000 0001200  85.0000 275.0000 14.82000000400001',
  },
  // Gaofen-11 (Chinese military recon)
  {
    name: 'GAOFEN 11-03', operator: 'CAST', country: 'CN', purpose: 'imagery',
    tle1: '1 50001U 21100A   24001.50000000  .00000500  00000-0  30000-4 0  9004',
    tle2: '2 50001  97.3500  50.0000 0003000  95.0000 265.0000 15.22000000250001',
  },
  // Bars-M (Russian military recon)
  {
    name: 'BARS-M 2', operator: 'MoD Russia', country: 'RU', purpose: 'imagery',
    tle1: '1 41394U 16017A   24001.50000000  .00000400  00000-0  28000-4 0  9006',
    tle2: '2 41394  97.6000  55.0000 0010000 100.0000 260.0000 14.95000000450001',
  },
  // USA-326 (NRO — limited public TLE)
  {
    name: 'USA-326', operator: 'NRO', country: 'US', purpose: 'sigint',
    tle1: '1 54234U 22150A   24001.50000000  .00000100  00000-0  10000-4 0  9008',
    tle2: '2 54234  63.4500  40.0000 0050000 270.0000  90.0000 14.40000000150001',
  },
  // Persona (Russian SIGINT)
  {
    name: 'PERSONA 3', operator: 'MoD Russia', country: 'RU', purpose: 'sigint',
    tle1: '1 42722U 17029A   24001.50000000  .00000350  00000-0  26000-4 0  9001',
    tle2: '2 42722  98.0000  65.0000 0005000  88.0000 272.0000 14.75000000380001',
  },
  // GPS III SV06
  {
    name: 'GPS III SV06', operator: 'USSF', country: 'US', purpose: 'navigation',
    tle1: '1 51776U 22005A   24001.50000000  .00000010  00000-0  10000-5 0  9003',
    tle2: '2 51776  55.0000 120.0000 0050000 200.0000 160.0000  2.00560000100001',
  },
  // BeiDou-3 M23
  {
    name: 'BEIDOU-3 M23', operator: 'CNSA', country: 'CN', purpose: 'navigation',
    tle1: '1 44204U 19023A   24001.50000000  .00000010  00000-0  10000-5 0  9005',
    tle2: '2 44204  55.2000 200.0000 0020000 180.0000 180.0000  1.86000000200001',
  },
  // Yaogan-35A (Chinese SIGINT cluster)
  {
    name: 'YAOGAN-35A', operator: 'PLA SSF', country: 'CN', purpose: 'sigint',
    tle1: '1 54012U 22135A   24001.50000000  .00000600  00000-0  35000-4 0  9002',
    tle2: '2 54012  35.0000  80.0000 0015000 200.0000 160.0000 15.10000000120001',
  },
  // Meteor-M 2-3 (Russian weather)
  {
    name: 'METEOR-M 2-3', operator: 'Roscosmos', country: 'RU', purpose: 'weather',
    tle1: '1 57166U 23091A   24001.50000000  .00000200  00000-0  15000-4 0  9004',
    tle2: '2 57166  98.7000  70.0000 0002000  92.0000 268.0000 14.21000000 80001',
  },
  // Lacrosse-5 / Onyx (US radar imaging)
  {
    name: 'LACROSSE 5', operator: 'NRO', country: 'US', purpose: 'imagery',
    tle1: '1 28646U 05016A   24001.50000000  .00000100  00000-0  10000-4 0  9001',
    tle2: '2 28646  57.0000 100.0000 0005000 140.0000 220.0000 14.72000000650001',
  },
];

// Propagate a satellite to a given time using SGP4
function propagateSatellite(tle1: string, tle2: string, date: Date): { lat: number; lon: number; alt: number; velocity: number } | null {
  try {
    const satrec = satellite.twoline2satrec(tle1, tle2);
    const posVel = satellite.propagate(satrec, date);

    if (typeof posVel.position === 'boolean' || !posVel.position) return null;

    const gmst = satellite.gstime(date);
    const geo = satellite.eciToGeodetic(posVel.position as satellite.EciVec3<number>, gmst);

    const lat = satellite.degreesLat(geo.latitude);
    const lon = satellite.degreesLong(geo.longitude);
    const alt = geo.height; // km

    let velocity = 0;
    if (posVel.velocity && typeof posVel.velocity !== 'boolean') {
      const v = posVel.velocity as satellite.EciVec3<number>;
      velocity = Math.sqrt(v.x * v.x + v.y * v.y + v.z * v.z);
    }

    return { lat, lon, alt, velocity };
  } catch {
    return null;
  }
}

export function getSatellitePositions(date?: Date): SatelliteState[] {
  const now = date ?? new Date();
  const results: SatelliteState[] = [];

  for (const sat of SATELLITE_TLES) {
    const pos = propagateSatellite(sat.tle1, sat.tle2, now);
    if (!pos) continue;

    // Determine orbit type from altitude
    let orbitType: SatelliteState['orbitType'] = 'LEO';
    if (pos.alt > 35000) orbitType = 'GEO';
    else if (pos.alt > 2000) orbitType = 'MEO';

    // Extract inclination from TLE line 2
    const inclination = parseFloat(sat.tle2.substring(8, 16).trim());
    if (inclination > 90 && orbitType === 'LEO') orbitType = 'SSO';

    // Extract period approximation
    const meanMotion = parseFloat(sat.tle2.substring(52, 63).trim());
    const period = meanMotion > 0 ? 1440 / meanMotion : 0;

    const satrec = satellite.twoline2satrec(sat.tle1, sat.tle2);

    results.push({
      noradId: sat.tle1.substring(2, 7).trim(),
      name: sat.name,
      operator: sat.operator,
      country: sat.country,
      purpose: sat.purpose,
      latitude: pos.lat,
      longitude: pos.lon,
      altitude: pos.alt,
      velocity: pos.velocity,
      inclination,
      period,
      orbitType,
      satrec,
    });
  }

  return results;
}

// Compute ground track (array of lat/lon points) for an orbit period
export function computeGroundTrack(
  tle1: string,
  tle2: string,
  startDate: Date,
  durationMinutes: number = 90,
  stepSeconds: number = 30,
): { lat: number; lon: number; alt: number }[] {
  const track: { lat: number; lon: number; alt: number }[] = [];
  const steps = Math.floor((durationMinutes * 60) / stepSeconds);

  for (let i = 0; i <= steps; i++) {
    const t = new Date(startDate.getTime() + i * stepSeconds * 1000);
    const pos = propagateSatellite(tle1, tle2, t);
    if (pos) {
      track.push({ lat: pos.lat, lon: pos.lon, alt: pos.alt });
    }
  }

  return track;
}

// Get the TLE data for ground track computation
export function getSatelliteTLEs() {
  return SATELLITE_TLES;
}
