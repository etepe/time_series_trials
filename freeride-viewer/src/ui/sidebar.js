import { eventBus } from '../core/event-bus.js';

let isOpen = false;

export function initSidebar() {
  const sidebar = document.getElementById('sidebar');
  const closeBtn = document.getElementById('sidebar-close');
  const tabs = document.querySelectorAll('.sidebar-tab');

  closeBtn.addEventListener('click', () => {
    closeSidebar();
  });

  tabs.forEach(tab => {
    tab.addEventListener('click', () => {
      const tabName = tab.dataset.tab;
      switchTab(tabName);
    });
  });

  // Open sidebar when waypoint, route, or activity is added
  eventBus.on('waypoint:added', () => openSidebar('waypoints'));
  eventBus.on('route:completed', () => openSidebar('routes'));
  eventBus.on('activity:added', () => openSidebar('activities'));
}

export function openSidebar(tab = 'waypoints') {
  const sidebar = document.getElementById('sidebar');
  sidebar.classList.remove('hidden');
  isOpen = true;
  if (tab) switchTab(tab);
}

export function closeSidebar() {
  const sidebar = document.getElementById('sidebar');
  sidebar.classList.add('hidden');
  isOpen = false;
}

export function toggleSidebar() {
  if (isOpen) closeSidebar();
  else openSidebar();
}

function switchTab(tabName) {
  document.querySelectorAll('.sidebar-tab').forEach(t => t.classList.remove('active'));
  document.querySelectorAll('.tab-panel').forEach(p => p.classList.remove('active'));

  const tab = document.querySelector(`.sidebar-tab[data-tab="${tabName}"]`);
  const panel = document.getElementById(`${tabName}-panel`);

  if (tab) tab.classList.add('active');
  if (panel) panel.classList.add('active');
}
