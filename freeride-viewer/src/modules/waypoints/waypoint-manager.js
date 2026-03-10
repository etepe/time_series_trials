import * as Cesium from 'cesium';
import { getViewer } from '../../core/viewer.js';
import { eventBus } from '../../core/event-bus.js';
import { generateId } from '../../utils/geo-math.js';
import { save, load } from '../../utils/storage.js';
import { STORAGE_KEYS } from '../../config.js';

const waypoints = new Map();

export function initWaypointManager() {
  // Load persisted waypoints
  const saved = load(STORAGE_KEYS.WAYPOINTS);
  if (saved && Array.isArray(saved)) {
    saved.forEach(wp => addWaypointEntity(wp));
  }
}

export function addWaypoint(name, longitude, latitude, elevation, notes = '') {
  const wp = {
    id: generateId('wp-'),
    name,
    position: { longitude, latitude },
    elevation: Math.round(elevation),
    notes,
    createdAt: new Date().toISOString(),
  };

  addWaypointEntity(wp);
  persist();
  eventBus.emit('waypoint:added', wp);
  return wp;
}

function addWaypointEntity(wp) {
  const viewer = getViewer();

  const entity = viewer.entities.add({
    id: wp.id,
    name: wp.name,
    position: Cesium.Cartesian3.fromDegrees(
      wp.position.longitude,
      wp.position.latitude,
      wp.elevation
    ),
    billboard: {
      image: createPinCanvas(wp.name.charAt(0).toUpperCase()),
      verticalOrigin: Cesium.VerticalOrigin.BOTTOM,
      scale: 1.0,
      heightReference: Cesium.HeightReference.CLAMP_TO_GROUND,
      disableDepthTestDistance: Number.POSITIVE_INFINITY,
    },
    label: {
      text: `${wp.name}\n${wp.elevation}m`,
      font: '13px sans-serif',
      style: Cesium.LabelStyle.FILL_AND_OUTLINE,
      outlineWidth: 2,
      outlineColor: Cesium.Color.BLACK,
      fillColor: Cesium.Color.WHITE,
      verticalOrigin: Cesium.VerticalOrigin.BOTTOM,
      pixelOffset: new Cesium.Cartesian2(0, -45),
      heightReference: Cesium.HeightReference.CLAMP_TO_GROUND,
      disableDepthTestDistance: Number.POSITIVE_INFINITY,
      showBackground: true,
      backgroundColor: new Cesium.Color(0, 0, 0, 0.6),
      backgroundPadding: new Cesium.Cartesian2(6, 4),
    },
  });

  waypoints.set(wp.id, { data: wp, entity });
}

export function removeWaypoint(id) {
  const viewer = getViewer();
  const entry = waypoints.get(id);
  if (!entry) return;

  viewer.entities.remove(entry.entity);
  waypoints.delete(id);
  persist();
  eventBus.emit('waypoint:removed', { id });
}

export function getWaypoints() {
  return Array.from(waypoints.values()).map(e => e.data);
}

export function flyToWaypoint(id) {
  const viewer = getViewer();
  const entry = waypoints.get(id);
  if (!entry) return;

  const wp = entry.data;
  viewer.camera.flyTo({
    destination: Cesium.Cartesian3.fromDegrees(
      wp.position.longitude,
      wp.position.latitude,
      wp.elevation + 2000
    ),
    orientation: {
      heading: 0,
      pitch: Cesium.Math.toRadians(-45),
      roll: 0,
    },
    duration: 1.5,
  });
}

function persist() {
  const data = Array.from(waypoints.values()).map(e => e.data);
  save(STORAGE_KEYS.WAYPOINTS, data);
}

/**
 * Create a simple pin image on a canvas.
 */
function createPinCanvas(letter) {
  const canvas = document.createElement('canvas');
  canvas.width = 32;
  canvas.height = 42;
  const ctx = canvas.getContext('2d');

  // Pin body
  ctx.fillStyle = '#FF6600';
  ctx.beginPath();
  ctx.arc(16, 14, 12, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#fff';
  ctx.lineWidth = 2;
  ctx.stroke();

  // Pin point
  ctx.fillStyle = '#FF6600';
  ctx.beginPath();
  ctx.moveTo(10, 24);
  ctx.lineTo(16, 40);
  ctx.lineTo(22, 24);
  ctx.fill();

  // Letter
  ctx.fillStyle = '#fff';
  ctx.font = 'bold 14px sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(letter, 16, 14);

  return canvas;
}
