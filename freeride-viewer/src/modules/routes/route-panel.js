import { eventBus } from '../../core/event-bus.js';
import { getRoutes, removeRoute } from './route-manager.js';
import { removeRouteEntity, flyToRoute } from './route-renderer.js';
import { getElevationProfile } from '../../core/terrain.js';
import { exportAsGPX } from '../../utils/export.js';
import * as Cesium from 'cesium';

let selectedRouteId = null;

export function initRoutePanel() {
  eventBus.on('route:completed', renderList);
  eventBus.on('route:removed', renderList);
  renderList();
}

function renderList() {
  const list = document.getElementById('routes-list');
  const routes = getRoutes();

  if (routes.length === 0) {
    list.innerHTML = '<div class="panel-empty">No routes yet. Use the Route tool to draw lines on the map.</div>';
    hideProfile();
    return;
  }

  list.innerHTML = routes.map(r => `
    <div class="panel-item ${r.id === selectedRouteId ? 'selected' : ''}" data-id="${r.id}">
      <div class="panel-item-main" data-action="select" data-id="${r.id}">
        <div class="panel-item-name">${r.name}</div>
        <div class="panel-item-detail">
          ${r.stats.totalDistance}m dist | ${r.stats.verticalDrop}m drop
        </div>
      </div>
      <div class="panel-item-actions">
        <button class="panel-item-btn" data-action="fly" data-id="${r.id}" title="Fly to">&#9992;</button>
        <button class="panel-item-btn" data-action="export" data-id="${r.id}" title="Export GPX">&#8681;</button>
        <button class="panel-item-delete" data-action="delete" data-id="${r.id}" title="Delete">&times;</button>
      </div>
    </div>
  `).join('');

  // Re-attach event delegation
  list.onclick = handleClick;
}

function handleClick(e) {
  const action = e.target.closest('[data-action]')?.dataset.action;
  const id = e.target.closest('[data-id]')?.dataset.id;

  if (!action || !id) return;

  const routes = getRoutes();
  const route = routes.find(r => r.id === id);
  if (!route) return;

  if (action === 'delete') {
    removeRouteEntity(id);
    removeRoute(id);
    if (selectedRouteId === id) {
      selectedRouteId = null;
      hideProfile();
    }
  } else if (action === 'fly') {
    flyToRoute(route);
  } else if (action === 'export') {
    exportAsGPX(route);
  } else if (action === 'select') {
    selectedRouteId = id;
    renderList();
    showElevationProfile(route);
  }
}

async function showElevationProfile(route) {
  const profileDiv = document.getElementById('elevation-profile');
  const canvas = document.getElementById('elevation-chart');
  profileDiv.classList.remove('hidden');

  // Convert positions to Cartographic for elevation sampling
  const cartographics = route.positions.map(p =>
    Cesium.Cartographic.fromDegrees(p.longitude, p.latitude)
  );

  try {
    const { distances, heights } = await getElevationProfile(cartographics, 80);
    drawElevationChart(canvas, distances, heights);
  } catch (e) {
    // Fallback: use the route's own elevation data
    const distances = [];
    const heights = route.positions.map(p => p.elevation || 0);
    let cumDist = 0;
    distances.push(0);
    for (let i = 1; i < route.positions.length; i++) {
      cumDist += 100; // approximate
      distances.push(cumDist);
    }
    drawElevationChart(canvas, distances, heights);
  }
}

function drawElevationChart(canvas, distances, heights) {
  const ctx = canvas.getContext('2d');
  const w = canvas.width;
  const h = canvas.height;
  const pad = { top: 10, right: 10, bottom: 25, left: 40 };

  ctx.clearRect(0, 0, w, h);

  const plotW = w - pad.left - pad.right;
  const plotH = h - pad.top - pad.bottom;

  const maxDist = Math.max(...distances);
  const maxH = Math.max(...heights);
  const minH = Math.min(...heights);
  const hRange = maxH - minH || 1;

  // Background
  ctx.fillStyle = '#1a1a2e';
  ctx.fillRect(0, 0, w, h);

  // Grid lines
  ctx.strokeStyle = '#333';
  ctx.lineWidth = 0.5;
  for (let i = 0; i <= 4; i++) {
    const y = pad.top + (plotH * i / 4);
    ctx.beginPath();
    ctx.moveTo(pad.left, y);
    ctx.lineTo(w - pad.right, y);
    ctx.stroke();
  }

  // Elevation line
  ctx.beginPath();
  ctx.strokeStyle = '#00AAFF';
  ctx.lineWidth = 2;
  for (let i = 0; i < distances.length; i++) {
    const x = pad.left + (distances[i] / maxDist) * plotW;
    const y = pad.top + plotH - ((heights[i] - minH) / hRange) * plotH;
    if (i === 0) ctx.moveTo(x, y);
    else ctx.lineTo(x, y);
  }
  ctx.stroke();

  // Fill under line
  ctx.lineTo(pad.left + plotW, pad.top + plotH);
  ctx.lineTo(pad.left, pad.top + plotH);
  ctx.closePath();
  ctx.fillStyle = 'rgba(0, 170, 255, 0.15)';
  ctx.fill();

  // Labels
  ctx.fillStyle = '#aaa';
  ctx.font = '10px sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(`${Math.round(maxDist)}m`, w - pad.right, h - 5);
  ctx.fillText('0', pad.left, h - 5);

  ctx.textAlign = 'right';
  ctx.fillText(`${Math.round(maxH)}m`, pad.left - 4, pad.top + 10);
  ctx.fillText(`${Math.round(minH)}m`, pad.left - 4, pad.top + plotH);
}

function hideProfile() {
  document.getElementById('elevation-profile')?.classList.add('hidden');
}
