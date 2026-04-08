import { create } from 'zustand';
import type { AircraftState, LayerConfig, PlaybackState, WorldViewEvent } from '../types';
import type { SatelliteState } from '../data/mockSatellites';
import type { VesselState } from '../data/mockMaritime';
import type { JammingCell } from '../data/mockJamming';
import type { GroundEvent } from '../data/mockEvents';
import type { AirspaceZone } from '../data/mockAirspace';
import type { InternetBlackout } from '../data/internetBlackouts';
import type { MilitaryBase } from '../data/militaryBases';
import type { CorrelationResult } from '../data/correlationEngine';
import type { FlyoverPrediction } from '../data/satelliteFlyover';

interface WorldViewStore {
  // Aircraft state
  aircraft: Map<string, AircraftState>;
  setAircraft: (aircraft: Map<string, AircraftState>) => void;

  // Satellite state
  satellites: SatelliteState[];
  setSatellites: (sats: SatelliteState[]) => void;

  // Maritime state
  vessels: VesselState[];
  setVessels: (vessels: VesselState[]) => void;

  // GPS Jamming
  jammingCells: JammingCell[];
  setJammingCells: (cells: JammingCell[]) => void;

  // Ground events
  groundEvents: GroundEvent[];
  setGroundEvents: (events: GroundEvent[]) => void;

  // Airspace zones
  airspaceZones: AirspaceZone[];
  setAirspaceZones: (zones: AirspaceZone[]) => void;

  // Internet blackouts (Phase 3)
  blackouts: InternetBlackout[];
  setBlackouts: (blackouts: InternetBlackout[]) => void;

  // Military bases (Phase 3)
  militaryBases: MilitaryBase[];
  setMilitaryBases: (bases: MilitaryBase[]) => void;

  // Correlation results (Phase 3)
  correlations: CorrelationResult[];
  setCorrelations: (results: CorrelationResult[]) => void;

  // Flyover predictions (Phase 3)
  flyoverPredictions: FlyoverPrediction[];
  setFlyoverPredictions: (predictions: FlyoverPrediction[]) => void;

  // Events (generic WorldViewEvent)
  events: WorldViewEvent[];
  addEvents: (events: WorldViewEvent[]) => void;
  clearEvents: () => void;

  // Layers
  layers: LayerConfig[];
  toggleLayer: (id: string) => void;
  setLayerCount: (id: string, count: number) => void;

  // Playback
  playback: PlaybackState;
  setPlayback: (update: Partial<PlaybackState>) => void;
  togglePlayback: () => void;
  setPlaybackRate: (rate: number) => void;

  // UI state
  selectedEntity: WorldViewEvent | null;
  selectEntity: (entity: WorldViewEvent | null) => void;
  hoveredEntity: WorldViewEvent | null;
  setHoveredEntity: (entity: WorldViewEvent | null) => void;
  panelOpen: boolean;
  setPanelOpen: (open: boolean) => void;
  layerPanelOpen: boolean;
  setLayerPanelOpen: (open: boolean) => void;

  // Base map
  activeBaseMap: string;
  setActiveBaseMap: (id: string) => void;

  // Data loading
  isLoading: boolean;
  setIsLoading: (loading: boolean) => void;
  dataSource: 'live' | 'mock';
  setDataSource: (source: 'live' | 'mock') => void;
  lastUpdate: number | null;
  setLastUpdate: (time: number) => void;
}

const now = Date.now();
const ONE_HOUR = 3600000;

const DEFAULT_LAYERS: LayerConfig[] = [
  { id: 'commercial-aviation', name: 'Commercial Aviation', icon: '✈', visible: true, color: '#94a3b8', entityType: 'aircraft', count: 0 },
  { id: 'military-aviation', name: 'Military Aviation', icon: '🔶', visible: true, color: '#fbbf24', entityType: 'aircraft', count: 0 },
  { id: 'cargo-aviation', name: 'Cargo Aviation', icon: '📦', visible: true, color: '#22c55e', entityType: 'aircraft', count: 0 },
  { id: 'satellites', name: 'Satellites', icon: '🛰', visible: true, color: '#3b82f6', entityType: 'satellite', count: 0 },
  { id: 'maritime', name: 'Maritime Vessels', icon: '🚢', visible: true, color: '#06b6d4', entityType: 'vessel', count: 0 },
  { id: 'gps-jamming', name: 'GPS Jamming', icon: '📡', visible: true, color: '#ef4444', entityType: 'zone', count: 0 },
  { id: 'events', name: 'Ground Events', icon: '💥', visible: true, color: '#f59e0b', entityType: 'event', count: 0 },
  { id: 'airspace', name: 'Airspace Closures', icon: '🚫', visible: true, color: '#ef4444', entityType: 'zone', count: 0 },
  { id: 'military-bases', name: 'Military Bases', icon: '🏴', visible: true, color: '#a78bfa', entityType: 'zone', count: 0 },
  { id: 'internet-blackouts', name: 'Internet Blackouts', icon: '🔴', visible: false, color: '#ef4444', entityType: 'zone', count: 0 },
  { id: 'correlations', name: 'Intel Correlations', icon: '🔗', visible: true, color: '#f472b6', entityType: 'event', count: 0 },
  { id: '3d-buildings', name: '3D Buildings (OSM)', icon: '🏢', visible: false, color: '#64748b', entityType: 'zone', count: 0 },
];

export const useWorldViewStore = create<WorldViewStore>((set) => ({
  // Aircraft
  aircraft: new Map(),
  setAircraft: (aircraft) => set({ aircraft }),

  // Satellites
  satellites: [],
  setSatellites: (satellites) => set({ satellites }),

  // Maritime
  vessels: [],
  setVessels: (vessels) => set({ vessels }),

  // Jamming
  jammingCells: [],
  setJammingCells: (jammingCells) => set({ jammingCells }),

  // Ground events
  groundEvents: [],
  setGroundEvents: (groundEvents) => set({ groundEvents }),

  // Airspace
  airspaceZones: [],
  setAirspaceZones: (airspaceZones) => set({ airspaceZones }),

  // Internet blackouts
  blackouts: [],
  setBlackouts: (blackouts) => set({ blackouts }),

  // Military bases
  militaryBases: [],
  setMilitaryBases: (militaryBases) => set({ militaryBases }),

  // Correlations
  correlations: [],
  setCorrelations: (correlations) => set({ correlations }),

  // Flyover predictions
  flyoverPredictions: [],
  setFlyoverPredictions: (flyoverPredictions) => set({ flyoverPredictions }),

  // Events
  events: [],
  addEvents: (newEvents) => set((state) => ({ events: [...state.events, ...newEvents] })),
  clearEvents: () => set({ events: [] }),

  // Layers
  layers: DEFAULT_LAYERS,
  toggleLayer: (id) => set((state) => ({
    layers: state.layers.map((l) => l.id === id ? { ...l, visible: !l.visible } : l),
  })),
  setLayerCount: (id, count) => set((state) => ({
    layers: state.layers.map((l) => l.id === id ? { ...l, count } : l),
  })),

  // Playback
  playback: {
    currentTime: now,
    startTime: now - ONE_HOUR,
    endTime: now,
    playbackRate: 1,
    isPlaying: true,
    loop: false,
  },
  setPlayback: (update) => set((state) => ({
    playback: { ...state.playback, ...update },
  })),
  togglePlayback: () => set((state) => ({
    playback: { ...state.playback, isPlaying: !state.playback.isPlaying },
  })),
  setPlaybackRate: (rate) => set((state) => ({
    playback: { ...state.playback, playbackRate: rate },
  })),

  // UI
  selectedEntity: null,
  selectEntity: (entity) => set({ selectedEntity: entity, panelOpen: !!entity }),
  hoveredEntity: null,
  setHoveredEntity: (entity) => set({ hoveredEntity: entity }),
  panelOpen: false,
  setPanelOpen: (open) => set({ panelOpen: open }),
  layerPanelOpen: true,
  setLayerPanelOpen: (open) => set({ layerPanelOpen: open }),

  // Base map
  activeBaseMap: 'stadia-dark',
  setActiveBaseMap: (id) => set({ activeBaseMap: id }),

  // Data loading
  isLoading: false,
  setIsLoading: (loading) => set({ isLoading: loading }),
  dataSource: 'live',
  setDataSource: (source) => set({ dataSource: source }),
  lastUpdate: null,
  setLastUpdate: (time) => set({ lastUpdate: time }),
}));
