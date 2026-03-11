import * as Cesium from 'cesium';
import { getViewer } from '../../core/viewer.js';
import { eventBus } from '../../core/event-bus.js';

const activityEntities = new Map();
let playbackState = null;

/**
 * Render an activity track on the 3D globe.
 */
export function renderActivity(activity) {
  const viewer = getViewer();
  removeActivityEntity(activity.id);

  const cartesians = activity.positions.map(p =>
    Cesium.Cartesian3.fromDegrees(p.longitude, p.latitude, p.elevation || 0)
  );

  if (cartesians.length < 2) return;

  const color = Cesium.Color.fromCssColorString(activity.color).withAlpha(0.9);

  // Main track polyline
  const trackEntity = viewer.entities.add({
    id: `activity-${activity.id}`,
    name: activity.name,
    polyline: {
      positions: cartesians,
      width: 4,
      material: new Cesium.ColorMaterialProperty(color),
      clampToGround: true,
    },
  });

  // Start marker
  const startMarker = viewer.entities.add({
    id: `activity-start-${activity.id}`,
    position: cartesians[0],
    point: {
      pixelSize: 12,
      color: Cesium.Color.LIME,
      outlineColor: Cesium.Color.WHITE,
      outlineWidth: 2,
      heightReference: Cesium.HeightReference.CLAMP_TO_GROUND,
      disableDepthTestDistance: Number.POSITIVE_INFINITY,
    },
    label: {
      text: 'Start',
      font: '12px sans-serif',
      fillColor: Cesium.Color.LIME,
      outlineColor: Cesium.Color.BLACK,
      outlineWidth: 2,
      style: Cesium.LabelStyle.FILL_AND_OUTLINE,
      pixelOffset: new Cesium.Cartesian2(0, -18),
      heightReference: Cesium.HeightReference.CLAMP_TO_GROUND,
      disableDepthTestDistance: Number.POSITIVE_INFINITY,
    },
  });

  // End marker
  const endMarker = viewer.entities.add({
    id: `activity-end-${activity.id}`,
    position: cartesians[cartesians.length - 1],
    point: {
      pixelSize: 12,
      color: Cesium.Color.RED,
      outlineColor: Cesium.Color.WHITE,
      outlineWidth: 2,
      heightReference: Cesium.HeightReference.CLAMP_TO_GROUND,
      disableDepthTestDistance: Number.POSITIVE_INFINITY,
    },
    label: {
      text: 'Finish',
      font: '12px sans-serif',
      fillColor: Cesium.Color.RED,
      outlineColor: Cesium.Color.BLACK,
      outlineWidth: 2,
      style: Cesium.LabelStyle.FILL_AND_OUTLINE,
      pixelOffset: new Cesium.Cartesian2(0, -18),
      heightReference: Cesium.HeightReference.CLAMP_TO_GROUND,
      disableDepthTestDistance: Number.POSITIVE_INFINITY,
    },
  });

  // Activity type badge
  const midIdx = Math.floor(cartesians.length / 2);
  const typeLabels = { paragliding: 'Paragliding', running: 'Running', skiing: 'Skiing', unknown: 'Activity' };
  const typeLabel = viewer.entities.add({
    id: `activity-type-${activity.id}`,
    position: cartesians[midIdx],
    label: {
      text: typeLabels[activity.type] || 'Activity',
      font: 'bold 11px sans-serif',
      fillColor: color,
      outlineColor: Cesium.Color.BLACK,
      outlineWidth: 2,
      style: Cesium.LabelStyle.FILL_AND_OUTLINE,
      pixelOffset: new Cesium.Cartesian2(0, -12),
      heightReference: Cesium.HeightReference.CLAMP_TO_GROUND,
      disableDepthTestDistance: Number.POSITIVE_INFINITY,
      scaleByDistance: new Cesium.NearFarScalar(500, 1.0, 50000, 0.3),
    },
  });

  // Moving dot for playback
  const movingDot = viewer.entities.add({
    id: `activity-dot-${activity.id}`,
    position: cartesians[0],
    point: {
      pixelSize: 14,
      color: Cesium.Color.WHITE,
      outlineColor: color,
      outlineWidth: 3,
      heightReference: Cesium.HeightReference.CLAMP_TO_GROUND,
      disableDepthTestDistance: Number.POSITIVE_INFINITY,
    },
    show: false,
  });

  activityEntities.set(activity.id, {
    entities: [trackEntity, startMarker, endMarker, typeLabel, movingDot],
    cartesians,
    movingDot,
  });
}

/**
 * Remove activity visualization.
 */
export function removeActivityEntity(activityId) {
  const viewer = getViewer();
  const data = activityEntities.get(activityId);
  if (!data) return;

  data.entities.forEach(e => viewer.entities.remove(e));
  activityEntities.delete(activityId);
}

/**
 * Fly camera to activity bounds.
 */
export function flyToActivity(activity) {
  const viewer = getViewer();
  const cartesians = activity.positions.map(p =>
    Cesium.Cartesian3.fromDegrees(p.longitude, p.latitude, p.elevation || 0)
  );
  viewer.camera.flyToBoundingSphere(
    Cesium.BoundingSphere.fromPoints(cartesians),
    { duration: 1.5, offset: new Cesium.HeadingPitchRange(0, Cesium.Math.toRadians(-45), 0) }
  );
}

/**
 * Start/update playback animation.
 */
export function setPlaybackPosition(activityId, progress) {
  const data = activityEntities.get(activityId);
  if (!data) return;

  const { cartesians, movingDot } = data;
  const idx = Math.min(Math.floor(progress * (cartesians.length - 1)), cartesians.length - 1);

  movingDot.show = true;
  movingDot.position = cartesians[idx];
}

export function stopPlayback(activityId) {
  const data = activityEntities.get(activityId);
  if (!data) return;
  data.movingDot.show = false;
}

/**
 * Render all saved activities.
 */
export function renderAllActivities(activities) {
  activities.forEach(a => renderActivity(a));
}
