import * as Cesium from 'cesium';
import { getViewer } from '../../core/viewer.js';
import { eventBus } from '../../core/event-bus.js';
import { getElevationGrid } from '../../core/terrain.js';
import { computeSlopeHorn, gridSpacingMeters } from '../../utils/geo-math.js';
import { renderSlopeOverlay, clearSlopeOverlay } from './slope-renderer.js';
import { SLOPE_GRID } from '../../config.js';
import { showToast } from '../../ui/toast.js';

let isActive = false;
let debounceTimer = null;
let isComputing = false;

export function initSlopeAnalyzer() {
  eventBus.on('slope:toggle', ({ active }) => {
    if (active) {
      activate();
    } else {
      deactivate();
    }
  });
}

function activate() {
  if (isActive) return;
  isActive = true;

  const viewer = getViewer();
  document.getElementById('slope-legend').classList.remove('hidden');

  // Compute initial slope
  computeSlope();

  // Recompute on camera move (debounced)
  viewer.camera.moveEnd.addEventListener(onCameraMove);

  showToast('Slope analysis enabled. Zoom in for detail.', 'info');
}

function deactivate() {
  if (!isActive) return;
  isActive = false;

  const viewer = getViewer();
  document.getElementById('slope-legend').classList.add('hidden');

  viewer.camera.moveEnd.removeEventListener(onCameraMove);
  clearSlopeOverlay();

  if (debounceTimer) {
    clearTimeout(debounceTimer);
    debounceTimer = null;
  }
}

function onCameraMove() {
  if (debounceTimer) clearTimeout(debounceTimer);
  debounceTimer = setTimeout(() => computeSlope(), SLOPE_GRID.DEBOUNCE_MS);
}

async function computeSlope() {
  if (!isActive || isComputing) return;

  const viewer = getViewer();
  const camera = viewer.camera;

  // Get camera height to determine if we should compute
  const cameraHeight = camera.positionCartographic.height;

  if (cameraHeight > SLOPE_GRID.MAX_ZOOM_HEIGHT) {
    clearSlopeOverlay();
    showToast('Zoom in closer to see slope angles', 'info');
    return;
  }

  // Get visible area from camera
  const rect = viewer.camera.computeViewRectangle();
  if (!rect) return;

  const west = Cesium.Math.toDegrees(rect.west);
  const south = Cesium.Math.toDegrees(rect.south);
  const east = Cesium.Math.toDegrees(rect.east);
  const north = Cesium.Math.toDegrees(rect.north);

  // Determine grid size based on zoom level
  let gridSize;
  if (cameraHeight < 2000) {
    gridSize = 80;  // High detail
  } else if (cameraHeight < 10000) {
    gridSize = 60;  // Medium detail
  } else if (cameraHeight < 30000) {
    gridSize = 40;  // Low detail
  } else {
    gridSize = 25;  // Very low
  }
  gridSize = Math.min(gridSize, SLOPE_GRID.MAX_CELLS);

  isComputing = true;

  try {
    const elevationGrid = await getElevationGrid(west, south, east, north, gridSize);

    if (!isActive) return; // Check if deactivated during computation

    const centerLat = (south + north) / 2;
    const latStep = (north - south) / (gridSize - 1);
    const lonStep = (east - west) / (gridSize - 1);
    const { dx, dy } = gridSpacingMeters(latStep, lonStep, centerLat);

    // Compute slope angles for interior cells
    const slopeData = [];
    for (let i = 1; i < gridSize - 1; i++) {
      for (let j = 1; j < gridSize - 1; j++) {
        const slopeAngle = computeSlopeHorn(elevationGrid, i, j, dx, dy);

        slopeData.push({
          west: west + j * lonStep,
          south: south + i * latStep,
          east: west + (j + 1) * lonStep,
          north: south + (i + 1) * latStep,
          slope: slopeAngle,
        });
      }
    }

    renderSlopeOverlay(slopeData);
    eventBus.emit('slope:computed', { cellCount: slopeData.length });
  } catch (e) {
    console.warn('Slope computation failed:', e);
  } finally {
    isComputing = false;
  }
}
