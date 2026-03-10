import * as Cesium from 'cesium';
import { getViewer } from '../../core/viewer.js';
import { SLOPE_THRESHOLDS, SLOPE_COLORS } from '../../config.js';

let currentPrimitive = null;

/**
 * Render slope angle overlay as a GroundPrimitive with batched GeometryInstances.
 */
export function renderSlopeOverlay(slopeData) {
  clearSlopeOverlay();

  const viewer = getViewer();
  const instances = [];

  for (const cell of slopeData) {
    // Skip very flat terrain (< 15 degrees) to reduce clutter
    if (cell.slope < 15) continue;

    const color = slopeToColor(cell.slope);

    instances.push(new Cesium.GeometryInstance({
      geometry: new Cesium.RectangleGeometry({
        rectangle: Cesium.Rectangle.fromDegrees(
          cell.west, cell.south, cell.east, cell.north
        ),
      }),
      attributes: {
        color: Cesium.ColorGeometryInstanceAttribute.fromColor(color),
      },
    }));
  }

  if (instances.length === 0) return;

  currentPrimitive = new Cesium.GroundPrimitive({
    geometryInstances: instances,
    appearance: new Cesium.PerInstanceColorAppearance({
      translucent: true,
      flat: true,
    }),
    classificationType: Cesium.ClassificationType.TERRAIN,
  });

  viewer.scene.groundPrimitives.add(currentPrimitive);
}

export function clearSlopeOverlay() {
  if (!currentPrimitive) return;

  const viewer = getViewer();
  viewer.scene.groundPrimitives.remove(currentPrimitive);
  currentPrimitive = null;
}

/**
 * Map slope angle to color.
 */
function slopeToColor(slopeDeg) {
  let c;
  if (slopeDeg < SLOPE_THRESHOLDS.SAFE) {
    c = SLOPE_COLORS.SAFE;
  } else if (slopeDeg < SLOPE_THRESHOLDS.CAUTION) {
    c = SLOPE_COLORS.CAUTION;
  } else if (slopeDeg < SLOPE_THRESHOLDS.DANGER) {
    c = SLOPE_COLORS.DANGER;
  } else {
    c = SLOPE_COLORS.EXTREME;
  }

  return new Cesium.Color(c.r / 255, c.g / 255, c.b / 255, c.a);
}
