// WorldView Core Types

type GeoJsonGeometry = {
  type: string;
  coordinates?: unknown;
  geometries?: GeoJsonGeometry[];
};

export type DataSource = 'adsb' | 'ais' | 'tle' | 'notam' | 'gdelt' | 'acled' | 'manual';
export type EntityType = 'aircraft' | 'vessel' | 'satellite' | 'event' | 'zone';
export type AircraftSubtype = 'commercial' | 'military' | 'cargo' | 'government' | 'general' | 'unknown';
export type VesselSubtype = 'tanker' | 'cargo' | 'military' | 'fishing' | 'passenger' | 'sar' | 'unknown';
export type SatelliteSubtype = 'imagery' | 'sigint' | 'comms' | 'weather' | 'navigation' | 'unknown';

export interface WorldViewEvent {
  id: string;
  source: DataSource;
  timestamp: number;          // UTC ms
  lat: number;
  lon: number;
  alt?: number;               // meters
  entity_id?: string;         // ICAO24, MMSI, NORAD_ID
  entity_type: EntityType;
  entity_subtype?: string;
  metadata: Record<string, unknown>;
  geometry?: GeoJsonGeometry;
}

export interface AircraftState {
  icao24: string;
  callsign: string;
  origin_country: string;
  longitude: number;
  latitude: number;
  baro_altitude: number | null;
  velocity: number | null;
  heading: number | null;
  vertical_rate: number | null;
  on_ground: boolean;
  subtype: AircraftSubtype;
  last_contact: number;
  nacp?: number;              // Navigation Accuracy Category for Position
}

export interface LayerConfig {
  id: string;
  name: string;
  icon: string;
  visible: boolean;
  color: string;
  entityType: EntityType;
  count: number;
}

export interface PlaybackState {
  currentTime: number;       // UTC ms
  startTime: number;
  endTime: number;
  playbackRate: number;      // 1x, 2x, 5x, 10x, 60x, 900x
  isPlaying: boolean;
  loop: boolean;
}

export interface ViewState {
  selectedEntity: WorldViewEvent | null;
  hoveredEntity: WorldViewEvent | null;
  searchQuery: string;
  panelOpen: boolean;
}

// Re-export layer data types for convenience
export type { SatelliteState } from '../data/mockSatellites';
export type { VesselState } from '../data/mockMaritime';
export type { JammingCell } from '../data/mockJamming';
export type { GroundEvent } from '../data/mockEvents';
export type { AirspaceZone } from '../data/mockAirspace';
export type { NotamPolygonZone } from '../data/notamParser';
export type { InternetBlackout } from '../data/internetBlackouts';
export type { MilitaryBase } from '../data/militaryBases';
export type { CorrelationResult } from '../data/correlationEngine';
export type { FlyoverPrediction } from '../data/satelliteFlyover';

// OpenSky Network API response types
export interface OpenSkyResponse {
  time: number;
  states: OpenSkyStateVector[] | null;
}

export type OpenSkyStateVector = [
  string,        // 0: icao24
  string | null, // 1: callsign
  string,        // 2: origin_country
  number | null, // 3: time_position
  number,        // 4: last_contact
  number | null, // 5: longitude
  number | null, // 6: latitude
  number | null, // 7: baro_altitude
  boolean,       // 8: on_ground
  number | null, // 9: velocity
  number | null, // 10: true_track (heading)
  number | null, // 11: vertical_rate
  number[] | null, // 12: sensors
  number | null, // 13: geo_altitude
  string | null, // 14: squawk
  boolean,       // 15: spi
  number,        // 16: position_source
  number | null, // 17: category
];
