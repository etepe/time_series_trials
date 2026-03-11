// Cesium Ion default token (free community tier)
// Users should replace with their own token from https://ion.cesium.com/tokens
export const CESIUM_ION_TOKEN = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJqdGkiOiJkZWZhdWx0IiwiaWQiOjAsImlhdCI6MTczMDAwMDAwMH0.placeholder';

// Default camera position: Chamonix Mont-Blanc, France
export const DEFAULT_LOCATION = {
  longitude: 6.8694,
  latitude: 45.9237,
  height: 15000,
  heading: 0,
  pitch: -45,
  roll: 0,
};

// Slope angle thresholds (degrees) for avalanche risk classification
export const SLOPE_THRESHOLDS = {
  SAFE: 30,       // < 30° green
  CAUTION: 35,    // 30-35° yellow
  DANGER: 40,     // 35-40° red
  EXTREME: 90,    // > 40° dark red
};

// Slope colors (RGBA)
export const SLOPE_COLORS = {
  SAFE:    { r: 0,   g: 180, b: 0,   a: 0.45 },
  CAUTION: { r: 255, g: 255, b: 0,   a: 0.50 },
  DANGER:  { r: 255, g: 60,  b: 0,   a: 0.55 },
  EXTREME: { r: 160, g: 0,   b: 0,   a: 0.60 },
};

// Slope grid settings
export const SLOPE_GRID = {
  MAX_CELLS: 100,         // Max grid dimension (100x100)
  MIN_ZOOM_HEIGHT: 500,   // Minimum camera height for slope (meters)
  MAX_ZOOM_HEIGHT: 50000, // Maximum camera height for slope
  DEBOUNCE_MS: 600,       // Debounce for camera move events
};

// Storage keys
export const STORAGE_KEYS = {
  WAYPOINTS: 'freeride-waypoints',
  ROUTES: 'freeride-routes',
  BOOKMARKS: 'freeride-bookmarks',
  SETTINGS: 'freeride-settings',
  ACTIVITIES: 'freeride-activities',
};
