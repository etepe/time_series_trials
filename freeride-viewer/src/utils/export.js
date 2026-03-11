/**
 * Export route data as GPX file.
 */
export function exportAsGPX(route) {
  const points = route.positions.map(p =>
    `    <trkpt lat="${p.latitude}" lon="${p.longitude}">
      <ele>${Math.round(p.elevation || 0)}</ele>
    </trkpt>`
  ).join('\n');

  const gpx = `<?xml version="1.0" encoding="UTF-8"?>
<gpx version="1.1" creator="Freeride Terrain Viewer">
  <trk>
    <name>${escapeXml(route.name)}</name>
    <trkseg>
${points}
    </trkseg>
  </trk>
</gpx>`;

  downloadFile(`${route.name}.gpx`, gpx, 'application/gpx+xml');
}

/**
 * Export waypoints as GPX file.
 */
export function exportWaypointsAsGPX(waypoints) {
  const wpts = waypoints.map(wp =>
    `  <wpt lat="${wp.position.latitude}" lon="${wp.position.longitude}">
    <ele>${Math.round(wp.elevation || 0)}</ele>
    <name>${escapeXml(wp.name)}</name>
    <desc>${escapeXml(wp.notes || '')}</desc>
  </wpt>`
  ).join('\n');

  const gpx = `<?xml version="1.0" encoding="UTF-8"?>
<gpx version="1.1" creator="Freeride Terrain Viewer">
${wpts}
</gpx>`;

  downloadFile('waypoints.gpx', gpx, 'application/gpx+xml');
}

function escapeXml(str) {
  return str.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
}

function downloadFile(filename, content, mimeType) {
  const blob = new Blob([content], { type: mimeType });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}
