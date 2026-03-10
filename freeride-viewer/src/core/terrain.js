import * as Cesium from 'cesium';
import { getViewer } from './viewer.js';

/**
 * Sample elevation at a single point.
 * Returns height in meters above ellipsoid.
 */
export async function getElevation(longitude, latitude) {
  const viewer = getViewer();
  const terrainProvider = viewer.terrainProvider;

  const positions = [Cesium.Cartographic.fromDegrees(longitude, latitude)];

  const updated = await Cesium.sampleTerrainMostDetailed(terrainProvider, positions);
  return {
    height: updated[0].height,
    cartographic: updated[0],
  };
}

/**
 * Sample a grid of elevations in a bounding box.
 * Returns a 2D array [rows][cols] of heights.
 */
export async function getElevationGrid(west, south, east, north, gridSize) {
  const viewer = getViewer();
  const terrainProvider = viewer.terrainProvider;

  const lonStep = (east - west) / (gridSize - 1);
  const latStep = (north - south) / (gridSize - 1);

  const positions = [];
  for (let i = 0; i < gridSize; i++) {
    for (let j = 0; j < gridSize; j++) {
      const lon = west + j * lonStep;
      const lat = south + i * latStep;
      positions.push(Cesium.Cartographic.fromDegrees(lon, lat));
    }
  }

  const updated = await Cesium.sampleTerrainMostDetailed(terrainProvider, positions);

  // Convert flat array to 2D grid
  const grid = [];
  for (let i = 0; i < gridSize; i++) {
    const row = [];
    for (let j = 0; j < gridSize; j++) {
      row.push(updated[i * gridSize + j].height || 0);
    }
    grid.push(row);
  }

  return grid;
}

/**
 * Sample elevations along a path (array of Cartographic positions).
 * Returns arrays of cumulative distances and heights.
 */
export async function getElevationProfile(cartographicPositions, numSamples = 100) {
  const viewer = getViewer();
  const terrainProvider = viewer.terrainProvider;

  // Interpolate points along the path
  const samples = [];
  const totalSegments = cartographicPositions.length - 1;

  for (let i = 0; i < numSamples; i++) {
    const t = i / (numSamples - 1);
    const segFloat = t * totalSegments;
    const segIndex = Math.min(Math.floor(segFloat), totalSegments - 1);
    const segT = segFloat - segIndex;

    const p0 = cartographicPositions[segIndex];
    const p1 = cartographicPositions[segIndex + 1];

    const lon = Cesium.Math.toDegrees(p0.longitude + (p1.longitude - p0.longitude) * segT);
    const lat = Cesium.Math.toDegrees(p0.latitude + (p1.latitude - p0.latitude) * segT);

    samples.push(Cesium.Cartographic.fromDegrees(lon, lat));
  }

  const updated = await Cesium.sampleTerrainMostDetailed(terrainProvider, samples);

  // Compute cumulative distances
  const distances = [0];
  const heights = [updated[0].height || 0];

  for (let i = 1; i < updated.length; i++) {
    const prev = updated[i - 1];
    const curr = updated[i];

    const geodesic = new Cesium.EllipsoidGeodesic(prev, curr);
    distances.push(distances[i - 1] + geodesic.surfaceDistance);
    heights.push(curr.height || 0);
  }

  return { distances, heights };
}
