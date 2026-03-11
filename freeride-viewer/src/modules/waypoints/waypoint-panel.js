import { eventBus } from '../../core/event-bus.js';
import { getWaypoints, removeWaypoint, flyToWaypoint } from './waypoint-manager.js';
import { exportWaypointsAsGPX } from '../../utils/export.js';

export function initWaypointPanel() {
  eventBus.on('waypoint:added', renderList);
  eventBus.on('waypoint:removed', renderList);
  renderList();
}

function renderList() {
  const list = document.getElementById('waypoints-list');
  const waypoints = getWaypoints();

  if (waypoints.length === 0) {
    list.innerHTML = '<div class="panel-empty">No waypoints yet. Use the Waypoint tool to place pins on the map.</div>';
    return;
  }

  list.innerHTML = waypoints.map(wp => `
    <div class="panel-item" data-id="${wp.id}">
      <div class="panel-item-main" data-action="fly" data-id="${wp.id}">
        <div class="panel-item-name">${wp.name}</div>
        <div class="panel-item-detail">${wp.elevation}m | ${wp.position.latitude.toFixed(4)}N, ${wp.position.longitude.toFixed(4)}E</div>
      </div>
      <button class="panel-item-delete" data-action="delete" data-id="${wp.id}" title="Delete">&times;</button>
    </div>
  `).join('');

  // Export button
  list.innerHTML += `
    <button class="panel-action-btn" id="export-waypoints-btn">Export GPX</button>
  `;

  // Event delegation
  list.addEventListener('click', handleClick);
}

function handleClick(e) {
  const action = e.target.closest('[data-action]')?.dataset.action;
  const id = e.target.closest('[data-id]')?.dataset.id;

  if (action === 'delete' && id) {
    removeWaypoint(id);
  } else if (action === 'fly' && id) {
    flyToWaypoint(id);
  } else if (e.target.id === 'export-waypoints-btn') {
    exportWaypointsAsGPX(getWaypoints());
  }
}
