import * as Cesium from 'cesium';
import { getViewer } from './viewer.js';

const providers = {
  satellite: null,  // Default Cesium Ion Bing Maps
  osm: null,
};

export function setupImagery() {
  const viewer = getViewer();

  // OSM provider (available as alternative)
  providers.osm = new Cesium.OpenStreetMapImageryProvider({
    url: 'https://tile.openstreetmap.org/',
  });

  // The default satellite layer is already set by Cesium Ion
  providers.satellite = viewer.imageryLayers.get(0)?.imageryProvider || null;
}

export function switchImagery(type) {
  const viewer = getViewer();

  if (type === 'osm') {
    viewer.imageryLayers.removeAll();
    viewer.imageryLayers.addImageryProvider(providers.osm);
  } else {
    // Reset to default satellite
    viewer.imageryLayers.removeAll();
    if (providers.satellite) {
      viewer.imageryLayers.addImageryProvider(providers.satellite);
    } else {
      // Fallback to ESRI World Imagery
      viewer.imageryLayers.addImageryProvider(
        new Cesium.ArcGisMapServerImageryProvider({
          url: 'https://services.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer',
        })
      );
    }
  }
}
