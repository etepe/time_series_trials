import * as Cesium from 'cesium';
import { getViewer } from '../../core/viewer.js';
import { eventBus } from '../../core/event-bus.js';
import { getElevation } from '../../core/terrain.js';
import { addRoute } from './route-manager.js';
import { renderRoute, removeRouteEntity } from './route-renderer.js';
import { showInputModal } from '../../ui/modal.js';
import { showToast } from '../../ui/toast.js';

let handler = null;
let isActive = false;
let routeCount = 0;

// Drawing state
let drawingPositions = [];
let drawingCartesians = [];
let drawingEntity = null;
let vertexEntities = [];
let mousePosition = null;

export function initRouteDrawer() {
  const viewer = getViewer();
  handler = new Cesium.ScreenSpaceEventHandler(viewer.scene.canvas);

  eventBus.on('tool:changed', ({ tool }) => {
    if (tool === 'route') {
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

  // Left click to add vertex
  handler.setInputAction(async (click) => {
    const cartesian = viewer.scene.pickPosition(click.position);
    if (!cartesian) return;

    const cartographic = Cesium.Cartographic.fromCartesian(cartesian);
    const longitude = Cesium.Math.toDegrees(cartographic.longitude);
    const latitude = Cesium.Math.toDegrees(cartographic.latitude);

    let elevation = cartographic.height;
    try {
      const result = await getElevation(longitude, latitude);
      elevation = result.height;
    } catch (e) { /* use picked height */ }

    drawingPositions.push({ longitude, latitude, elevation });
    drawingCartesians.push(cartesian.clone());

    // Add vertex marker
    const vertex = viewer.entities.add({
      position: cartesian,
      point: {
        pixelSize: 8,
        color: Cesium.Color.WHITE,
        outlineColor: Cesium.Color.fromCssColorString('#00AAFF'),
        outlineWidth: 2,
        heightReference: Cesium.HeightReference.CLAMP_TO_GROUND,
        disableDepthTestDistance: Number.POSITIVE_INFINITY,
      },
    });
    vertexEntities.push(vertex);

    // Create/update polyline entity
    if (!drawingEntity && drawingCartesians.length >= 1) {
      drawingEntity = viewer.entities.add({
        polyline: {
          positions: new Cesium.CallbackProperty(() => {
            if (mousePosition && drawingCartesians.length > 0) {
              return [...drawingCartesians, mousePosition];
            }
            return drawingCartesians;
          }, false),
          width: 4,
          material: new Cesium.ColorMaterialProperty(
            Cesium.Color.fromCssColorString('#00AAFF').withAlpha(0.8)
          ),
          clampToGround: true,
        },
      });
    }

    if (drawingPositions.length === 1) {
      showToast('Click to add points. Right-click to finish.', 'info');
    }
  }, Cesium.ScreenSpaceEventType.LEFT_CLICK);

  // Mouse move for rubber-band effect
  handler.setInputAction((movement) => {
    if (drawingCartesians.length === 0) return;
    const cartesian = viewer.scene.pickPosition(movement.endPosition);
    if (cartesian) {
      mousePosition = cartesian;
    }
  }, Cesium.ScreenSpaceEventType.MOUSE_MOVE);

  // Right click to finish
  handler.setInputAction(async () => {
    if (drawingPositions.length < 2) {
      showToast('Need at least 2 points for a route', 'warn');
      return;
    }
    await finishRoute();
  }, Cesium.ScreenSpaceEventType.RIGHT_CLICK);
}

async function finishRoute() {
  routeCount++;
  const defaultName = `Route ${routeCount}`;
  const name = await showInputModal('Name this route', defaultName, 'Enter route name');

  if (name === null) {
    routeCount--;
    clearDrawing();
    return;
  }

  const route = addRoute(name || defaultName, [...drawingPositions]);
  renderRoute(route);

  showToast(
    `${route.name}: ${route.stats.totalDistance}m distance, ${route.stats.verticalDrop}m drop`,
    'success',
    4000
  );

  clearDrawing();
}

function clearDrawing() {
  const viewer = getViewer();

  if (drawingEntity) {
    viewer.entities.remove(drawingEntity);
    drawingEntity = null;
  }

  vertexEntities.forEach(e => viewer.entities.remove(e));
  vertexEntities = [];

  drawingPositions = [];
  drawingCartesians = [];
  mousePosition = null;
}

function deactivate() {
  if (!isActive) return;
  isActive = false;

  const viewer = getViewer();
  viewer.canvas.style.cursor = 'default';

  handler.removeInputAction(Cesium.ScreenSpaceEventType.LEFT_CLICK);
  handler.removeInputAction(Cesium.ScreenSpaceEventType.MOUSE_MOVE);
  handler.removeInputAction(Cesium.ScreenSpaceEventType.RIGHT_CLICK);

  // If there's an unfinished drawing, discard it
  clearDrawing();
}
