import { eventBus } from '../core/event-bus.js';

let currentTool = 'navigate';

export function initToolbar() {
  const buttons = document.querySelectorAll('.tool-btn');

  buttons.forEach(btn => {
    btn.addEventListener('click', () => {
      const tool = btn.dataset.tool;

      // Slope is a toggle, not a mode switch
      if (tool === 'slope') {
        btn.classList.toggle('active');
        eventBus.emit('slope:toggle', { active: btn.classList.contains('active') });
        return;
      }

      // Switch active tool
      if (tool === currentTool) return;

      buttons.forEach(b => {
        if (b.dataset.tool !== 'slope') {
          b.classList.remove('active');
        }
      });
      btn.classList.add('active');

      const previousTool = currentTool;
      currentTool = tool;

      eventBus.emit('tool:changed', { tool: currentTool, previousTool });
    });
  });
}

export function getCurrentTool() {
  return currentTool;
}

export function setTool(tool) {
  const btn = document.querySelector(`.tool-btn[data-tool="${tool}"]`);
  if (btn) btn.click();
}
