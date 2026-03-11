import * as Cesium from 'cesium';
import { getViewer } from '../../core/viewer.js';
import { showToast } from '../../ui/toast.js';

let searchTimer = null;

export function initSearch() {
  const input = document.getElementById('search-input');
  const dropdown = document.getElementById('search-results');

  input.addEventListener('input', () => {
    if (searchTimer) clearTimeout(searchTimer);
    const query = input.value.trim();

    if (query.length < 3) {
      dropdown.classList.add('hidden');
      return;
    }

    searchTimer = setTimeout(() => searchLocation(query), 400);
  });

  input.addEventListener('keydown', (e) => {
    if (e.key === 'Enter') {
      const query = input.value.trim();
      if (query.length >= 3) searchLocation(query);
    }
    if (e.key === 'Escape') {
      dropdown.classList.add('hidden');
      input.blur();
    }
  });

  // Close dropdown on outside click
  document.addEventListener('click', (e) => {
    if (!e.target.closest('#search-input') && !e.target.closest('#search-results')) {
      dropdown.classList.add('hidden');
    }
  });
}

async function searchLocation(query) {
  const dropdown = document.getElementById('search-results');

  try {
    const url = `https://nominatim.openstreetmap.org/search?format=json&q=${encodeURIComponent(query)}&limit=5`;
    const resp = await fetch(url, {
      headers: { 'Accept-Language': 'en' },
    });
    const results = await resp.json();

    if (results.length === 0) {
      dropdown.innerHTML = '<div class="search-item">No results found</div>';
      dropdown.classList.remove('hidden');
      return;
    }

    dropdown.innerHTML = results.map(r => `
      <div class="search-item" data-lon="${r.lon}" data-lat="${r.lat}" data-name="${r.display_name}">
        ${r.display_name}
      </div>
    `).join('');

    dropdown.classList.remove('hidden');

    dropdown.querySelectorAll('.search-item[data-lon]').forEach(item => {
      item.addEventListener('click', () => {
        const lon = parseFloat(item.dataset.lon);
        const lat = parseFloat(item.dataset.lat);
        const name = item.dataset.name;

        flyToLocation(lon, lat, name);
        dropdown.classList.add('hidden');
        document.getElementById('search-input').value = name.split(',')[0];
      });
    });
  } catch (e) {
    console.warn('Search failed:', e);
    showToast('Search failed. Try again.', 'warn');
  }
}

function flyToLocation(lon, lat, name) {
  const viewer = getViewer();
  viewer.camera.flyTo({
    destination: Cesium.Cartesian3.fromDegrees(lon, lat, 15000),
    orientation: {
      heading: 0,
      pitch: Cesium.Math.toRadians(-45),
      roll: 0,
    },
    duration: 2,
  });

  showToast(`Flying to ${name.split(',')[0]}`, 'info');
}
