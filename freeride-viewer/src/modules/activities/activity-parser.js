import { generateId } from '../../utils/geo-math.js';
import { distanceBetween } from '../../utils/geo-math.js';

/**
 * Activity type colors
 */
const ACTIVITY_COLORS = {
  paragliding: '#FF6B00',
  running: '#00CC44',
  skiing: '#00AAFF',
  unknown: '#CC44FF',
};

/**
 * Parse a GPX file string into an activity object.
 */
export function parseGPX(xmlString, fileName) {
  const parser = new DOMParser();
  const doc = parser.parseFromString(xmlString, 'application/xml');

  const parseError = doc.querySelector('parsererror');
  if (parseError) throw new Error('Invalid GPX file');

  // Get track name
  const nameEl = doc.querySelector('trk > name') || doc.querySelector('metadata > name');
  const name = nameEl ? nameEl.textContent : fileName.replace(/\.gpx$/i, '');

  // Collect all trackpoints from all segments
  const trkpts = doc.querySelectorAll('trkpt');
  if (trkpts.length === 0) {
    // Try waypoints as fallback
    const wpts = doc.querySelectorAll('wpt');
    if (wpts.length === 0) throw new Error('No track points found in GPX');
    return parseGPXWaypoints(wpts, name);
  }

  const positions = [];
  for (const pt of trkpts) {
    const lat = parseFloat(pt.getAttribute('lat'));
    const lon = parseFloat(pt.getAttribute('lon'));
    const eleEl = pt.querySelector('ele');
    const timeEl = pt.querySelector('time');

    positions.push({
      latitude: lat,
      longitude: lon,
      elevation: eleEl ? parseFloat(eleEl.textContent) : 0,
      time: timeEl ? new Date(timeEl.textContent).getTime() : null,
    });
  }

  return buildActivity(name, positions, fileName);
}

/**
 * Parse GPX waypoints as a simple route.
 */
function parseGPXWaypoints(wpts, name) {
  const positions = [];
  for (const wpt of wpts) {
    positions.push({
      latitude: parseFloat(wpt.getAttribute('lat')),
      longitude: parseFloat(wpt.getAttribute('lon')),
      elevation: wpt.querySelector('ele') ? parseFloat(wpt.querySelector('ele').textContent) : 0,
      time: null,
    });
  }
  return buildActivity(name, positions, name);
}

/**
 * Parse a TCX file string into an activity object.
 */
export function parseTCX(xmlString, fileName) {
  const parser = new DOMParser();
  const doc = parser.parseFromString(xmlString, 'application/xml');

  const parseError = doc.querySelector('parsererror');
  if (parseError) throw new Error('Invalid TCX file');

  // TCX uses namespaces, but querySelector handles it without prefix
  const trackpoints = doc.querySelectorAll('Trackpoint');
  if (trackpoints.length === 0) throw new Error('No trackpoints found in TCX');

  const nameEl = doc.querySelector('Activity') || doc.querySelector('Course');
  const sport = nameEl ? nameEl.getAttribute('Sport') : '';
  const name = sport || fileName.replace(/\.tcx$/i, '');

  const positions = [];
  for (const tp of trackpoints) {
    const latEl = tp.querySelector('LatitudeDegrees');
    const lonEl = tp.querySelector('LongitudeDegrees');
    if (!latEl || !lonEl) continue;

    const altEl = tp.querySelector('AltitudeMeters');
    const timeEl = tp.querySelector('Time');

    positions.push({
      latitude: parseFloat(latEl.textContent),
      longitude: parseFloat(lonEl.textContent),
      elevation: altEl ? parseFloat(altEl.textContent) : 0,
      time: timeEl ? new Date(timeEl.textContent).getTime() : null,
    });
  }

  if (positions.length === 0) throw new Error('No valid positions in TCX');

  return buildActivity(name, positions, fileName);
}

/**
 * Auto-detect file type and parse.
 */
export function parseActivityFile(content, fileName) {
  const ext = fileName.split('.').pop().toLowerCase();
  if (ext === 'gpx') return parseGPX(content, fileName);
  if (ext === 'tcx') return parseTCX(content, fileName);
  throw new Error(`Unsupported file type: .${ext}. Use .gpx or .tcx files.`);
}

/**
 * Build a complete activity object with stats.
 */
function buildActivity(name, positions, fileName) {
  const type = detectActivityType(positions);
  const stats = computeStats(positions);

  return {
    id: generateId('act-'),
    name,
    fileName,
    type,
    color: ACTIVITY_COLORS[type] || ACTIVITY_COLORS.unknown,
    positions,
    stats,
    createdAt: Date.now(),
  };
}

/**
 * Detect activity type based on elevation and speed patterns.
 */
function detectActivityType(positions) {
  if (positions.length < 2) return 'unknown';

  const stats = computeStats(positions);

  // Paragliding: high max altitude (>1000m), large elevation range, moderate speed
  if (stats.maxElevation > 800 && stats.elevationRange > 300 && stats.avgSpeed > 15 && stats.avgSpeed < 80) {
    return 'paragliding';
  }

  // Skiing: significant descent, moderate-high speed
  if (stats.totalDescent > 200 && stats.avgSpeed > 10 && stats.avgSpeed < 120) {
    return 'skiing';
  }

  // Running: low speed, relatively flat
  if (stats.avgSpeed > 0 && stats.avgSpeed < 25) {
    return 'running';
  }

  return 'unknown';
}

/**
 * Compute activity statistics.
 */
function computeStats(positions) {
  if (positions.length < 2) {
    return {
      distance: 0, duration: 0, avgSpeed: 0, maxSpeed: 0,
      totalAscent: 0, totalDescent: 0,
      maxElevation: 0, minElevation: 0, elevationRange: 0,
    };
  }

  let distance = 0;
  let totalAscent = 0;
  let totalDescent = 0;
  let maxSpeed = 0;
  let maxElevation = positions[0].elevation;
  let minElevation = positions[0].elevation;
  const speeds = [];

  for (let i = 1; i < positions.length; i++) {
    const prev = positions[i - 1];
    const curr = positions[i];

    // Distance
    const segDist = distanceBetween(prev.longitude, prev.latitude, curr.longitude, curr.latitude);
    distance += segDist;

    // Elevation
    const elevDiff = curr.elevation - prev.elevation;
    if (elevDiff > 0) totalAscent += elevDiff;
    else totalDescent += Math.abs(elevDiff);

    maxElevation = Math.max(maxElevation, curr.elevation);
    minElevation = Math.min(minElevation, curr.elevation);

    // Speed (if time data available)
    if (prev.time && curr.time) {
      const timeDiff = (curr.time - prev.time) / 1000; // seconds
      if (timeDiff > 0) {
        const speed = (segDist / timeDiff) * 3.6; // km/h
        speeds.push(speed);
        maxSpeed = Math.max(maxSpeed, speed);
      }
    }
  }

  // Duration
  let duration = 0;
  if (positions[0].time && positions[positions.length - 1].time) {
    duration = positions[positions.length - 1].time - positions[0].time;
  }

  const avgSpeed = speeds.length > 0
    ? speeds.reduce((a, b) => a + b, 0) / speeds.length
    : (duration > 0 ? (distance / (duration / 1000)) * 3.6 : 0);

  return {
    distance: Math.round(distance),
    duration,
    avgSpeed: Math.round(avgSpeed * 10) / 10,
    maxSpeed: Math.round(maxSpeed * 10) / 10,
    totalAscent: Math.round(totalAscent),
    totalDescent: Math.round(totalDescent),
    maxElevation: Math.round(maxElevation),
    minElevation: Math.round(minElevation),
    elevationRange: Math.round(maxElevation - minElevation),
  };
}
