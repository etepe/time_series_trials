import { STORAGE_KEYS } from '../../config.js';
import { eventBus } from '../../core/event-bus.js';

let activities = [];
let selectedActivityId = null;

export function initActivityManager() {
  loadActivities();
}

export function getActivities() {
  return activities;
}

export function getActivity(id) {
  return activities.find(a => a.id === id);
}

export function getSelectedActivity() {
  return selectedActivityId ? getActivity(selectedActivityId) : null;
}

export function addActivity(activity) {
  activities.push(activity);
  saveActivities();
  eventBus.emit('activity:added', activity);
  return activity;
}

export function removeActivity(id) {
  const idx = activities.findIndex(a => a.id === id);
  if (idx === -1) return;

  const removed = activities.splice(idx, 1)[0];
  if (selectedActivityId === id) selectedActivityId = null;
  saveActivities();
  eventBus.emit('activity:removed', removed);
}

export function selectActivity(id) {
  selectedActivityId = id;
  eventBus.emit('activity:selected', getActivity(id));
}

function loadActivities() {
  try {
    const raw = localStorage.getItem(STORAGE_KEYS.ACTIVITIES);
    if (raw) activities = JSON.parse(raw);
  } catch (e) {
    console.warn('Failed to load activities:', e);
    activities = [];
  }
}

function saveActivities() {
  try {
    localStorage.setItem(STORAGE_KEYS.ACTIVITIES, JSON.stringify(activities));
  } catch (e) {
    console.warn('Failed to save activities:', e);
  }
}
