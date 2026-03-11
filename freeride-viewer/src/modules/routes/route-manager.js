import { eventBus } from '../../core/event-bus.js';
import { generateId, totalDistance } from '../../utils/geo-math.js';
import { save, load } from '../../utils/storage.js';
import { STORAGE_KEYS } from '../../config.js';

const routes = new Map();

export function initRouteManager() {
  const saved = load(STORAGE_KEYS.ROUTES);
  if (saved && Array.isArray(saved)) {
    saved.forEach(r => routes.set(r.id, r));
  }
}

export function addRoute(name, positions) {
  const elevations = positions.map(p => p.elevation || 0);
  const maxElev = Math.max(...elevations);
  const minElev = Math.min(...elevations);

  const route = {
    id: generateId('route-'),
    name,
    positions,
    stats: {
      totalDistance: Math.round(totalDistance(positions)),
      verticalDrop: Math.round(maxElev - minElev),
      maxElevation: Math.round(maxElev),
      minElevation: Math.round(minElev),
    },
    color: '#00AAFF',
    createdAt: new Date().toISOString(),
  };

  routes.set(route.id, route);
  persist();
  eventBus.emit('route:completed', route);
  return route;
}

export function removeRoute(id) {
  routes.delete(id);
  persist();
  eventBus.emit('route:removed', { id });
}

export function getRoutes() {
  return Array.from(routes.values());
}

export function getRoute(id) {
  return routes.get(id);
}

function persist() {
  save(STORAGE_KEYS.ROUTES, Array.from(routes.values()));
}
