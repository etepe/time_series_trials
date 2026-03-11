import { eventBus } from '../../core/event-bus.js';
import { getActivities, removeActivity, selectActivity, getSelectedActivity } from './activity-manager.js';
import { renderActivity, removeActivityEntity, flyToActivity, setPlaybackPosition, stopPlayback } from './activity-renderer.js';
import { parseActivityFile } from './activity-parser.js';
import { addActivity } from './activity-manager.js';
import { showToast } from '../../ui/toast.js';

let playbackInterval = null;
let playbackProgress = 0;
let isPlaying = false;

export function initActivityPanel() {
  setupFileUpload();
  setupDragDrop();
  renderActivityList();

  eventBus.on('activity:added', (activity) => {
    renderActivity(activity);
    renderActivityList();
    flyToActivity(activity);
  });

  eventBus.on('activity:removed', (activity) => {
    removeActivityEntity(activity.id);
    renderActivityList();
  });

  eventBus.on('activity:selected', () => {
    renderActivityList();
  });
}

/**
 * Setup file input for activity upload.
 */
function setupFileUpload() {
  const uploadBtn = document.getElementById('upload-btn');
  const fileInput = document.getElementById('activity-file-input');
  if (!uploadBtn || !fileInput) return;

  uploadBtn.addEventListener('click', () => fileInput.click());
  fileInput.addEventListener('change', (e) => handleFiles(e.target.files));
}

/**
 * Setup drag & drop on the cesium container.
 */
function setupDragDrop() {
  const container = document.getElementById('cesium-container');
  const overlay = document.getElementById('drop-overlay');
  if (!container) return;

  let dragCounter = 0;

  container.addEventListener('dragenter', (e) => {
    e.preventDefault();
    dragCounter++;
    if (overlay) overlay.classList.remove('hidden');
  });

  container.addEventListener('dragleave', (e) => {
    e.preventDefault();
    dragCounter--;
    if (dragCounter === 0 && overlay) overlay.classList.add('hidden');
  });

  container.addEventListener('dragover', (e) => {
    e.preventDefault();
    e.dataTransfer.dropEffect = 'copy';
  });

  container.addEventListener('drop', (e) => {
    e.preventDefault();
    dragCounter = 0;
    if (overlay) overlay.classList.add('hidden');
    handleFiles(e.dataTransfer.files);
  });
}

/**
 * Handle uploaded files.
 */
async function handleFiles(files) {
  for (const file of files) {
    try {
      const content = await file.text();
      const activity = parseActivityFile(content, file.name);
      addActivity(activity);
      showToast(`Loaded: ${activity.name} (${activity.type})`, 'success', 3000);
    } catch (err) {
      showToast(`Error: ${err.message}`, 'error', 5000);
      console.error('Activity parse error:', err);
    }
  }
}

/**
 * Render the activity list in the sidebar.
 */
function renderActivityList() {
  const list = document.getElementById('activities-list');
  if (!list) return;

  const activities = getActivities();
  const selected = getSelectedActivity();

  if (activities.length === 0) {
    list.innerHTML = `
      <div class="panel-empty">
        No activities yet.<br>
        Upload a GPX or TCX file to get started.
      </div>`;
    hideStatsPanel();
    return;
  }

  list.innerHTML = activities.map(a => {
    const isSelected = selected && selected.id === a.id;
    const typeIcons = { paragliding: '&#9978;', running: '&#127939;', skiing: '&#9975;', unknown: '&#9654;' };
    const icon = typeIcons[a.type] || typeIcons.unknown;
    const dist = a.stats.distance >= 1000
      ? `${(a.stats.distance / 1000).toFixed(1)} km`
      : `${a.stats.distance} m`;
    const duration = formatDuration(a.stats.duration);

    return `
      <div class="panel-item ${isSelected ? 'selected' : ''}" data-id="${a.id}">
        <div class="panel-item-icon" style="color: ${a.color}">${icon}</div>
        <div class="panel-item-main">
          <div class="panel-item-name">${escapeHtml(a.name)}</div>
          <div class="panel-item-detail">${dist} ${duration ? '| ' + duration : ''}</div>
        </div>
        <div class="panel-item-actions">
          <button class="panel-item-btn fly-btn" data-id="${a.id}" title="Fly to">&#9992;</button>
          <button class="panel-item-delete" data-id="${a.id}" title="Delete">&times;</button>
        </div>
      </div>`;
  }).join('');

  // Event listeners
  list.querySelectorAll('.panel-item').forEach(item => {
    item.addEventListener('click', (e) => {
      if (e.target.closest('.panel-item-btn') || e.target.closest('.panel-item-delete')) return;
      selectActivity(item.dataset.id);
      showStatsPanel(item.dataset.id);
    });
  });

  list.querySelectorAll('.fly-btn').forEach(btn => {
    btn.addEventListener('click', () => {
      const a = activities.find(act => act.id === btn.dataset.id);
      if (a) flyToActivity(a);
    });
  });

  list.querySelectorAll('.panel-item-delete').forEach(btn => {
    btn.addEventListener('click', () => removeActivity(btn.dataset.id));
  });

  // Show stats for selected
  if (selected) showStatsPanel(selected.id);
}

/**
 * Show activity stats panel.
 */
function showStatsPanel(activityId) {
  const panel = document.getElementById('activity-stats');
  if (!panel) return;

  const activities = getActivities();
  const activity = activities.find(a => a.id === activityId);
  if (!activity) { hideStatsPanel(); return; }

  const s = activity.stats;
  const dist = s.distance >= 1000 ? `${(s.distance / 1000).toFixed(1)} km` : `${s.distance} m`;

  panel.classList.remove('hidden');
  panel.innerHTML = `
    <div class="stats-header">
      <span class="stats-type" style="color: ${activity.color}">${activity.type.toUpperCase()}</span>
      <span class="stats-name">${escapeHtml(activity.name)}</span>
    </div>
    <div class="stats-grid">
      <div class="stat-item">
        <div class="stat-value">${dist}</div>
        <div class="stat-label">Distance</div>
      </div>
      <div class="stat-item">
        <div class="stat-value">${formatDuration(s.duration)}</div>
        <div class="stat-label">Duration</div>
      </div>
      <div class="stat-item">
        <div class="stat-value">${s.avgSpeed} km/h</div>
        <div class="stat-label">Avg Speed</div>
      </div>
      <div class="stat-item">
        <div class="stat-value">${s.maxSpeed} km/h</div>
        <div class="stat-label">Max Speed</div>
      </div>
      <div class="stat-item">
        <div class="stat-value">${s.totalAscent} m</div>
        <div class="stat-label">Ascent</div>
      </div>
      <div class="stat-item">
        <div class="stat-value">${s.totalDescent} m</div>
        <div class="stat-label">Descent</div>
      </div>
      <div class="stat-item">
        <div class="stat-value">${s.maxElevation} m</div>
        <div class="stat-label">Max Elev.</div>
      </div>
      <div class="stat-item">
        <div class="stat-value">${s.minElevation} m</div>
        <div class="stat-label">Min Elev.</div>
      </div>
    </div>
    <div class="elevation-profile-section">
      <canvas id="activity-elevation-chart" width="280" height="100"></canvas>
    </div>
    <div class="playback-controls">
      <button id="playback-btn" class="panel-action-btn">${isPlaying ? '&#9646;&#9646; Pause' : '&#9654; Play'}</button>
      <input type="range" id="playback-slider" min="0" max="100" value="${Math.round(playbackProgress * 100)}" class="playback-slider" />
    </div>
  `;

  drawElevationProfile(activity);
  setupPlaybackControls(activity);
}

function hideStatsPanel() {
  const panel = document.getElementById('activity-stats');
  if (panel) panel.classList.add('hidden');
  stopCurrentPlayback();
}

/**
 * Draw elevation profile on canvas.
 */
function drawElevationProfile(activity) {
  const canvas = document.getElementById('activity-elevation-chart');
  if (!canvas) return;

  const ctx = canvas.getContext('2d');
  const w = canvas.width;
  const h = canvas.height;
  const positions = activity.positions;

  ctx.clearRect(0, 0, w, h);

  if (positions.length < 2) return;

  const elevations = positions.map(p => p.elevation);
  const minElev = Math.min(...elevations);
  const maxElev = Math.max(...elevations);
  const range = maxElev - minElev || 1;

  // Draw filled area
  ctx.beginPath();
  ctx.moveTo(0, h);

  for (let i = 0; i < positions.length; i++) {
    const x = (i / (positions.length - 1)) * w;
    const y = h - ((elevations[i] - minElev) / range) * (h - 10);
    if (i === 0) ctx.lineTo(x, y);
    else ctx.lineTo(x, y);
  }

  ctx.lineTo(w, h);
  ctx.closePath();

  const gradient = ctx.createLinearGradient(0, 0, 0, h);
  gradient.addColorStop(0, activity.color + '80');
  gradient.addColorStop(1, activity.color + '10');
  ctx.fillStyle = gradient;
  ctx.fill();

  // Draw line
  ctx.beginPath();
  for (let i = 0; i < positions.length; i++) {
    const x = (i / (positions.length - 1)) * w;
    const y = h - ((elevations[i] - minElev) / range) * (h - 10);
    if (i === 0) ctx.moveTo(x, y);
    else ctx.lineTo(x, y);
  }
  ctx.strokeStyle = activity.color;
  ctx.lineWidth = 2;
  ctx.stroke();

  // Labels
  ctx.fillStyle = '#888';
  ctx.font = '10px sans-serif';
  ctx.fillText(`${Math.round(maxElev)}m`, 2, 12);
  ctx.fillText(`${Math.round(minElev)}m`, 2, h - 2);
}

/**
 * Setup playback controls.
 */
function setupPlaybackControls(activity) {
  const btn = document.getElementById('playback-btn');
  const slider = document.getElementById('playback-slider');
  if (!btn || !slider) return;

  btn.addEventListener('click', () => {
    if (isPlaying) {
      pausePlayback();
    } else {
      startPlayback(activity);
    }
  });

  slider.addEventListener('input', () => {
    playbackProgress = parseInt(slider.value) / 100;
    setPlaybackPosition(activity.id, playbackProgress);
  });
}

function startPlayback(activity) {
  isPlaying = true;
  const btn = document.getElementById('playback-btn');
  if (btn) btn.innerHTML = '&#9646;&#9646; Pause';

  playbackInterval = setInterval(() => {
    playbackProgress += 0.005;
    if (playbackProgress >= 1) {
      playbackProgress = 0;
      pausePlayback();
      stopPlayback(activity.id);
      return;
    }

    setPlaybackPosition(activity.id, playbackProgress);
    const slider = document.getElementById('playback-slider');
    if (slider) slider.value = Math.round(playbackProgress * 100);
  }, 50);
}

function pausePlayback() {
  isPlaying = false;
  clearInterval(playbackInterval);
  const btn = document.getElementById('playback-btn');
  if (btn) btn.innerHTML = '&#9654; Play';
}

function stopCurrentPlayback() {
  pausePlayback();
  playbackProgress = 0;
}

function formatDuration(ms) {
  if (!ms) return '';
  const totalSec = Math.floor(ms / 1000);
  const hours = Math.floor(totalSec / 3600);
  const mins = Math.floor((totalSec % 3600) / 60);
  if (hours > 0) return `${hours}h ${mins}m`;
  return `${mins}m`;
}

function escapeHtml(str) {
  const div = document.createElement('div');
  div.textContent = str;
  return div.innerHTML;
}
