import { eventBus } from '../../core/event-bus.js';

const layers = new Map();

export function initLayerManager() {
  // Layer manager is ready for registrations
}

/**
 * Register a layer module.
 * @param {object} layer - { id, name, icon, activate(), deactivate(), update() }
 */
export function registerLayer(layer) {
  layers.set(layer.id, {
    ...layer,
    isActive: false,
  });
}

export function toggleLayer(id) {
  const layer = layers.get(id);
  if (!layer) return;

  if (layer.isActive) {
    layer.deactivate();
    layer.isActive = false;
  } else {
    layer.activate();
    layer.isActive = true;
  }

  eventBus.emit('layer:toggled', { id, isActive: layer.isActive });
}

export function getLayers() {
  return Array.from(layers.values());
}

export function isLayerActive(id) {
  return layers.get(id)?.isActive || false;
}
