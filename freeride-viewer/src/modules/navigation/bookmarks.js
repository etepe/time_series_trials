import * as Cesium from 'cesium';
import { getViewer } from '../../core/viewer.js';
import { save, load } from '../../utils/storage.js';
import { generateId } from '../../utils/geo-math.js';
import { STORAGE_KEYS } from '../../config.js';

const bookmarks = [];

// Pre-defined popular freeride locations
export const PRESET_LOCATIONS = [
  { name: 'Chamonix', longitude: 6.8694, latitude: 45.9237, height: 12000 },
  { name: 'Verbier', longitude: 7.2283, latitude: 46.0967, height: 12000 },
  { name: 'St. Anton', longitude: 10.2684, latitude: 47.1293, height: 12000 },
  { name: 'La Grave', longitude: 6.3058, latitude: 45.0458, height: 12000 },
  { name: 'Lofoten', longitude: 14.5, latitude: 68.15, height: 15000 },
  { name: 'Lyngen Alps', longitude: 20.2, latitude: 69.6, height: 15000 },
  { name: 'Arlberg', longitude: 10.15, latitude: 47.15, height: 12000 },
  { name: 'Flegere', longitude: 6.8883, latitude: 45.9567, height: 8000 },
];

export function initBookmarks() {
  const saved = load(STORAGE_KEYS.BOOKMARKS);
  if (saved) bookmarks.push(...saved);
}

export function addBookmark(name) {
  const viewer = getViewer();
  const camera = viewer.camera;
  const pos = camera.positionCartographic;

  const bm = {
    id: generateId('bm-'),
    name,
    longitude: Cesium.Math.toDegrees(pos.longitude),
    latitude: Cesium.Math.toDegrees(pos.latitude),
    height: pos.height,
    heading: Cesium.Math.toDegrees(camera.heading),
    pitch: Cesium.Math.toDegrees(camera.pitch),
    roll: Cesium.Math.toDegrees(camera.roll),
  };

  bookmarks.push(bm);
  save(STORAGE_KEYS.BOOKMARKS, bookmarks);
  return bm;
}

export function flyToBookmark(bookmark) {
  const viewer = getViewer();
  viewer.camera.flyTo({
    destination: Cesium.Cartesian3.fromDegrees(
      bookmark.longitude,
      bookmark.latitude,
      bookmark.height
    ),
    orientation: {
      heading: Cesium.Math.toRadians(bookmark.heading || 0),
      pitch: Cesium.Math.toRadians(bookmark.pitch || -45),
      roll: Cesium.Math.toRadians(bookmark.roll || 0),
    },
    duration: 2,
  });
}

export function getBookmarks() {
  return [...bookmarks];
}

export function removeBookmark(id) {
  const index = bookmarks.findIndex(b => b.id === id);
  if (index >= 0) {
    bookmarks.splice(index, 1);
    save(STORAGE_KEYS.BOOKMARKS, bookmarks);
  }
}
