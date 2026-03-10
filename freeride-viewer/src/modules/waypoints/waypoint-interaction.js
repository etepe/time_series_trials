import * as Cesium from 'cesium';
import { getViewer } from '../../core/viewer.js';
import { eventBus } from '../../core/event-bus.js';
import { getElevation } from '../../core/terrain.js';
import { addWaypoint } from './waypoint-manager.js';
import { showInputModal } from '../../ui/modal.js';
import { showToast } from '../../ui/toast.js';

let handler = null;
let isActive = false;
let waypointCount = 0;

export function initWaypointInteraction() {
  const viewer = getViewer();
  handler = new Cesium.ScreenSpaceEventHandler(viewer.scene.canvas);

  eventBus.on('tool:changed', ({ tool }) => {
    if (tool === 'waypoint') {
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
  viewer.canvas.style.cursor = 'crosshair';

  handler.setInputAction(async (click) => {
    const cartesian = viewer.scene.pickPosition(click.position);
    if (!cartesian) {
      showToast('Could not pick position on terrain', 'warn');
      return;
    }

    const cartographic = Cesium.Cartographic.fromCartesian(cartesian);
    const longitude = Cesium.Math.toDegrees(cartographic.longitude);
    const latitude = Cesium.Math.toDegrees(cartographic.latitude);

    // Get accurate elevation from terrain
    let elevation = cartographic.height;
    try {
      const result = await getElevation(longitude, latitude);
      elevation = result.height;
    } catch (e) {
      // Use picked height as fallback
    }

    waypointCount++;
    const defaultName = `Waypoint ${waypointCount}`;

    const name = await showInputModal('Name this waypoint', defaultName, 'Enter waypoint name');
    if (name === null) {
      waypointCount--;
      return; // User cancelled
    }

    addWaypoint(name || defaultName, longitude, latitude, elevation);
    showToast(`${name || defaultName} placed at ${Math.round(elevation)}m`, 'success');
  }, Cesium.ScreenSpaceEventType.LEFT_CLICK);
}

function deactivate() {
  if (!isActive) return;
  isActive = false;

  const viewer = getViewer();
  viewer.canvas.style.cursor = 'default';

  handler.removeInputAction(Cesium.ScreenSpaceEventType.LEFT_CLICK);
}
