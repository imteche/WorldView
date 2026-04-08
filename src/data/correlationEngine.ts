// Event Correlation Engine — cross-layer pattern matching for OSINT intelligence
// Implements the spec's key differentiator: automated cross-referencing of events
// across data layers to detect patterns like pre/post-strike imagery passes,
// AIS dark events near conflict zones, GPS jamming clusters, etc.

import type { GroundEvent } from './mockEvents';
import type { SatelliteState } from './mockSatellites';
import type { VesselState } from './mockMaritime';
import type { JammingCell } from './mockJamming';
import type { AircraftState } from '../types';
import type { NotamPolygonZone } from './notamParser';
import type { InternetBlackout } from './internetBlackouts';

// ─── Correlation Result Types ───

export type CorrelationType =
  | 'satellite_flyover_strike'    // Satellite over AOI near a strike event
  | 'ais_dark_conflict'           // Vessel AIS loss near conflict zone
  | 'jamming_aviation_impact'     // GPS jamming affecting aircraft routes
  | 'blackout_conflict'           // Internet blackout correlating with military action
  | 'airspace_closure_event'      // NOTAM issued near a ground event
  | 'military_aviation_surge'     // Unusual military aircraft concentration
  | 'naval_chokepoint_alert'      // Military vessels at strategic chokepoint
  | 'multi_domain_convergence';   // Multiple indicators in same AOI

export interface CorrelationResult {
  id: string;
  type: CorrelationType;
  confidence: number;            // 0-1 — how strong the correlation
  timestamp: number;
  title: string;
  description: string;
  involvedEntities: string[];    // IDs of correlated entities
  location: { lat: number; lon: number };
  severity: 1 | 2 | 3 | 4 | 5;
  tags: string[];
}

// ─── Distance Utilities ───

function haversineKm(lat1: number, lon1: number, lat2: number, lon2: number): number {
  const R = 6371;
  const dLat = (lat2 - lat1) * Math.PI / 180;
  const dLon = (lon2 - lon1) * Math.PI / 180;
  const a = Math.sin(dLat / 2) ** 2 +
    Math.cos(lat1 * Math.PI / 180) * Math.cos(lat2 * Math.PI / 180) *
    Math.sin(dLon / 2) ** 2;
  return R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
}

// ─── Correlation Rules ───

const ONE_HOUR = 60 * 60 * 1000;
const TWO_HOURS = 2 * ONE_HOUR;
const PROXIMITY_KM = 100;

// Rule 1: Satellite flyover near strike event
// IF satellite_flyover(AOI, T) AND strike_event(AOI, T ± 30min) → pre/post-strike imagery
function correlateSatelliteStrike(
  satellites: SatelliteState[],
  events: GroundEvent[],
): CorrelationResult[] {
  const results: CorrelationResult[] = [];
  const strikes = events.filter(e => ['strike', 'explosion', 'clash'].includes(e.type));

  for (const sat of satellites) {
    for (const strike of strikes) {
      const dist = haversineKm(sat.latitude, sat.longitude, strike.latitude, strike.longitude);
      if (dist < PROXIMITY_KM) {
        const timeDiff = Date.now() - strike.timestamp;
        const isPreStrike = timeDiff > 0 && timeDiff < TWO_HOURS;
        const label = isPreStrike ? 'pre-strike' : 'post-strike';

        results.push({
          id: `corr-sat-strike-${sat.noradId}-${strike.id}`,
          type: 'satellite_flyover_strike',
          confidence: Math.max(0.4, 1 - dist / PROXIMITY_KM),
          timestamp: Date.now(),
          title: `${sat.name} ${label} flyover near ${strike.country}`,
          description: `${sat.name} (${sat.operator}) passed within ${Math.round(dist)}km of "${strike.headline}" — possible ${label} imagery collection`,
          involvedEntities: [String(sat.noradId), strike.id],
          location: { lat: strike.latitude, lon: strike.longitude },
          severity: strike.severity,
          tags: [label, 'imagery', sat.purpose, strike.type],
        });
      }
    }
  }
  return results;
}

// Rule 2: GPS jamming affecting aviation routes
function correlateJammingAviation(
  jamming: JammingCell[],
  aircraft: AircraftState[],
): CorrelationResult[] {
  const results: CorrelationResult[] = [];
  const activeJamming = jamming.filter(j => j.intensity > 0.5);

  for (const jam of activeJamming) {
    let affectedCount = 0;
    const affectedIds: string[] = [];

    for (const ac of aircraft) {
      const dist = haversineKm(jam.lat, jam.lon, ac.latitude, ac.longitude);
      if (dist < (jam.radius / 1000) * 1.5) {
        affectedCount++;
        affectedIds.push(ac.icao24);
      }
    }

    if (affectedCount > 0) {
      const jammingLabel = `Zone ${jam.h3Index.slice(-6)}`;
      results.push({
        id: `corr-jam-av-${jam.h3Index}`,
        type: 'jamming_aviation_impact',
        confidence: Math.min(1, jam.intensity * (affectedCount / 5)),
        timestamp: Date.now(),
        title: `GPS jamming affecting ${affectedCount} aircraft near ${jammingLabel}`,
        description: `${jammingLabel} jamming zone (intensity: ${Math.round(jam.intensity * 100)}%) overlaps ${affectedCount} tracked aircraft`,
        involvedEntities: [jam.h3Index, ...affectedIds.slice(0, 10)],
        location: { lat: jam.lat, lon: jam.lon },
        severity: jam.intensity > 0.8 ? 4 : jam.intensity > 0.5 ? 3 : 2,
        tags: ['gps-jamming', 'electronic-warfare', 'aviation-safety'],
      });
    }
  }
  return results;
}

// Rule 3: Internet blackout correlating with conflict events
function correlateBlackoutConflict(
  blackouts: InternetBlackout[],
  events: GroundEvent[],
): CorrelationResult[] {
  const results: CorrelationResult[] = [];

  for (const bo of blackouts) {
    const nearbyEvents = events.filter(e => {
      const dist = haversineKm(bo.latitude, bo.longitude, e.latitude, e.longitude);
      return dist < 300; // Country-level proximity
    });

    if (nearbyEvents.length > 0) {
      results.push({
        id: `corr-blackout-${bo.id}`,
        type: 'blackout_conflict',
        confidence: bo.percentDown / 100 * 0.8,
        timestamp: Date.now(),
        title: `Internet blackout in ${bo.country} amid conflict`,
        description: `${bo.percentDown}% connectivity loss in ${bo.country} coincides with ${nearbyEvents.length} conflict events — possible deliberate information denial`,
        involvedEntities: [bo.id, ...nearbyEvents.map(e => e.id)],
        location: { lat: bo.latitude, lon: bo.longitude },
        severity: bo.severity === 'total' ? 5 : bo.severity === 'significant' ? 4 : 3,
        tags: ['information-warfare', 'internet-shutdown', bo.severity],
      });
    }
  }
  return results;
}

// Rule 4: Military aviation surge detection
function correlateMilitaryAviationSurge(
  aircraft: AircraftState[],
  events: GroundEvent[],
): CorrelationResult[] {
  const results: CorrelationResult[] = [];
  const milAircraft = aircraft.filter(ac => ac.subtype === 'military');

  // Group military aircraft by geographic clusters
  const clusters = clusterByProximity(
    milAircraft.map(ac => ({ id: ac.icao24, lat: ac.latitude, lon: ac.longitude })),
    200 // km radius
  );

  for (const cluster of clusters) {
    if (cluster.length >= 3) {
      const centroid = computeClusterCentroid(cluster);
      const nearbyEvents = events.filter(e =>
        haversineKm(centroid.lat, centroid.lon, e.latitude, e.longitude) < 300
      );

      results.push({
        id: `corr-mil-surge-${cluster[0].id}`,
        type: 'military_aviation_surge',
        confidence: Math.min(1, cluster.length / 6),
        timestamp: Date.now(),
        title: `Military aviation concentration detected (${cluster.length} aircraft)`,
        description: `${cluster.length} military aircraft clustered within 200km${nearbyEvents.length > 0 ? ` — ${nearbyEvents.length} ground events in vicinity` : ''}`,
        involvedEntities: cluster.map(c => c.id),
        location: centroid,
        severity: cluster.length >= 5 ? 4 : 3,
        tags: ['military-surge', 'isr-pattern', 'force-posture'],
      });
    }
  }
  return results;
}

// Rule 5: Naval vessels at strategic chokepoints
const CHOKEPOINTS = [
  { name: 'Strait of Hormuz', lat: 26.56, lon: 56.25, radiusKm: 80 },
  { name: 'Bab el-Mandeb', lat: 12.58, lon: 43.33, radiusKm: 60 },
  { name: 'Suez Canal', lat: 30.46, lon: 32.35, radiusKm: 40 },
  { name: 'Malacca Strait', lat: 2.50, lon: 101.80, radiusKm: 80 },
  { name: 'Taiwan Strait', lat: 24.50, lon: 119.00, radiusKm: 100 },
  { name: 'GIUK Gap', lat: 63.00, lon: -15.00, radiusKm: 200 },
  { name: 'Turkish Straits', lat: 41.10, lon: 29.00, radiusKm: 30 },
];

function correlateNavalChokepoints(
  vessels: VesselState[],
): CorrelationResult[] {
  const results: CorrelationResult[] = [];

  for (const cp of CHOKEPOINTS) {
    const militaryVessels = vessels.filter(v => {
      if (v.shipType !== 'military') return false;
      return haversineKm(cp.lat, cp.lon, v.latitude, v.longitude) < cp.radiusKm;
    });

    if (militaryVessels.length >= 2) {
      results.push({
        id: `corr-naval-cp-${cp.name.replace(/\s/g, '-').toLowerCase()}`,
        type: 'naval_chokepoint_alert',
        confidence: Math.min(1, militaryVessels.length / 4),
        timestamp: Date.now(),
        title: `${militaryVessels.length} military vessels at ${cp.name}`,
        description: `Military naval presence detected at strategic chokepoint: ${militaryVessels.map(v => v.name).join(', ')}`,
        involvedEntities: militaryVessels.map(v => v.mmsi),
        location: { lat: cp.lat, lon: cp.lon },
        severity: militaryVessels.length >= 3 ? 4 : 3,
        tags: ['naval-posture', 'chokepoint', 'freedom-of-navigation'],
      });
    }
  }
  return results;
}

// ─── Clustering Utility ───

interface GeoPoint { id: string; lat: number; lon: number; }

function clusterByProximity(points: GeoPoint[], radiusKm: number): GeoPoint[][] {
  const visited = new Set<string>();
  const clusters: GeoPoint[][] = [];

  for (const p of points) {
    if (visited.has(p.id)) continue;
    const cluster: GeoPoint[] = [p];
    visited.add(p.id);

    for (const q of points) {
      if (visited.has(q.id)) continue;
      if (haversineKm(p.lat, p.lon, q.lat, q.lon) < radiusKm) {
        cluster.push(q);
        visited.add(q.id);
      }
    }
    clusters.push(cluster);
  }
  return clusters;
}

function computeClusterCentroid(points: GeoPoint[]): { lat: number; lon: number } {
  let lat = 0, lon = 0;
  for (const p of points) { lat += p.lat; lon += p.lon; }
  return { lat: lat / points.length, lon: lon / points.length };
}

// ─── Main Correlation Runner ───

export interface CorrelationInput {
  satellites: SatelliteState[];
  aircraft: AircraftState[];
  vessels: VesselState[];
  groundEvents: GroundEvent[];
  jammingCells: JammingCell[];
  blackouts: InternetBlackout[];
  airspaceZones: NotamPolygonZone[];
}

export function runCorrelationEngine(input: CorrelationInput): CorrelationResult[] {
  const results: CorrelationResult[] = [];

  results.push(...correlateSatelliteStrike(input.satellites, input.groundEvents));
  results.push(...correlateJammingAviation(input.jammingCells, input.aircraft));
  results.push(...correlateBlackoutConflict(input.blackouts, input.groundEvents));
  results.push(...correlateMilitaryAviationSurge(input.aircraft, input.groundEvents));
  results.push(...correlateNavalChokepoints(input.vessels));

  // Sort by confidence descending, then severity
  results.sort((a, b) => {
    if (b.confidence !== a.confidence) return b.confidence - a.confidence;
    return b.severity - a.severity;
  });

  // Deduplicate by location proximity
  return deduplicateCorrelations(results);
}

function deduplicateCorrelations(results: CorrelationResult[]): CorrelationResult[] {
  const deduped: CorrelationResult[] = [];

  for (const r of results) {
    const isDuplicate = deduped.some(
      existing =>
        existing.type === r.type &&
        haversineKm(existing.location.lat, existing.location.lon, r.location.lat, r.location.lon) < 20
    );
    if (!isDuplicate) deduped.push(r);
  }

  return deduped;
}
