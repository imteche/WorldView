// Level-of-Detail (LOD) scaling utilities
// Adjusts rendering density based on camera altitude and entity count
// Prevents the globe from choking at low altitudes with 10k+ entities

export interface LODConfig {
  maxVisiblePerLayer: number;
  pointSizeMultiplier: number;
  labelVisibility: boolean;
  trailLength: number;
  updateFrequency: number;  // Frames between updates
}

// Camera altitude thresholds in meters
const ALTITUDE_THRESHOLDS = {
  STREET: 5_000,
  CITY: 50_000,
  REGION: 500_000,
  COUNTRY: 2_000_000,
  CONTINENT: 8_000_000,
  GLOBAL: 20_000_000,
};

export function computeLOD(cameraHeight: number, entityCount: number): LODConfig {
  const densityFactor = entityCount > 20000 ? 0.7 : entityCount > 10000 ? 0.85 : 1;

  // Street level — very few entities visible, full detail
  if (cameraHeight < ALTITUDE_THRESHOLDS.STREET) {
    return {
      maxVisiblePerLayer: Math.round(200 * densityFactor),
      pointSizeMultiplier: 2.0,
      labelVisibility: true,
      trailLength: 100,
      updateFrequency: 1,
    };
  }

  // City level
  if (cameraHeight < ALTITUDE_THRESHOLDS.CITY) {
    return {
      maxVisiblePerLayer: Math.round(500 * densityFactor),
      pointSizeMultiplier: 1.5,
      labelVisibility: true,
      trailLength: 50,
      updateFrequency: 1,
    };
  }

  // Region level
  if (cameraHeight < ALTITUDE_THRESHOLDS.REGION) {
    return {
      maxVisiblePerLayer: Math.round(2000 * densityFactor),
      pointSizeMultiplier: 1.2,
      labelVisibility: true,
      trailLength: 30,
      updateFrequency: 2,
    };
  }

  // Country level
  if (cameraHeight < ALTITUDE_THRESHOLDS.COUNTRY) {
    return {
      maxVisiblePerLayer: Math.round(5000 * densityFactor),
      pointSizeMultiplier: 1.0,
      labelVisibility: true,
      trailLength: 20,
      updateFrequency: 3,
    };
  }

  // Continent level — start dropping labels
  if (cameraHeight < ALTITUDE_THRESHOLDS.CONTINENT) {
    return {
      maxVisiblePerLayer: Math.round(8000 * densityFactor),
      pointSizeMultiplier: 0.8,
      labelVisibility: false,
      trailLength: 10,
      updateFrequency: 5,
    };
  }

  return {
    maxVisiblePerLayer: Math.round(12000 * densityFactor),
    pointSizeMultiplier: 0.6,
    labelVisibility: false,
    trailLength: 5,
    updateFrequency: 10,
  };
}

// Filter entities by viewport bounds (frustum culling approximation)
export function filterByViewport<T extends { latitude: number; longitude: number }>(
  entities: T[],
  cameraCenterLat: number,
  cameraCenterLon: number,
  viewRadiusDeg: number,
  maxCount: number,
): T[] {
  // Quick distance check
  const filtered = entities.filter(e => {
    const dLat = Math.abs(e.latitude - cameraCenterLat);
    const dLon = Math.abs(e.longitude - cameraCenterLon);
    // Handle dateline wrapping
    const adjLon = dLon > 180 ? 360 - dLon : dLon;
    return dLat < viewRadiusDeg && adjLon < viewRadiusDeg;
  });

  // If still too many, sample uniformly
  if (filtered.length > maxCount) {
    const step = filtered.length / maxCount;
    const sampled: T[] = [];
    for (let i = 0; i < maxCount; i++) {
      sampled.push(filtered[Math.floor(i * step)]);
    }
    return sampled;
  }

  return filtered;
}

// Compute view radius in degrees from camera altitude
export function cameraAltToViewRadius(altitudeMeters: number): number {
  // Approximate: at 10km altitude, view ~0.5°; at 10000km, view ~90°
  return Math.min(180, Math.max(0.1, altitudeMeters / 111320 * 0.8));
}

// Performance budgets
export const PERF_BUDGETS = {
  MAX_POINTS_PER_COLLECTION: 10_000,
  MAX_LABELS_VISIBLE: 2_000,
  MAX_POLYLINES: 500,
  MAX_ENTITIES: 500,      // Cesium Entity API limit for performance
  TARGET_FPS: 30,
  FRAME_BUDGET_MS: 16,    // ~60fps
} as const;
