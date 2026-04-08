// WebWorker for offloading expensive computations from the main thread
// Handles: SGP4 satellite propagation, correlation engine, flyover detection

import * as satellite from 'satellite.js';

// ─── Message Types ───

interface PropagateMsg {
  type: 'propagate';
  tles: { name: string; tle1: string; tle2: string; operator: string; country: string; purpose: string }[];
  timestamp: number;
}

interface CorrelateMsg {
  type: 'correlate';
  satellites: any[];
  aircraft: any[];
  vessels: any[];
  groundEvents: any[];
  jammingCells: any[];
  blackouts: any[];
  airspaceZones: any[];
}

type WorkerMessage = PropagateMsg | CorrelateMsg;

// ─── SGP4 Propagation ───

function propagateSatellites(tles: PropagateMsg['tles'], timestamp: number) {
  const date = new Date(timestamp);
  const results: any[] = [];

  for (const tle of tles) {
    try {
      const satrec = satellite.twoline2satrec(tle.tle1, tle.tle2);
      const posVel = satellite.propagate(satrec, date);

      if (!posVel.position || typeof posVel.position === 'boolean') continue;

      const gmst = satellite.gstime(date);
      const geo = satellite.eciToGeodetic(posVel.position as satellite.EciVec3<number>, gmst);

      const latDeg = satellite.degreesLat(geo.latitude);
      const lonDeg = satellite.degreesLong(geo.longitude);
      const altKm = geo.height;

      let speed = 0;
      if (posVel.velocity && typeof posVel.velocity !== 'boolean') {
        const vel = posVel.velocity as satellite.EciVec3<number>;
        speed = Math.sqrt(vel.x ** 2 + vel.y ** 2 + vel.z ** 2);
      }

      const incl = satrec.inclo * (180 / Math.PI);
      const periodMin = (2 * Math.PI) / satrec.no;

      let orbitType: string = 'LEO';
      if (altKm > 35000) orbitType = 'GEO';
      else if (altKm > 2000) orbitType = 'MEO';
      else if (incl > 95 && incl < 100) orbitType = 'SSO';

      results.push({
        noradId: satrec.satnum,
        name: tle.name,
        operator: tle.operator,
        country: tle.country,
        purpose: tle.purpose,
        type: tle.purpose,
        latitude: latDeg,
        longitude: lonDeg,
        altitude: altKm,
        velocity: speed,
        inclination: incl,
        period: periodMin,
        orbitType,
      });
    } catch (err) {
      // Skip failed propagations
    }
  }

  return results;
}

// ─── Haversine ───
function haversineKm(lat1: number, lon1: number, lat2: number, lon2: number): number {
  const R = 6371;
  const dLat = (lat2 - lat1) * Math.PI / 180;
  const dLon = (lon2 - lon1) * Math.PI / 180;
  const a = Math.sin(dLat / 2) ** 2 +
    Math.cos(lat1 * Math.PI / 180) * Math.cos(lat2 * Math.PI / 180) *
    Math.sin(dLon / 2) ** 2;
  return R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
}

// ─── Lightweight Correlation ───
function runCorrelations(data: CorrelateMsg) {
  const results: any[] = [];

  // Satellite × Strike
  const strikes = data.groundEvents.filter((e: any) => ['strike', 'explosion', 'clash'].includes(e.type));
  for (const sat of data.satellites) {
    for (const strike of strikes) {
      const dist = haversineKm(sat.latitude, sat.longitude, strike.latitude, strike.longitude);
      if (dist < 100) {
        results.push({
          id: `corr-sat-${sat.noradId}-${strike.id}`,
          type: 'satellite_flyover_strike',
          confidence: Math.max(0.4, 1 - dist / 100),
          timestamp: Date.now(),
          title: `${sat.name} flyover near ${strike.country}`,
          description: `${sat.name} passed within ${Math.round(dist)}km of "${strike.headline}"`,
          involvedEntities: [String(sat.noradId), strike.id],
          location: { lat: strike.latitude, lon: strike.longitude },
          severity: strike.severity,
          tags: ['imagery', sat.type || sat.purpose, strike.type],
        });
      }
    }
  }

  // Jamming × Aviation
  const activeJam = data.jammingCells.filter((j: any) => j.intensity > 0.5);
  for (const jam of activeJam) {
    let count = 0;
    const ids: string[] = [];
    for (const ac of data.aircraft) {
      const dist = haversineKm(jam.latitude || jam.lat, jam.longitude || jam.lon, ac.latitude, ac.longitude);
      if (dist < (jam.radiusKm || 50) * 1.5) { count++; ids.push(ac.icao24); }
    }
    if (count > 0) {
      results.push({
        id: `corr-jam-${jam.id || jam.h3Index}`,
        type: 'jamming_aviation_impact',
        confidence: Math.min(1, (jam.intensity || 0.5) * (count / 5)),
        timestamp: Date.now(),
        title: `GPS jamming affecting ${count} aircraft`,
        description: `Jamming zone (${Math.round((jam.intensity || 0.5) * 100)}%) overlaps ${count} aircraft`,
        involvedEntities: [jam.id || jam.h3Index, ...ids.slice(0, 10)],
        location: { lat: jam.latitude || jam.lat, lon: jam.longitude || jam.lon },
        severity: (jam.intensity || 0.5) > 0.8 ? 4 : 3,
        tags: ['gps-jamming', 'electronic-warfare'],
      });
    }
  }

  // Deduplicate
  const seen = new Set<string>();
  return results.filter(r => {
    const key = `${r.type}-${Math.round(r.location.lat)}-${Math.round(r.location.lon)}`;
    if (seen.has(key)) return false;
    seen.add(key);
    return true;
  }).sort((a: any, b: any) => b.confidence - a.confidence);
}

// ─── Worker Message Handler ───
self.onmessage = (e: MessageEvent<WorkerMessage>) => {
  const msg = e.data;

  switch (msg.type) {
    case 'propagate': {
      const satellites = propagateSatellites(msg.tles, msg.timestamp);
      self.postMessage({ type: 'propagate_result', positions: satellites });
      break;
    }
    case 'correlate': {
      const correlations = runCorrelations(msg);
      self.postMessage({ type: 'correlate_result', correlations });
      break;
    }
  }
};
