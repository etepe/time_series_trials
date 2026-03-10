import * as Cesium from 'cesium';

/**
 * Compute geodesic distance between two points in meters.
 */
export function distanceBetween(lon1, lat1, lon2, lat2) {
  const p1 = Cesium.Cartographic.fromDegrees(lon1, lat1);
  const p2 = Cesium.Cartographic.fromDegrees(lon2, lat2);
  const geodesic = new Cesium.EllipsoidGeodesic(p1, p2);
  return geodesic.surfaceDistance;
}

/**
 * Compute slope angle at a grid cell using Horn's method (3x3 Sobel kernel).
 * Returns slope in degrees.
 */
export function computeSlopeHorn(grid, row, col, dx, dy) {
  const h = grid;
  const i = row;
  const j = col;

  // Horn's method / Sobel operator
  const dzdx = (
    (h[i - 1][j + 1] + 2 * h[i][j + 1] + h[i + 1][j + 1]) -
    (h[i - 1][j - 1] + 2 * h[i][j - 1] + h[i + 1][j - 1])
  ) / (8 * dx);

  const dzdy = (
    (h[i + 1][j - 1] + 2 * h[i + 1][j] + h[i + 1][j + 1]) -
    (h[i - 1][j - 1] + 2 * h[i - 1][j] + h[i - 1][j + 1])
  ) / (8 * dy);

  const slopeRad = Math.atan(Math.sqrt(dzdx * dzdx + dzdy * dzdy));
  return slopeRad * (180 / Math.PI);
}

/**
 * Compute grid spacing in meters from lat/lon step sizes.
 */
export function gridSpacingMeters(latStepDeg, lonStepDeg, centerLatDeg) {
  const dy = latStepDeg * 111320;
  const dx = lonStepDeg * 111320 * Math.cos(centerLatDeg * Math.PI / 180);
  return { dx, dy };
}

/**
 * Compute total distance along a series of positions (array of {longitude, latitude} in degrees).
 */
export function totalDistance(positions) {
  let total = 0;
  for (let i = 1; i < positions.length; i++) {
    total += distanceBetween(
      positions[i - 1].longitude, positions[i - 1].latitude,
      positions[i].longitude, positions[i].latitude
    );
  }
  return total;
}

/**
 * Generate a unique ID.
 */
export function generateId(prefix = '') {
  return prefix + Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
}
