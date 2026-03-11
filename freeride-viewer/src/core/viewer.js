import * as Cesium from 'cesium';
import { CESIUM_ION_TOKEN, DEFAULT_LOCATION } from '../config.js';

let viewer = null;

export function initViewer(containerId) {
  Cesium.Ion.defaultAccessToken = CESIUM_ION_TOKEN;

  viewer = new Cesium.Viewer(containerId, {
    terrain: Cesium.Terrain.fromWorldTerrain(),
    timeline: false,
    animation: false,
    homeButton: true,
    sceneModePicker: false,
    baseLayerPicker: false,
    geocoder: false,
    navigationHelpButton: false,
    selectionIndicator: true,
    infoBox: false,
    fullscreenButton: false,
    creditContainer: document.createElement('div'),
  });

  // Enable terrain features
  viewer.scene.globe.enableLighting = true;
  viewer.scene.globe.depthTestAgainstTerrain = true;
  viewer.scene.fog.enabled = true;
  viewer.scene.skyAtmosphere.show = true;

  // Fly to default location (Chamonix)
  viewer.camera.flyTo({
    destination: Cesium.Cartesian3.fromDegrees(
      DEFAULT_LOCATION.longitude,
      DEFAULT_LOCATION.latitude,
      DEFAULT_LOCATION.height
    ),
    orientation: {
      heading: Cesium.Math.toRadians(DEFAULT_LOCATION.heading),
      pitch: Cesium.Math.toRadians(DEFAULT_LOCATION.pitch),
      roll: DEFAULT_LOCATION.roll,
    },
    duration: 2,
  });

  return viewer;
}

export function getViewer() {
  return viewer;
}
