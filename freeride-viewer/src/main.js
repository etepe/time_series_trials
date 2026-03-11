import 'cesium/Build/Cesium/Widgets/widgets.css';
import { initViewer, getViewer } from './core/viewer.js';
import { setupImagery, switchImagery } from './core/imagery.js';
import { initToolbar } from './ui/toolbar.js';
import { initSidebar } from './ui/sidebar.js';
import { initWaypointManager } from './modules/waypoints/waypoint-manager.js';
import { initWaypointInteraction } from './modules/waypoints/waypoint-interaction.js';
import { initWaypointPanel } from './modules/waypoints/waypoint-panel.js';
import { initRouteManager } from './modules/routes/route-manager.js';
import { initRouteDrawer } from './modules/routes/route-drawer.js';
import { initRoutePanel } from './modules/routes/route-panel.js';
import { renderAllRoutes } from './modules/routes/route-renderer.js';
import { getRoutes } from './modules/routes/route-manager.js';
import { initSlopeAnalyzer } from './modules/slope-analyzer/slope-analyzer.js';
import { initSearch } from './modules/navigation/fly-to.js';
import { initBookmarks } from './modules/navigation/bookmarks.js';
import { initLayerManager } from './modules/layers/layer-manager.js';
import { initActivityManager, getActivities } from './modules/activities/activity-manager.js';
import { initActivityPanel } from './modules/activities/activity-panel.js';
import { renderAllActivities } from './modules/activities/activity-renderer.js';
import { showToast } from './ui/toast.js';

async function main() {
  try {
    // Phase 1: Core viewer
    const viewer = initViewer('cesium-container');
    setupImagery();

    // Phase 2: UI
    initToolbar();
    initSidebar();

    // Phase 3: Waypoints
    initWaypointManager();
    initWaypointInteraction();
    initWaypointPanel();

    // Phase 4: Routes
    initRouteManager();
    initRouteDrawer();
    initRoutePanel();

    // Render any previously saved routes
    const savedRoutes = getRoutes();
    if (savedRoutes.length > 0) {
      renderAllRoutes(savedRoutes);
    }

    // Phase 5: Slope Analysis
    initSlopeAnalyzer();

    // Phase 6: Activities
    initActivityManager();
    initActivityPanel();

    // Render any previously saved activities
    const savedActivities = getActivities();
    if (savedActivities.length > 0) {
      renderAllActivities(savedActivities);
    }

    // Phase 7: Navigation & Extras
    initSearch();
    initBookmarks();
    initLayerManager();

    // Imagery switcher
    document.getElementById('imagery-select').addEventListener('change', (e) => {
      switchImagery(e.target.value);
    });

    showToast('Welcome to Freeride Terrain Viewer!', 'info', 4000);
  } catch (error) {
    console.error('Failed to initialize:', error);
    showToast('Failed to initialize viewer. Check console.', 'error', 10000);
  }
}

main();
