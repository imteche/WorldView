import { useEffect, useRef, useCallback } from 'react';
import * as Cesium from 'cesium';
import 'cesium/Build/Cesium/Widgets/widgets.css';
import { useWorldViewStore } from '../store';
import type { AircraftState } from '../types';
import { ZONE_COLORS } from '../data/mockAirspace';
import { BASE_OPERATOR_COLORS } from '../data/militaryBases';
import { BLACKOUT_STYLES } from '../data/internetBlackouts';
import { computeLOD, type LODConfig } from '../utils/lod';
import { createAircraftIcon, createVesselIcon, createSatelliteIcon } from '../utils/entityIcons';

// ─── Cesium Ion Configuration ───
// Your Ion asset IDs
export const ION_ASSETS = {
  // Imagery
  BING_AERIAL: 2,               // Bing Maps Aerial
  BING_AERIAL_LABELS: 3,        // Bing Maps Aerial with Labels
  BING_ROAD: 4,                 // Bing Maps Road
  GOOGLE_2D_A: 3830186,         // Google Maps 2D (variant A)
  GOOGLE_2D_B: 3830185,         // Google Maps 2D (variant B)
  GOOGLE_2D_C: 3830184,         // Google Maps 2D (variant C)
  ION_IMAGERY_D: 3830183,       // Additional imagery asset
  ION_IMAGERY_E: 3830182,       // Additional imagery asset
  // 3D Tilesets
  GOOGLE_3D_TILES: 2275207,     // Google Photorealistic 3D Tiles
  OSM_BUILDINGS: 96188,         // Cesium OSM Buildings
  // Terrain
  CESIUM_WORLD_TERRAIN: 1,      // Cesium World Terrain
} as const;

// ─── Color Maps ───

const AIRCRAFT_COLORS: Record<string, Cesium.Color> = {
  commercial: Cesium.Color.fromCssColorString('#94a3b8'),
  military: Cesium.Color.fromCssColorString('#fbbf24'),
  cargo: Cesium.Color.fromCssColorString('#22c55e'),
  government: Cesium.Color.fromCssColorString('#a78bfa'),
  general: Cesium.Color.fromCssColorString('#6b7280'),
  unknown: Cesium.Color.fromCssColorString('#ef4444'),
};

const SAT_COUNTRY_COLORS: Record<string, Cesium.Color> = {
  US: Cesium.Color.fromCssColorString('#3b82f6'),
  CN: Cesium.Color.fromCssColorString('#ef4444'),
  RU: Cesium.Color.fromCssColorString('#f97316'),
  EU: Cesium.Color.fromCssColorString('#06b6d4'),
};
const SAT_DEFAULT_COLOR = Cesium.Color.fromCssColorString('#e5e7eb');

const VESSEL_COLORS: Record<string, Cesium.Color> = {
  tanker: Cesium.Color.fromCssColorString('#f97316'),
  cargo: Cesium.Color.fromCssColorString('#22c55e'),
  military: Cesium.Color.fromCssColorString('#ef4444'),
  fishing: Cesium.Color.fromCssColorString('#06b6d4'),
  passenger: Cesium.Color.fromCssColorString('#a78bfa'),
  sar: Cesium.Color.fromCssColorString('#fbbf24'),
  unknown: Cesium.Color.fromCssColorString('#6b7280'),
};

const EVENT_COLORS: Record<string, Cesium.Color> = {
  strike: Cesium.Color.fromCssColorString('#ef4444'),
  clash: Cesium.Color.fromCssColorString('#f97316'),
  explosion: Cesium.Color.fromCssColorString('#dc2626'),
  military_movement: Cesium.Color.fromCssColorString('#f59e0b'),
  naval_incident: Cesium.Color.fromCssColorString('#06b6d4'),
  protest: Cesium.Color.fromCssColorString('#a855f7'),
  cyber: Cesium.Color.fromCssColorString('#10b981'),
  humanitarian: Cesium.Color.fromCssColorString('#3b82f6'),
};

// ─── Types for internal entity tracking ───

type BillboardOrPointPrimitive = Cesium.Billboard | Cesium.PointPrimitive;

interface TrackedPrimitive<TPoint extends BillboardOrPointPrimitive> {
  point: TPoint;
  label: Cesium.Label;
  trail?: Cesium.Polyline;
}

type BillboardTrackedPrimitive = TrackedPrimitive<Cesium.Billboard>;
type PointTrackedPrimitive = TrackedPrimitive<Cesium.PointPrimitive>;

export default function Globe() {
  const containerRef = useRef<HTMLDivElement>(null);
  const viewerRef = useRef<Cesium.Viewer | null>(null);

  // Primitive collections — separate per layer type for perf
  const acPointsRef = useRef<Cesium.BillboardCollection | null>(null);
  const acLabelsRef = useRef<Cesium.LabelCollection | null>(null);
  const acTrailsRef = useRef<Cesium.PolylineCollection | null>(null);
  const acMapRef = useRef<Map<string, BillboardTrackedPrimitive & { data: AircraftState }>>(new Map());
  const acTrailDataRef = useRef<Map<string, Cesium.Cartesian3[]>>(new Map());

  const satPointsRef = useRef<Cesium.BillboardCollection | null>(null);
  const satLabelsRef = useRef<Cesium.LabelCollection | null>(null);
  const satOrbitsRef = useRef<Cesium.PolylineCollection | null>(null);
  const satMapRef = useRef<Map<string, BillboardTrackedPrimitive>>(new Map());

  const vesselPointsRef = useRef<Cesium.BillboardCollection | null>(null);
  const vesselLabelsRef = useRef<Cesium.LabelCollection | null>(null);
  const vesselMapRef = useRef<Map<string, BillboardTrackedPrimitive>>(new Map());

  const eventPointsRef = useRef<Cesium.PointPrimitiveCollection | null>(null);
  const eventLabelsRef = useRef<Cesium.LabelCollection | null>(null);
  const eventMapRef = useRef<Map<string, PointTrackedPrimitive>>(new Map());

  // Military bases
  const basePointsRef = useRef<Cesium.PointPrimitiveCollection | null>(null);
  const baseLabelsRef = useRef<Cesium.LabelCollection | null>(null);
  const baseMapRef = useRef<Map<string, PointTrackedPrimitive>>(new Map());

  // Internet blackouts
  const blackoutEntitiesRef = useRef<Map<string, Cesium.Entity>>(new Map());

  // Correlation markers
  const corrPointsRef = useRef<Cesium.PointPrimitiveCollection | null>(null);
  const corrLabelsRef = useRef<Cesium.LabelCollection | null>(null);
  const corrMapRef = useRef<Map<string, PointTrackedPrimitive>>(new Map());

  // Entities for zones/polygons (use Entity API for these — lower count, need polygon support)
  const zoneEntitiesRef = useRef<Map<string, Cesium.Entity>>(new Map());
  const jammingEntitiesRef = useRef<Map<string, Cesium.Entity>>(new Map());

  // LOD state — updated on camera change
  const lodRef = useRef<LODConfig>({
    maxVisiblePerLayer: 10000,
    pointSizeMultiplier: 1.0,
    labelVisibility: true,
    trailLength: 50,
    updateFrequency: 1,
  });

  // Refs for Ion-loaded assets
  const buildingsTilesetRef = useRef<Cesium.Cesium3DTileset | null>(null);

  // Store subscriptions
  const aircraft = useWorldViewStore((s) => s.aircraft);
  const satellites = useWorldViewStore((s) => s.satellites);
  const vessels = useWorldViewStore((s) => s.vessels);
  const jammingCells = useWorldViewStore((s) => s.jammingCells);
  const groundEvents = useWorldViewStore((s) => s.groundEvents);
  const airspaceZones = useWorldViewStore((s) => s.airspaceZones);
  const militaryBases = useWorldViewStore((s) => s.militaryBases);
  const blackouts = useWorldViewStore((s) => s.blackouts);
  const correlations = useWorldViewStore((s) => s.correlations);
  const layers = useWorldViewStore((s) => s.layers);
  const selectEntity = useWorldViewStore((s) => s.selectEntity);
  const activeBaseMap = useWorldViewStore((s) => s.activeBaseMap);

  const isLayerVisible = useCallback((id: string) => {
    return layers.find((l) => l.id === id)?.visible ?? false;
  }, [layers]);

  // ─── Initialize Cesium ───
  useEffect(() => {
    if (!containerRef.current || viewerRef.current) return;

    // Set Ion token from env or fallback
    const ionToken = import.meta.env.VITE_CESIUM_ION_TOKEN
      || 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJqdGkiOiJhZGJiYzU3Zi0zZTUxLTQwYjAtYmZjMC0yYWMwZDA3MjgwMTEiLCJpZCI6NDEzMzIzLCJpYXQiOjE3NzUyMTk0NjB9.shRLlccZOTjuuyUKJ-KwvmuE4DJQE0f9GqMx7bVVc1A';
    Cesium.Ion.defaultAccessToken = ionToken;

    const viewer = new Cesium.Viewer(containerRef.current, {
      baseLayerPicker: false, geocoder: false, homeButton: false,
      sceneModePicker: false, selectionIndicator: false, navigationHelpButton: false,
      animation: false, timeline: false, fullscreenButton: false, vrButton: false,
      infoBox: false,
      creditContainer: document.createElement('div'),
      requestRenderMode: false,
      msaaSamples: 4,
      // Default: CartoDB dark tiles (free, no API key needed)
      baseLayer: new Cesium.ImageryLayer(
        new Cesium.UrlTemplateImageryProvider({
          url: 'https://basemaps.cartocdn.com/dark_all/{z}/{x}/{y}.png',
          maximumLevel: 18,
          credit: new Cesium.Credit('CartoDB, OpenStreetMap contributors'),
        })
      ),
    });

    // Dark theme
    viewer.scene.backgroundColor = Cesium.Color.fromCssColorString('#0a0e17');
    viewer.scene.globe.baseColor = Cesium.Color.fromCssColorString('#111827');
    viewer.scene.globe.showGroundAtmosphere = false;
    if (viewer.scene.skyAtmosphere) viewer.scene.skyAtmosphere.show = false;
    if (viewer.scene.sun) viewer.scene.sun.show = false;
    if (viewer.scene.moon) viewer.scene.moon.show = false;
    viewer.scene.fog.enabled = false;
    viewer.scene.globe.enableLighting = false;
    viewer.scene.globe.tileCacheSize = 1000;
    viewer.scene.postProcessStages.fxaa.enabled = true;

    // ─── Cesium World Terrain (Ion Asset 1) ───
    viewer.scene.setTerrain(
      new Cesium.Terrain(
        Cesium.CesiumTerrainProvider.fromIonAssetId(ION_ASSETS.CESIUM_WORLD_TERRAIN),
      ),
    );

    // ─── OSM Buildings 3D Tiles (loaded async, toggled via layer panel) ───
    (async () => {
      try {
        const tileset = await Cesium.Cesium3DTileset.fromIonAssetId(ION_ASSETS.OSM_BUILDINGS);
        tileset.show = false; // Off by default — user toggles via layer panel
        // Style: dark translucent buildings for the OSINT aesthetic
        tileset.style = new Cesium.Cesium3DTileStyle({
          color: "color('rgba(100, 120, 150, 0.6)')",
        });
        viewer.scene.primitives.add(tileset);
        buildingsTilesetRef.current = tileset;
      } catch (err) {
        console.warn('Failed to load OSM Buildings 3D tileset:', err);
      }
    })();

    // Create primitive collections — aircraft
    const acPoints = new Cesium.BillboardCollection();
    const acLabels = new Cesium.LabelCollection();
    const acTrails = new Cesium.PolylineCollection();
    viewer.scene.primitives.add(acTrails);
    viewer.scene.primitives.add(acPoints);
    viewer.scene.primitives.add(acLabels);
    acPointsRef.current = acPoints;
    acLabelsRef.current = acLabels;
    acTrailsRef.current = acTrails;

    // Satellites
    const satOrbits = new Cesium.PolylineCollection();
    const satPoints = new Cesium.BillboardCollection();
    const satLabels = new Cesium.LabelCollection();
    viewer.scene.primitives.add(satOrbits);
    viewer.scene.primitives.add(satPoints);
    viewer.scene.primitives.add(satLabels);
    satPointsRef.current = satPoints;
    satLabelsRef.current = satLabels;
    satOrbitsRef.current = satOrbits;

    // Vessels
    const vesselPoints = new Cesium.BillboardCollection();
    const vesselLabels = new Cesium.LabelCollection();
    viewer.scene.primitives.add(vesselPoints);
    viewer.scene.primitives.add(vesselLabels);
    vesselPointsRef.current = vesselPoints;
    vesselLabelsRef.current = vesselLabels;

    // Events
    const eventPoints = new Cesium.PointPrimitiveCollection();
    const eventLabels = new Cesium.LabelCollection();
    viewer.scene.primitives.add(eventPoints);
    viewer.scene.primitives.add(eventLabels);
    eventPointsRef.current = eventPoints;
    eventLabelsRef.current = eventLabels;

    // Military bases
    const basePoints = new Cesium.PointPrimitiveCollection();
    const baseLabels = new Cesium.LabelCollection();
    viewer.scene.primitives.add(basePoints);
    viewer.scene.primitives.add(baseLabels);
    basePointsRef.current = basePoints;
    baseLabelsRef.current = baseLabels;

    // Correlation markers
    const corrPoints = new Cesium.PointPrimitiveCollection();
    const corrLabels = new Cesium.LabelCollection();
    viewer.scene.primitives.add(corrPoints);
    viewer.scene.primitives.add(corrLabels);
    corrPointsRef.current = corrPoints;
    corrLabelsRef.current = corrLabels;

    viewerRef.current = viewer;

    // Initial camera
    viewer.camera.setView({
      destination: Cesium.Cartesian3.fromDegrees(25, 35, 12000000),
      orientation: { heading: 0, pitch: Cesium.Math.toRadians(-90), roll: 0 },
    });

    // LOD — adjust rendering detail based on camera altitude
    viewer.camera.changed.addEventListener(() => {
      const cartographic = viewer.camera.positionCartographic;
      if (cartographic) {
        const altMeters = cartographic.height;
        const entityCount = (acMapRef.current?.size ?? 0) + (satMapRef.current?.size ?? 0) + (vesselMapRef.current?.size ?? 0);
        lodRef.current = computeLOD(altMeters, entityCount);

        // Satellite labels always visible when layer is on (layer effect handles hide); vessel labels follow LOD
        if (satLabelsRef.current) satLabelsRef.current.show = true;
        if (vesselLabelsRef.current) vesselLabelsRef.current.show = lodRef.current.labelVisibility;
      }
    });

    // Click handler — check all primitive collections
    const handler = new Cesium.ScreenSpaceEventHandler(viewer.scene.canvas);
    handler.setInputAction((movement: { position: Cesium.Cartesian2 }) => {
      const picked = viewer.scene.pick(movement.position);
      if (!Cesium.defined(picked) || !picked.primitive) return;

      // Check aircraft
      for (const [, entry] of acMapRef.current) {
        if (entry.point === picked.primitive || entry.label === picked.primitive) {
          const ac = entry.data;
          selectEntity({
            id: ac.icao24, source: 'adsb', timestamp: ac.last_contact * 1000,
            lat: ac.latitude, lon: ac.longitude, alt: ac.baro_altitude ?? undefined,
            entity_id: ac.icao24, entity_type: 'aircraft', entity_subtype: ac.subtype,
            metadata: {
              callsign: ac.callsign, origin_country: ac.origin_country,
              velocity: ac.velocity, heading: ac.heading,
              vertical_rate: ac.vertical_rate, on_ground: ac.on_ground,
            },
          });
          return;
        }
      }

      // Check satellites
      for (const [noradId, entry] of satMapRef.current) {
        if (entry.point === picked.primitive || entry.label === picked.primitive) {
          // Find satellite data from store
          const sat = useWorldViewStore.getState().satellites.find((s) => s.noradId === noradId);
          if (sat) {
            selectEntity({
              id: sat.noradId, source: 'tle', timestamp: Date.now(),
              lat: sat.latitude, lon: sat.longitude, alt: sat.altitude * 1000,
              entity_id: sat.noradId, entity_type: 'satellite', entity_subtype: sat.purpose,
              metadata: {
                name: sat.name, operator: sat.operator, country: sat.country,
                altitude_km: sat.altitude.toFixed(1), velocity_kms: sat.velocity.toFixed(2),
                inclination: sat.inclination.toFixed(1), period_min: sat.period.toFixed(1),
                orbit_type: sat.orbitType,
              },
            });
          }
          return;
        }
      }

      // Check vessels
      for (const [mmsi, entry] of vesselMapRef.current) {
        if (entry.point === picked.primitive || entry.label === picked.primitive) {
          const v = useWorldViewStore.getState().vessels.find((v) => v.mmsi === mmsi);
          if (v) {
            selectEntity({
              id: v.mmsi, source: 'ais', timestamp: Date.now(),
              lat: v.latitude, lon: v.longitude, alt: 0,
              entity_id: v.mmsi, entity_type: 'vessel', entity_subtype: v.shipType,
              metadata: {
                name: v.name, flag: v.flag, speed_kts: v.speed,
                course: v.course, heading: v.heading, destination: v.destination,
                length_m: v.length, draught_m: v.draught, status: v.status,
              },
            });
          }
          return;
        }
      }

      // Check events
      for (const [evtId, entry] of eventMapRef.current) {
        if (entry.point === picked.primitive || entry.label === picked.primitive) {
          const evt = useWorldViewStore.getState().groundEvents.find((e) => e.id === evtId);
          if (evt) {
            selectEntity({
              id: evt.id, source: 'gdelt', timestamp: evt.timestamp,
              lat: evt.latitude, lon: evt.longitude,
              entity_id: evt.id, entity_type: 'event', entity_subtype: evt.type,
              metadata: {
                headline: evt.headline, source: evt.source,
                severity: evt.severity, cameo_code: evt.cameoCode,
                country: evt.country, event_type: evt.type,
              },
            });
          }
          return;
        }
      }
    }, Cesium.ScreenSpaceEventType.LEFT_CLICK);

    return () => {
      handler.destroy();
      viewer.destroy();
      viewerRef.current = null;
    };
  }, [selectEntity]);

  // ─── Aircraft Layer ───
  useEffect(() => {
    const points = acPointsRef.current;
    const labels = acLabelsRef.current;
    const trails = acTrailsRef.current;
    if (!points || !labels || !trails) return;

    const showCommercial = isLayerVisible('commercial-aviation');
    const showMilitary = isLayerVisible('military-aviation');
    const showCargo = isLayerVisible('cargo-aviation');

    const isVisible = (subtype: string) => {
      if (subtype === 'military') return showMilitary;
      if (subtype === 'cargo') return showCargo;
      return showCommercial;
    };

    const existing = acMapRef.current;
    const seen = new Set<string>();

    aircraft.forEach((ac, icao24) => {
      seen.add(icao24);
      if (!isVisible(ac.subtype)) {
        if (existing.has(icao24)) {
          const e = existing.get(icao24)!;
          points.remove(e.point); labels.remove(e.label);
          if (e.trail) trails.remove(e.trail);
          existing.delete(icao24); acTrailDataRef.current.delete(icao24);
        }
        return;
      }

      const pos = Cesium.Cartesian3.fromDegrees(ac.longitude, ac.latitude, ac.baro_altitude ?? 0);
      const color = AIRCRAFT_COLORS[ac.subtype] ?? AIRCRAFT_COLORS.unknown;

      let td = acTrailDataRef.current.get(icao24);
      if (!td) { td = []; acTrailDataRef.current.set(icao24, td); }
      td.push(pos);
      if (td.length > 50) td.shift();

      if (existing.has(icao24)) {
        const e = existing.get(icao24)!;
        e.point.position = pos;
        e.point.image = createAircraftIcon(color.toCssColorString(), 32);
        if (ac.heading != null) e.point.rotation = Cesium.Math.toRadians(-ac.heading);
        e.label.position = pos; e.label.text = ac.callsign || ac.icao24;
        e.data = ac;
        if (e.trail && td.length > 1) {
          trails.remove(e.trail);
          e.trail = trails.add({
            positions: [...td], width: ac.subtype === 'military' ? 2 : 1,
            material: Cesium.Material.fromType('Color', { color: color.withAlpha(0.4) }),
          });
        }
      } else {
        const cssColor = color.toCssColorString();
        const icon = createAircraftIcon(cssColor, 32);
        const point = points.add({
          position: pos,
          image: icon,
          scale: ac.subtype === 'military' ? 1.2 : 0.8,
          color: Cesium.Color.WHITE,
          rotation: ac.heading != null ? Cesium.Math.toRadians(-ac.heading) : 0,
          horizontalOrigin: Cesium.HorizontalOrigin.CENTER,
          verticalOrigin: Cesium.VerticalOrigin.CENTER,
          scaleByDistance: new Cesium.NearFarScalar(1e4, 2.0, 1e7, 0.6),
        });
        const label = labels.add({
          position: pos, text: ac.callsign || ac.icao24, font: '11px monospace',
          fillColor: color, outlineColor: Cesium.Color.BLACK, outlineWidth: 2,
          style: Cesium.LabelStyle.FILL_AND_OUTLINE,
          pixelOffset: new Cesium.Cartesian2(12, -4),
          scaleByDistance: new Cesium.NearFarScalar(1e4, 1.0, 8e6, 0.0),
          distanceDisplayCondition: new Cesium.DistanceDisplayCondition(0, 5e6),
        });
        let trail: Cesium.Polyline | undefined;
        if (td.length > 1) {
          trail = trails.add({
            positions: [...td], width: ac.subtype === 'military' ? 2 : 1,
            material: Cesium.Material.fromType('Color', { color: color.withAlpha(0.4) }),
          });
        }
        existing.set(icao24, { point, label, trail, data: ac });
      }
    });

    for (const [id, e] of existing) {
      if (!seen.has(id)) {
        points.remove(e.point); labels.remove(e.label);
        if (e.trail) trails.remove(e.trail);
        existing.delete(id); acTrailDataRef.current.delete(id);
      }
    }
    viewerRef.current?.scene.requestRender();
  }, [aircraft, isLayerVisible]);

  // ─── Satellite Layer ───
  useEffect(() => {
    const points = satPointsRef.current;
    const labels = satLabelsRef.current;
    const orbits = satOrbitsRef.current;
    if (!points || !labels || !orbits) return;

    const show = isLayerVisible('satellites');
    const existing = satMapRef.current;

    if (!show) {
      // Hide all
      for (const [id, e] of existing) {
        points.remove(e.point); labels.remove(e.label);
        if (e.trail) orbits.remove(e.trail);
        existing.delete(id);
      }
      viewerRef.current?.scene.requestRender();
      return;
    }

    const seen = new Set<string>();

    for (const sat of satellites) {
      seen.add(sat.noradId);
      const altMeters = sat.altitude * 1000;
      const pos = Cesium.Cartesian3.fromDegrees(sat.longitude, sat.latitude, altMeters);
      const color = SAT_COUNTRY_COLORS[sat.country] ?? SAT_DEFAULT_COLOR;

      if (existing.has(sat.noradId)) {
        const e = existing.get(sat.noradId)!;
        e.point.position = pos;
        e.label.position = pos;
        e.label.text = `${sat.name} [${sat.purpose.toUpperCase()}]`;
      } else {
        const cssColor = color.toCssColorString();
        const icon = createSatelliteIcon(cssColor, 24);
        const point = points.add({
          position: pos,
          image: icon,
          scale: 1.0,
          color: Cesium.Color.WHITE,
          horizontalOrigin: Cesium.HorizontalOrigin.CENTER,
          verticalOrigin: Cesium.VerticalOrigin.CENTER,
          scaleByDistance: new Cesium.NearFarScalar(1e5, 2.0, 5e7, 0.6),
        });
        const label = labels.add({
          position: pos, text: `${sat.name} [${sat.purpose.toUpperCase()}]`, font: '11px monospace',
          fillColor: color, outlineColor: Cesium.Color.BLACK, outlineWidth: 3,
          style: Cesium.LabelStyle.FILL_AND_OUTLINE,
          pixelOffset: new Cesium.Cartesian2(12, -8),
          scaleByDistance: new Cesium.NearFarScalar(1e5, 1.0, 3e8, 0.2),
          distanceDisplayCondition: new Cesium.DistanceDisplayCondition(0, 3e8),
        });
        existing.set(sat.noradId, { point, label });
      }
    }

    for (const [id, e] of existing) {
      if (!seen.has(id)) {
        points.remove(e.point); labels.remove(e.label);
        if (e.trail) orbits.remove(e.trail);
        existing.delete(id);
      }
    }
    viewerRef.current?.scene.requestRender();
  }, [satellites, isLayerVisible]);

  // ─── Maritime Layer ───
  useEffect(() => {
    const points = vesselPointsRef.current;
    const labels = vesselLabelsRef.current;
    if (!points || !labels) return;

    const show = isLayerVisible('maritime');
    const existing = vesselMapRef.current;

    if (!show) {
      for (const [id, e] of existing) {
        points.remove(e.point); labels.remove(e.label);
        existing.delete(id);
      }
      viewerRef.current?.scene.requestRender();
      return;
    }

    const seen = new Set<string>();

    for (const v of vessels) {
      seen.add(v.mmsi);
      const pos = Cesium.Cartesian3.fromDegrees(v.longitude, v.latitude, 0);
      const color = VESSEL_COLORS[v.shipType] ?? VESSEL_COLORS.unknown;

      if (existing.has(v.mmsi)) {
        const e = existing.get(v.mmsi)!;
        e.point.position = pos;
        e.point.image = createVesselIcon(color.toCssColorString(), 28);
        if (v.heading != null) e.point.rotation = Cesium.Math.toRadians(-v.heading);
        e.label.position = pos;
        e.label.text = v.name;
      } else {
        const cssColor = color.toCssColorString();
        const icon = createVesselIcon(cssColor, 28);
        const point = points.add({
          position: pos,
          image: icon,
          scale: v.shipType === 'military' ? 1.1 : 0.8,
          color: Cesium.Color.WHITE,
          rotation: v.heading != null ? Cesium.Math.toRadians(-v.heading) : 0,
          horizontalOrigin: Cesium.HorizontalOrigin.CENTER,
          verticalOrigin: Cesium.VerticalOrigin.CENTER,
          scaleByDistance: new Cesium.NearFarScalar(1e4, 1.5, 5e6, 0.4),
        });
        const label = labels.add({
          position: pos, text: v.name, font: '10px monospace',
          fillColor: color, outlineColor: Cesium.Color.BLACK, outlineWidth: 2,
          style: Cesium.LabelStyle.FILL_AND_OUTLINE,
          pixelOffset: new Cesium.Cartesian2(10, -6),
          scaleByDistance: new Cesium.NearFarScalar(1e4, 0.8, 3e6, 0.0),
          distanceDisplayCondition: new Cesium.DistanceDisplayCondition(0, 2e6),
        });
        existing.set(v.mmsi, { point, label });
      }
    }

    for (const [id, e] of existing) {
      if (!seen.has(id)) {
        points.remove(e.point); labels.remove(e.label);
        existing.delete(id);
      }
    }
    viewerRef.current?.scene.requestRender();
  }, [vessels, isLayerVisible]);

  // ─── Ground Events Layer ───
  useEffect(() => {
    const points = eventPointsRef.current;
    const labels = eventLabelsRef.current;
    if (!points || !labels) return;

    const show = isLayerVisible('events');
    const existing = eventMapRef.current;

    if (!show) {
      for (const [id, e] of existing) {
        points.remove(e.point); labels.remove(e.label);
        existing.delete(id);
      }
      viewerRef.current?.scene.requestRender();
      return;
    }

    const seen = new Set<string>();

    for (const evt of groundEvents) {
      seen.add(evt.id);
      const pos = Cesium.Cartesian3.fromDegrees(evt.longitude, evt.latitude, 0);
      const color = EVENT_COLORS[evt.type] ?? Cesium.Color.WHITE;
      const size = 6 + evt.severity * 2;

      if (existing.has(evt.id)) {
        const e = existing.get(evt.id)!;
        e.point.position = pos;
        e.point.pixelSize = size;
      } else {
        const point = points.add({
          position: pos, pixelSize: size, color,
          outlineColor: color.withAlpha(0.4), outlineWidth: 3,
          scaleByDistance: new Cesium.NearFarScalar(1e4, 2.0, 1e7, 0.5),
        });
        // Truncate headline for label
        const shortLabel = evt.headline.length > 35 ? evt.headline.substring(0, 35) + '…' : evt.headline;
        const label = labels.add({
          position: pos, text: shortLabel, font: '10px monospace',
          fillColor: color, outlineColor: Cesium.Color.BLACK, outlineWidth: 2,
          style: Cesium.LabelStyle.FILL_AND_OUTLINE,
          pixelOffset: new Cesium.Cartesian2(14, -6),
          scaleByDistance: new Cesium.NearFarScalar(1e4, 0.8, 4e6, 0.0),
          distanceDisplayCondition: new Cesium.DistanceDisplayCondition(0, 3e6),
        });
        existing.set(evt.id, { point, label });
      }
    }

    for (const [id, e] of existing) {
      if (!seen.has(id)) {
        points.remove(e.point); labels.remove(e.label);
        existing.delete(id);
      }
    }
    viewerRef.current?.scene.requestRender();
  }, [groundEvents, isLayerVisible]);

  // ─── GPS Jamming Heatmap Layer ───
  useEffect(() => {
    const viewer = viewerRef.current;
    if (!viewer) return;

    const show = isLayerVisible('gps-jamming');
    const existing = jammingEntitiesRef.current;

    if (!show) {
      for (const [id, entity] of existing) {
        viewer.entities.remove(entity);
        existing.delete(id);
      }
      viewer.scene.requestRender();
      return;
    }

    const seen = new Set<string>();

    for (const cell of jammingCells) {
      seen.add(cell.h3Index);

      if (existing.has(cell.h3Index)) {
        // Update intensity
        const entity = existing.get(cell.h3Index)!;
        if (entity.ellipse) {
          const alpha = Math.min(0.6, cell.intensity * 0.7);
          entity.ellipse.material = new Cesium.ColorMaterialProperty(
            Cesium.Color.fromCssColorString('#ef4444').withAlpha(alpha)
          );
        }
      } else {
        // Create hex cell approximation as ellipse
        const alpha = Math.min(0.6, cell.intensity * 0.7);
        const entity = viewer.entities.add({
          position: Cesium.Cartesian3.fromDegrees(cell.lon, cell.lat),
          ellipse: {
            semiMajorAxis: cell.radius,
            semiMinorAxis: cell.radius,
            material: Cesium.Color.fromCssColorString('#ef4444').withAlpha(alpha),
            outline: true,
            outlineColor: Cesium.Color.fromCssColorString('#ef4444').withAlpha(alpha * 0.8),
            outlineWidth: 1,
            height: 0,
          },
        });
        existing.set(cell.h3Index, entity);
      }
    }

    for (const [id, entity] of existing) {
      if (!seen.has(id)) {
        viewer.entities.remove(entity);
        existing.delete(id);
      }
    }
    viewer.scene.requestRender();
  }, [jammingCells, isLayerVisible]);

  // ─── Airspace Zones Layer (supports both circle and polygon zones) ───
  useEffect(() => {
    const viewer = viewerRef.current;
    if (!viewer) return;

    const show = isLayerVisible('airspace');
    const existing = zoneEntitiesRef.current;

    if (!show) {
      for (const [id, entity] of existing) {
        viewer.entities.remove(entity);
        existing.delete(id);
      }
      viewer.scene.requestRender();
      return;
    }

    const seen = new Set<string>();

    for (const zone of airspaceZones as any[]) {
      seen.add(zone.id);

      if (!existing.has(zone.id)) {
        const colors = ZONE_COLORS[zone.type as keyof typeof ZONE_COLORS] || ZONE_COLORS.temporary;

        // Check if zone has polygon boundary
        if (zone.polygon && Array.isArray(zone.polygon) && zone.polygon.length >= 3) {
          // Render as polygon
          const positions = zone.polygon.flatMap((p: [number, number]) => [p[1], p[0]]);
          const entity = viewer.entities.add({
            polygon: {
              hierarchy: Cesium.Cartesian3.fromDegreesArray(positions),
              material: Cesium.Color.fromCssColorString(colors.fill),
              outline: true,
              outlineColor: Cesium.Color.fromCssColorString(colors.border),
              outlineWidth: 2,
              height: 0,
            },
            position: Cesium.Cartesian3.fromDegrees(zone.center[1], zone.center[0]),
            label: {
              text: zone.name,
              font: '11px monospace',
              fillColor: Cesium.Color.fromCssColorString(colors.border),
              outlineColor: Cesium.Color.BLACK,
              outlineWidth: 2,
              style: Cesium.LabelStyle.FILL_AND_OUTLINE,
              verticalOrigin: Cesium.VerticalOrigin.CENTER,
              horizontalOrigin: Cesium.HorizontalOrigin.CENTER,
              scaleByDistance: new Cesium.NearFarScalar(5e4, 1.0, 1e7, 0.2),
              distanceDisplayCondition: new Cesium.DistanceDisplayCondition(0, 8e6),
            },
          });
          existing.set(zone.id, entity);
        } else {
          // Render as circle (ellipse)
          const entity = viewer.entities.add({
            position: Cesium.Cartesian3.fromDegrees(zone.center[1], zone.center[0]),
            ellipse: {
              semiMajorAxis: zone.radiusKm * 1000,
              semiMinorAxis: zone.radiusKm * 1000,
              material: Cesium.Color.fromCssColorString(colors.fill),
              outline: true,
              outlineColor: Cesium.Color.fromCssColorString(colors.border),
              outlineWidth: 2,
              height: 0,
            },
            label: {
              text: zone.name,
              font: '11px monospace',
              fillColor: Cesium.Color.fromCssColorString(colors.border),
              outlineColor: Cesium.Color.BLACK,
              outlineWidth: 2,
              style: Cesium.LabelStyle.FILL_AND_OUTLINE,
              verticalOrigin: Cesium.VerticalOrigin.CENTER,
              horizontalOrigin: Cesium.HorizontalOrigin.CENTER,
              scaleByDistance: new Cesium.NearFarScalar(5e4, 1.0, 1e7, 0.2),
              distanceDisplayCondition: new Cesium.DistanceDisplayCondition(0, 8e6),
            },
          });
          existing.set(zone.id, entity);
        }
      }
    }

    for (const [id, entity] of existing) {
      if (!seen.has(id)) {
        viewer.entities.remove(entity);
        existing.delete(id);
      }
    }
    viewer.scene.requestRender();
  }, [airspaceZones, isLayerVisible]);

  // ─── Military Bases Layer ───
  useEffect(() => {
    const points = basePointsRef.current;
    const labels = baseLabelsRef.current;
    if (!points || !labels) return;

    const show = isLayerVisible('military-bases');
    const existing = baseMapRef.current;

    if (!show) {
      for (const [id, e] of existing) {
        points.remove(e.point); labels.remove(e.label);
        existing.delete(id);
      }
      viewerRef.current?.scene.requestRender();
      return;
    }

    const seen = new Set<string>();

    for (const base of militaryBases) {
      seen.add(base.id);
      const pos = Cesium.Cartesian3.fromDegrees(base.longitude, base.latitude, 0);
      const opColors = BASE_OPERATOR_COLORS[base.operator] || { fill: '#9ca3af', border: '#d1d5db' };
      const color = Cesium.Color.fromCssColorString(opColors.fill);

      if (existing.has(base.id)) {
        const e = existing.get(base.id)!;
        e.point.position = pos;
        e.label.position = pos;
      } else {
        const point = points.add({
          position: pos, pixelSize: 7, color,
          outlineColor: Cesium.Color.fromCssColorString(opColors.border), outlineWidth: 2,
          scaleByDistance: new Cesium.NearFarScalar(1e4, 1.5, 1e7, 0.3),
        });
        const label = labels.add({
          position: pos, text: base.name, font: '10px monospace',
          fillColor: color, outlineColor: Cesium.Color.BLACK, outlineWidth: 2,
          style: Cesium.LabelStyle.FILL_AND_OUTLINE,
          pixelOffset: new Cesium.Cartesian2(12, -6),
          scaleByDistance: new Cesium.NearFarScalar(1e4, 0.8, 3e6, 0.0),
          distanceDisplayCondition: new Cesium.DistanceDisplayCondition(0, 3e6),
        });
        existing.set(base.id, { point, label });
      }
    }

    for (const [id, e] of existing) {
      if (!seen.has(id)) {
        points.remove(e.point); labels.remove(e.label);
        existing.delete(id);
      }
    }
    viewerRef.current?.scene.requestRender();
  }, [militaryBases, isLayerVisible]);

  // ─── Internet Blackouts Layer ───
  useEffect(() => {
    const viewer = viewerRef.current;
    if (!viewer) return;

    const show = isLayerVisible('internet-blackouts');
    const existing = blackoutEntitiesRef.current;

    if (!show) {
      for (const [id, entity] of existing) {
        viewer.entities.remove(entity);
        existing.delete(id);
      }
      viewer.scene.requestRender();
      return;
    }

    const seen = new Set<string>();

    for (const bo of blackouts) {
      seen.add(bo.id);

      if (!existing.has(bo.id)) {
        const style = BLACKOUT_STYLES[bo.severity];

        if (bo.boundary && bo.boundary.length >= 3) {
          const positions = bo.boundary.flatMap(p => [p[1], p[0]]);
          const entity = viewer.entities.add({
            polygon: {
              hierarchy: Cesium.Cartesian3.fromDegreesArray(positions),
              material: Cesium.Color.fromCssColorString(style.color),
              outline: true,
              outlineColor: Cesium.Color.fromCssColorString(style.border),
              outlineWidth: 2,
              height: 0,
            },
            position: Cesium.Cartesian3.fromDegrees(bo.longitude, bo.latitude),
            label: {
              text: `${bo.country} — ${bo.percentDown}% down`,
              font: '11px monospace',
              fillColor: Cesium.Color.fromCssColorString(style.border),
              outlineColor: Cesium.Color.BLACK,
              outlineWidth: 2,
              style: Cesium.LabelStyle.FILL_AND_OUTLINE,
              verticalOrigin: Cesium.VerticalOrigin.CENTER,
              horizontalOrigin: Cesium.HorizontalOrigin.CENTER,
              scaleByDistance: new Cesium.NearFarScalar(5e4, 1.0, 1e7, 0.2),
              distanceDisplayCondition: new Cesium.DistanceDisplayCondition(0, 8e6),
            },
          });
          existing.set(bo.id, entity);
        } else {
          // Render as circle if no boundary polygon
          const entity = viewer.entities.add({
            position: Cesium.Cartesian3.fromDegrees(bo.longitude, bo.latitude),
            ellipse: {
              semiMajorAxis: 100000,
              semiMinorAxis: 100000,
              material: Cesium.Color.fromCssColorString(style.color),
              outline: true,
              outlineColor: Cesium.Color.fromCssColorString(style.border),
              outlineWidth: 2,
              height: 0,
            },
            label: {
              text: `${bo.country} — ${bo.percentDown}% down`,
              font: '11px monospace',
              fillColor: Cesium.Color.fromCssColorString(style.border),
              outlineColor: Cesium.Color.BLACK,
              outlineWidth: 2,
              style: Cesium.LabelStyle.FILL_AND_OUTLINE,
              verticalOrigin: Cesium.VerticalOrigin.CENTER,
              horizontalOrigin: Cesium.HorizontalOrigin.CENTER,
              scaleByDistance: new Cesium.NearFarScalar(5e4, 1.0, 1e7, 0.2),
              distanceDisplayCondition: new Cesium.DistanceDisplayCondition(0, 6e6),
            },
          });
          existing.set(bo.id, entity);
        }
      }
    }

    for (const [id, entity] of existing) {
      if (!seen.has(id)) {
        viewer.entities.remove(entity);
        existing.delete(id);
      }
    }
    viewer.scene.requestRender();
  }, [blackouts, isLayerVisible]);

  // ─── Correlation Markers Layer ───
  useEffect(() => {
    const points = corrPointsRef.current;
    const labels = corrLabelsRef.current;
    if (!points || !labels) return;

    const show = isLayerVisible('correlations');
    const existing = corrMapRef.current;

    if (!show) {
      for (const [id, e] of existing) {
        points.remove(e.point); labels.remove(e.label);
        existing.delete(id);
      }
      viewerRef.current?.scene.requestRender();
      return;
    }

    const seen = new Set<string>();
    const corrColor = Cesium.Color.fromCssColorString('#f472b6');

    for (const corr of correlations) {
      seen.add(corr.id);
      const pos = Cesium.Cartesian3.fromDegrees(corr.location.lon, corr.location.lat, 0);
      const size = 8 + corr.severity * 2;

      if (existing.has(corr.id)) {
        const e = existing.get(corr.id)!;
        e.point.position = pos;
        e.label.position = pos;
      } else {
        const point = points.add({
          position: pos, pixelSize: size, color: corrColor,
          outlineColor: corrColor.withAlpha(0.4), outlineWidth: 4,
          scaleByDistance: new Cesium.NearFarScalar(1e4, 2.0, 1e7, 0.5),
        });
        const shortTitle = corr.title.length > 40 ? corr.title.substring(0, 40) + '…' : corr.title;
        const label = labels.add({
          position: pos, text: `🔗 ${shortTitle}`, font: '10px monospace',
          fillColor: corrColor, outlineColor: Cesium.Color.BLACK, outlineWidth: 2,
          style: Cesium.LabelStyle.FILL_AND_OUTLINE,
          pixelOffset: new Cesium.Cartesian2(14, -6),
          scaleByDistance: new Cesium.NearFarScalar(1e4, 0.8, 4e6, 0.0),
          distanceDisplayCondition: new Cesium.DistanceDisplayCondition(0, 4e6),
        });
        existing.set(corr.id, { point, label });
      }
    }

    for (const [id, e] of existing) {
      if (!seen.has(id)) {
        points.remove(e.point); labels.remove(e.label);
        existing.delete(id);
      }
    }
    viewerRef.current?.scene.requestRender();
  }, [correlations, isLayerVisible]);

  // ─── OSM Buildings Toggle ───
  useEffect(() => {
    const tileset = buildingsTilesetRef.current;
    if (tileset) {
      tileset.show = isLayerVisible('3d-buildings');
      viewerRef.current?.scene.requestRender();
    }
  }, [isLayerVisible]);

  // ─── Base Map Switching ───
  useEffect(() => {
    const viewer = viewerRef.current;
    if (!viewer || !activeBaseMap) return;

    // Remove existing imagery layers
    viewer.imageryLayers.removeAll();

    const addIonLayer = async (assetId: number) => {
      try {
        const provider = await Cesium.IonImageryProvider.fromAssetId(assetId);
        viewer.imageryLayers.addImageryProvider(provider);
        viewer.scene.requestRender();
      } catch (err) {
        console.warn(`Failed to load Ion imagery asset ${assetId}:`, err);
        // Fallback to dark tiles
        addDarkTiles();
      }
    };

    const addDarkTiles = () => {
      viewer.imageryLayers.addImageryProvider(
        new Cesium.UrlTemplateImageryProvider({
          url: 'https://basemaps.cartocdn.com/dark_all/{z}/{x}/{y}.png',
          maximumLevel: 18,
          credit: new Cesium.Credit('CartoDB, OpenStreetMap contributors'),
        })
      );
      viewer.scene.requestRender();
    };

    switch (activeBaseMap) {
      case 'stadia-dark': addDarkTiles(); break;
      case 'bing-aerial': addIonLayer(ION_ASSETS.BING_AERIAL); break;
      case 'bing-aerial-labels': addIonLayer(ION_ASSETS.BING_AERIAL_LABELS); break;
      case 'bing-road': addIonLayer(ION_ASSETS.BING_ROAD); break;
      case 'google-2d': addIonLayer(ION_ASSETS.GOOGLE_2D_A); break;
      default: addDarkTiles();
    }
  }, [activeBaseMap]);

  return (
    <div
      id="worldview-globe"
      ref={containerRef}
      tabIndex={-1}
      role="img"
      aria-label="3D globe with geospatial intelligence data layers"
      style={{ width: '100%', height: '100%', position: 'absolute', top: 0, left: 0 }}
    />
  );
}
