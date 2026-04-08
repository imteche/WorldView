// Historical Data Bulk Loader — time-windowed queries for playback reconstruction
// Manages temporal data slicing, caching, and interpolation for 4D replay

import type { AircraftState } from '../types';
import type { GroundEvent } from './mockEvents';
import type { VesselState } from './mockMaritime';
import type { SatelliteState } from './mockSatellites';

// ─── Temporal Data Snapshot ───

export interface TemporalSnapshot<T> {
  timestamp: number;
  data: T[];
}

export interface TimeWindow {
  start: number;   // UTC ms
  end: number;     // UTC ms
}

type TemporalEntity = {
  id?: string;
  icao24?: string;
  mmsi?: string;
  noradId?: string;
  latitude?: number;
  longitude?: number;
  baro_altitude?: number | null;
  heading?: number | null;
};

function getTemporalEntityKey(item: TemporalEntity): string | null {
  const key = item.id ?? item.icao24 ?? item.mmsi ?? item.noradId;
  return key ? String(key) : null;
}

// ─── Time-indexed data store ───

export class TemporalDataStore<T> {
  private snapshots: TemporalSnapshot<T>[] = [];
  private maxSnapshots: number;

  constructor(maxSnapshots = 1000) {
    this.maxSnapshots = maxSnapshots;
  }

  addSnapshot(timestamp: number, data: T[]): void {
    this.snapshots.push({ timestamp, data: [...data] });
    // Keep sorted by time
    this.snapshots.sort((a, b) => a.timestamp - b.timestamp);
    // Evict old snapshots if over limit
    if (this.snapshots.length > this.maxSnapshots) {
      this.snapshots = this.snapshots.slice(-this.maxSnapshots);
    }
  }

  // Get data at exact timestamp (or nearest)
  getAtTime(timestamp: number): T[] | null {
    if (this.snapshots.length === 0) return null;

    // Binary search for nearest snapshot
    let lo = 0, hi = this.snapshots.length - 1;
    while (lo < hi) {
      const mid = (lo + hi) >> 1;
      if (this.snapshots[mid].timestamp < timestamp) lo = mid + 1;
      else hi = mid;
    }

    // Return nearest snapshot
    if (lo > 0) {
      const prevDiff = Math.abs(this.snapshots[lo - 1].timestamp - timestamp);
      const currDiff = Math.abs(this.snapshots[lo].timestamp - timestamp);
      if (prevDiff < currDiff) return this.snapshots[lo - 1].data;
    }
    return this.snapshots[lo].data;
  }

  // Get all snapshots within a time window
  getRange(window: TimeWindow): TemporalSnapshot<T>[] {
    return this.snapshots.filter(
      s => s.timestamp >= window.start && s.timestamp <= window.end
    );
  }

  // Get interpolated state between two snapshots (for smooth playback)
  getInterpolated(timestamp: number): T[] | null {
    if (this.snapshots.length < 2) return this.getAtTime(timestamp);

    // Find bounding snapshots
    let before: TemporalSnapshot<T> | null = null;
    let after: TemporalSnapshot<T> | null = null;

    for (let i = 0; i < this.snapshots.length - 1; i++) {
      if (this.snapshots[i].timestamp <= timestamp && this.snapshots[i + 1].timestamp >= timestamp) {
        before = this.snapshots[i];
        after = this.snapshots[i + 1];
        break;
      }
    }

    if (!before || !after) return this.getAtTime(timestamp);

    // Linear interpolation factor
    const range = after.timestamp - before.timestamp;
    if (range === 0) return before.data;
    const t = (timestamp - before.timestamp) / range;

    return interpolateSnapshots(before.data, after.data, t);
  }

  getTimeRange(): TimeWindow | null {
    if (this.snapshots.length === 0) return null;
    return {
      start: this.snapshots[0].timestamp,
      end: this.snapshots[this.snapshots.length - 1].timestamp,
    };
  }

  get length(): number {
    return this.snapshots.length;
  }

  clear(): void {
    this.snapshots = [];
  }
}

// ─── Interpolation ───

function interpolateSnapshots<T>(before: T[], after: T[], t: number): T[] {
  // For entities with numeric lat/lon, interpolate positions
  const afterMap = new Map<string, TemporalEntity>();
  for (const item of after as TemporalEntity[]) {
    const key = getTemporalEntityKey(item);
    if (key) afterMap.set(key, item);
  }

  return (before as TemporalEntity[]).map((item) => {
    const key = getTemporalEntityKey(item);
    const afterItem = key ? afterMap.get(key) : null;

    if (!afterItem) return item as T;

    const result: TemporalEntity = { ...item };

    // Interpolate position
    if (typeof item.latitude === 'number' && typeof afterItem.latitude === 'number') {
      result.latitude = item.latitude + (afterItem.latitude - item.latitude) * t;
    }
    if (typeof item.longitude === 'number' && typeof afterItem.longitude === 'number') {
      result.longitude = item.longitude + (afterItem.longitude - item.longitude) * t;
    }
    // Interpolate altitude
    if (typeof item.baro_altitude === 'number' && typeof afterItem.baro_altitude === 'number') {
      result.baro_altitude = item.baro_altitude + (afterItem.baro_altitude - item.baro_altitude) * t;
    }
    // Interpolate heading (handle wrap-around)
    if (typeof item.heading === 'number' && typeof afterItem.heading === 'number') {
      let diff = afterItem.heading - item.heading;
      if (diff > 180) diff -= 360;
      if (diff < -180) diff += 360;
      result.heading = (item.heading + diff * t + 360) % 360;
    }

    return result as T;
  });
}

// ─── Historical Data Manager ───

export class HistoricalDataManager {
  aircraftHistory = new TemporalDataStore<AircraftState>(500);
  vesselHistory = new TemporalDataStore<VesselState>(500);
  satelliteHistory = new TemporalDataStore<SatelliteState>(200);
  eventHistory = new TemporalDataStore<GroundEvent>(200);

  private recordInterval: ReturnType<typeof setInterval> | null = null;

  // Start recording current state at regular intervals
  startRecording(
    getAircraft: () => AircraftState[],
    getVessels: () => VesselState[],
    getSatellites: () => SatelliteState[],
    getEvents: () => GroundEvent[],
    intervalMs = 5000,
  ): void {
    this.stopRecording();
    this.recordInterval = setInterval(() => {
      const now = Date.now();
      this.aircraftHistory.addSnapshot(now, getAircraft());
      this.vesselHistory.addSnapshot(now, getVessels());
      this.satelliteHistory.addSnapshot(now, getSatellites());
      this.eventHistory.addSnapshot(now, getEvents());
    }, intervalMs);
  }

  stopRecording(): void {
    if (this.recordInterval) {
      clearInterval(this.recordInterval);
      this.recordInterval = null;
    }
  }

  // Get full state at a specific playback time
  getStateAtTime(timestamp: number) {
    return {
      aircraft: this.aircraftHistory.getInterpolated(timestamp),
      vessels: this.vesselHistory.getInterpolated(timestamp),
      satellites: this.satelliteHistory.getAtTime(timestamp),
      events: this.eventHistory.getAtTime(timestamp),
    };
  }

  getAvailableRange(): TimeWindow | null {
    const ranges = [
      this.aircraftHistory.getTimeRange(),
      this.vesselHistory.getTimeRange(),
    ].filter(Boolean) as TimeWindow[];

    if (ranges.length === 0) return null;

    return {
      start: Math.min(...ranges.map(r => r.start)),
      end: Math.max(...ranges.map(r => r.end)),
    };
  }

  clear(): void {
    this.aircraftHistory.clear();
    this.vesselHistory.clear();
    this.satelliteHistory.clear();
    this.eventHistory.clear();
  }
}

// Singleton instance
export const historicalData = new HistoricalDataManager();
