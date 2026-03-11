import * as Cesium from 'cesium';
import { getViewer } from '../../core/viewer.js';

const routeEntities = new Map();

export function renderRoute(route) {
  const viewer = getViewer();

  const cartesians = route.positions.map(p =>
    Cesium.Cartesian3.fromDegrees(p.longitude, p.latitude, p.elevation || 0)
  );

  const entity = viewer.entities.add({
    id: `route-${route.id}`,
    name: route.name,
    polyline: {
      positions: cartesians,
      width: 4,
      material: new Cesium.ColorMaterialProperty(
        Cesium.Color.fromCssColorString(route.color || '#00AAFF').withAlpha(0.8)
      ),
      clampToGround: true,
    },
  });

  // Add start marker
  const startMarker = viewer.entities.add({
    id: `route-start-${route.id}`,
    position: cartesians[0],
    point: {
      pixelSize: 10,
      color: Cesium.Color.LIME,
      outlineColor: Cesium.Color.WHITE,
      outlineWidth: 2,
      heightReference: Cesium.HeightReference.CLAMP_TO_GROUND,
      disableDepthTestDistance: Number.POSITIVE_INFINITY,
    },
    label: {
      text: 'Start',
      font: '11px sans-serif',
      fillColor: Cesium.Color.LIME,
      outlineColor: Cesium.Color.BLACK,
      outlineWidth: 2,
      style: Cesium.LabelStyle.FILL_AND_OUTLINE,
      pixelOffset: new Cesium.Cartesian2(0, -15),
      heightReference: Cesium.HeightReference.CLAMP_TO_GROUND,
      disableDepthTestDistance: Number.POSITIVE_INFINITY,
    },
  });

  // Add end marker
  const endMarker = viewer.entities.add({
    id: `route-end-${route.id}`,
    position: cartesians[cartesians.length - 1],
    point: {
      pixelSize: 10,
      color: Cesium.Color.RED,
      outlineColor: Cesium.Color.WHITE,
      outlineWidth: 2,
      heightReference: Cesium.HeightReference.CLAMP_TO_GROUND,
      disableDepthTestDistance: Number.POSITIVE_INFINITY,
    },
    label: {
      text: 'End',
      font: '11px sans-serif',
      fillColor: Cesium.Color.RED,
      outlineColor: Cesium.Color.BLACK,
      outlineWidth: 2,
      style: Cesium.LabelStyle.FILL_AND_OUTLINE,
      pixelOffset: new Cesium.Cartesian2(0, -15),
      heightReference: Cesium.HeightReference.CLAMP_TO_GROUND,
      disableDepthTestDistance: Number.POSITIVE_INFINITY,
    },
  });

  routeEntities.set(route.id, [entity, startMarker, endMarker]);
}

export function removeRouteEntity(routeId) {
  const viewer = getViewer();
  const entities = routeEntities.get(routeId);
  if (!entities) return;

  entities.forEach(e => viewer.entities.remove(e));
  routeEntities.delete(routeId);
}

/**
 * Render all saved routes on load.
 */
export function renderAllRoutes(routes) {
  routes.forEach(r => renderRoute(r));
}

export function flyToRoute(route) {
  const viewer = getViewer();
  const cartesians = route.positions.map(p =>
    Cesium.Cartesian3.fromDegrees(p.longitude, p.latitude, p.elevation || 0)
  );
  viewer.camera.flyToBoundingSphere(
    Cesium.BoundingSphere.fromPoints(cartesians),
    { duration: 1.5, offset: new Cesium.HeadingPitchRange(0, Cesium.Math.toRadians(-45), 0) }
  );
}
