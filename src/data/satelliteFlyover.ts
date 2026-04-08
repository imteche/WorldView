// Satellite Flyover Detection — predicts when imaging satellites pass over Areas of Interest
// Uses SGP4 propagation from satellite.js to compute future ground tracks

import { getSatellitePositions } from './mockSatellites';
import type { SatelliteState } from './mockSatellites';

export interface AreaOfInterest {
  id: string;
  name: string;
  latitude: number;
  longitude: number;
  radiusKm: number;
  priority: 'critical' | 'high' | 'medium' | 'low';
}

export interface FlyoverPrediction {
  id: string;
  satelliteName: string;
  noradId: string;
  operator: string;
  satType: string;
  aoiId: string;
  aoiName: string;
  closestApproachTime: number;     // UTC ms
  closestDistanceKm: number;
  elevation: number;               // degrees above horizon
  direction: 'ascending' | 'descending';
  imagingCapable: boolean;
}

// ─── Default AOIs — geopolitically significant regions ───

export const defaultAOIs: AreaOfInterest[] = [
  { id: 'aoi-001', name: 'Zaporizhzhia NPP', latitude: 47.51, longitude: 34.58, radiusKm: 20, priority: 'critical' },
  { id: 'aoi-002', name: 'Sevastopol Naval Base', latitude: 44.62, longitude: 33.53, radiusKm: 15, priority: 'critical' },
  { id: 'aoi-003', name: 'Natanz Nuclear Facility', latitude: 33.72, longitude: 51.73, radiusKm: 10, priority: 'critical' },
  { id: 'aoi-004', name: 'Yongbyon Nuclear Complex', latitude: 39.80, longitude: 125.75, radiusKm: 10, priority: 'critical' },
  { id: 'aoi-005', name: 'Taiwan Strait', latitude: 24.50, longitude: 119.00, radiusKm: 100, priority: 'high' },
  { id: 'aoi-006', name: 'Strait of Hormuz', latitude: 26.56, longitude: 56.25, radiusKm: 50, priority: 'high' },
  { id: 'aoi-007', name: 'Bab el-Mandeb Strait', latitude: 12.58, longitude: 43.33, radiusKm: 40, priority: 'high' },
  { id: 'aoi-008', name: 'Suez Canal', latitude: 30.46, longitude: 32.35, radiusKm: 20, priority: 'high' },
  { id: 'aoi-009', name: 'Fiery Cross Reef', latitude: 9.55, longitude: 112.89, radiusKm: 10, priority: 'high' },
  { id: 'aoi-010', name: 'Gaza', latitude: 31.35, longitude: 34.31, radiusKm: 20, priority: 'critical' },
  { id: 'aoi-011', name: 'Khmeimim Airbase', latitude: 35.41, longitude: 35.95, radiusKm: 15, priority: 'medium' },
  { id: 'aoi-012', name: 'Kaliningrad', latitude: 54.70, longitude: 20.50, radiusKm: 30, priority: 'medium' },
];

// ─── Haversine distance ───

function haversineKm(lat1: number, lon1: number, lat2: number, lon2: number): number {
  const R = 6371;
  const dLat = (lat2 - lat1) * Math.PI / 180;
  const dLon = (lon2 - lon1) * Math.PI / 180;
  const a = Math.sin(dLat / 2) ** 2 +
    Math.cos(lat1 * Math.PI / 180) * Math.cos(lat2 * Math.PI / 180) *
    Math.sin(dLon / 2) ** 2;
  return R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
}

// Imaging-capable satellite types
const IMAGING_TYPES = new Set(['imagery', 'sigint']);

// ─── Current Flyover Check ───
// Checks which satellites are currently over which AOIs

export function detectCurrentFlyovers(
  satellites: SatelliteState[],
  aois: AreaOfInterest[] = defaultAOIs,
): FlyoverPrediction[] {
  const predictions: FlyoverPrediction[] = [];

  for (const sat of satellites) {
    for (const aoi of aois) {
      const dist = haversineKm(sat.latitude, sat.longitude, aoi.latitude, aoi.longitude);

      if (dist < aoi.radiusKm + 200) { // Wide margin for near-nadir passes
        // Compute elevation angle (simplified — assumes circular orbit)
        const altKm = sat.altitude;
        const elevRad = Math.atan2(altKm, dist);
        const elevation = elevRad * 180 / Math.PI;

        predictions.push({
          id: `flyover-${sat.noradId}-${aoi.id}-${Date.now()}`,
          satelliteName: sat.name,
          noradId: sat.noradId,
          operator: sat.operator,
          satType: sat.purpose,
          aoiId: aoi.id,
          aoiName: aoi.name,
          closestApproachTime: Date.now(),
          closestDistanceKm: Math.round(dist),
          elevation: Math.round(elevation),
          direction: sat.latitude > aoi.latitude ? 'descending' : 'ascending',
          imagingCapable: IMAGING_TYPES.has(sat.purpose),
        });
      }
    }
  }

  // Sort by distance (closest first)
  predictions.sort((a, b) => a.closestDistanceKm - b.closestDistanceKm);

  return predictions;
}

// ─── Future Flyover Prediction ───
// Propagates satellite positions forward in time to predict upcoming passes

export function predictFlyovers(
  satellites: SatelliteState[],
  aois: AreaOfInterest[] = defaultAOIs,
  hoursAhead: number = 6,
  stepMinutes: number = 2,
): FlyoverPrediction[] {
  const predictions: FlyoverPrediction[] = [];
  const now = Date.now();
  const endTime = now + hoursAhead * 3600000;
  const stepMs = stepMinutes * 60000;
  const trackedSatelliteIds = new Set(satellites.map((sat) => sat.noradId));

  // For each future time step, propagate all satellites
  for (let t = now; t < endTime; t += stepMs) {
    const futurePositions = getSatellitePositions(new Date(t)).filter(
      (sat) => trackedSatelliteIds.size === 0 || trackedSatelliteIds.has(sat.noradId)
    );

    for (const sat of futurePositions) {
      for (const aoi of aois) {
        const dist = haversineKm(sat.latitude, sat.longitude, aoi.latitude, aoi.longitude);

        if (dist < aoi.radiusKm + 100) {
          // Check if we already have a closer prediction for this sat-aoi combo
          const existingIdx = predictions.findIndex(
            p => p.noradId === sat.noradId && p.aoiId === aoi.id
          );

          const altKm = sat.altitude;
          const elevRad = Math.atan2(altKm, dist);
          const elevation = elevRad * 180 / Math.PI;

          const prediction: FlyoverPrediction = {
            id: `flyover-pred-${sat.noradId}-${aoi.id}-${t}`,
            satelliteName: sat.name,
            noradId: sat.noradId,
            operator: sat.operator,
            satType: sat.purpose,
            aoiId: aoi.id,
            aoiName: aoi.name,
            closestApproachTime: t,
            closestDistanceKm: Math.round(dist),
            elevation: Math.round(elevation),
            direction: sat.latitude > aoi.latitude ? 'descending' : 'ascending',
            imagingCapable: IMAGING_TYPES.has(sat.purpose),
          };

          if (existingIdx >= 0) {
            if (dist < predictions[existingIdx].closestDistanceKm) {
              predictions[existingIdx] = prediction;
            }
          } else {
            predictions.push(prediction);
          }
        }
      }
    }
  }

  predictions.sort((a, b) => a.closestApproachTime - b.closestApproachTime);
  return predictions;
}
