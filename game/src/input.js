// Mouse and keyboard input, logical coordinate mapping, hotspot hit-testing, and cursor feedback.
import {
  FIELD,
  HOTSPOTS,
  ITEMS,
  SCREEN_END,
  SCREEN_PLAY,
  SCREEN_TITLE,
  UI_RECTS,
} from './config.js';
import { playClick, toggleMute } from './audio.js';
import { closeDialogue } from './dialogue.js';
import { interactHotspot, resetPuzzle, selectInventoryItem } from './world.js';

function inRect(x, y, r) {
  return x >= r.x && x <= r.x + r.w && y >= r.y && y <= r.y + r.h;
}

export function clientToField(canvas, clientX, clientY) {
  const rect = canvas.getBoundingClientRect();
  const scale = Math.min(rect.width / FIELD.width, rect.height / FIELD.height);
  const ox = (rect.width - FIELD.width * scale) / 2;
  const oy = (rect.height - FIELD.height * scale) / 2;
  return {
    x: (clientX - rect.left - ox) / scale,
    y: (clientY - rect.top - oy) / scale,
  };
}

export function findHotspotAt(x, y) {
  for (let i = HOTSPOTS.length - 1; i >= 0; i -= 1) {
    if (inRect(x, y, HOTSPOTS[i])) return HOTSPOTS[i];
  }
  return null;
}

export function bindInput(canvas, state, announceStatus) {
  function updateCursor(x, y) {
    if (state.screen === SCREEN_TITLE) {
      canvas.style.cursor = inRect(x, y, UI_RECTS.beginBtn) ? 'pointer' : 'default';
      return;
    }
    if (state.screen === SCREEN_END) {
      canvas.style.cursor = inRect(x, y, UI_RECTS.againBtn) ? 'pointer' : 'default';
      return;
    }
    if (inRect(x, y, UI_RECTS.hintBtn) || inRect(x, y, UI_RECTS.muteBtn)) {
      state.hoveredHotspot = null;
      canvas.style.cursor = 'pointer';
      return;
    }
    for (let i = 0; i < UI_RECTS.invSlots.length; i += 1) {
      if (inRect(x, y, UI_RECTS.invSlots[i])) {
        state.hoveredHotspot = null;
        canvas.style.cursor = 'pointer';
        return;
      }
    }
    const hs = findHotspotAt(x, y);
    state.hoveredHotspot = hs;
    if (hs) {
      canvas.style.cursor = state.selectedItem ? 'crosshair' : 'pointer';
    } else if (state.dialogue && inRect(x, y, UI_RECTS.dialogue)) {
      canvas.style.cursor = 'pointer';
    } else {
      canvas.style.cursor = state.selectedItem ? 'crosshair' : 'default';
    }
  }

  canvas.addEventListener('pointermove', (ev) => {
    const pt = clientToField(canvas, ev.clientX, ev.clientY);
    updateCursor(pt.x, pt.y);
  });

  canvas.addEventListener('pointerdown', (ev) => {
    const pt = clientToField(canvas, ev.clientX, ev.clientY);
    const { x, y } = pt;

    if (state.screen === SCREEN_TITLE) {
      if (inRect(x, y, UI_RECTS.beginBtn) || (x >= 0 && x <= FIELD.width && y >= 0 && y <= FIELD.height)) {
        playClick();
        resetPuzzle(state, SCREEN_PLAY);
        announceStatus('Game started. Dusk at Senja Harbour.');
      }
      return;
    }

    if (state.screen === SCREEN_END) {
      if (inRect(x, y, UI_RECTS.againBtn)) {
        playClick();
        resetPuzzle(state, SCREEN_PLAY);
        announceStatus('New game started.');
      }
      return;
    }

    // Play screen UI buttons
    if (inRect(x, y, UI_RECTS.muteBtn)) {
      toggleMute();
      return;
    }
    if (inRect(x, y, UI_RECTS.hintBtn)) {
      playClick();
      state.highlightHotspots = !state.highlightHotspots;
      return;
    }

    // Inventory slots
    for (let i = 0; i < UI_RECTS.invSlots.length; i += 1) {
      if (inRect(x, y, UI_RECTS.invSlots[i])) {
        const item = ITEMS[i];
        if (selectInventoryItem(state, item.id)) {
          playClick();
          announceStatus(state.selectedItem ? `Selected ${item.name}` : `Deselected ${item.name}`);
        }
        updateCursor(x, y);
        return;
      }
    }

    // Hotspots (checked before dialogue dismiss so clicking a hotspot always acts immediately)
    const hs = findHotspotAt(x, y);
    if (hs) {
      state.focusedHotspotIndex = -1;
      interactHotspot(state, hs.id);
      announceStatus(`Walking to ${hs.label}`);
      return;
    }

    // Dialogue box click closes/advances dialogue
    if (state.dialogue && inRect(x, y, UI_RECTS.dialogue)) {
      playClick();
      closeDialogue(state);
    }
  });

  window.addEventListener('keydown', (ev) => {
    if (ev.key === 'm' || ev.key === 'M') {
      toggleMute();
      return;
    }

    if (state.screen === SCREEN_TITLE) {
      if (ev.key === 'Enter' || ev.key === ' ') {
        ev.preventDefault();
        playClick();
        resetPuzzle(state, SCREEN_PLAY);
        announceStatus('Game started.');
      }
      return;
    }

    if (state.screen === SCREEN_END) {
      if (ev.key === 'Enter' || ev.key === ' ') {
        ev.preventDefault();
        playClick();
        resetPuzzle(state, SCREEN_PLAY);
        announceStatus('New game started.');
      }
      return;
    }

    if (ev.key === 'Tab') {
      ev.preventDefault();
      state.highlightHotspots = true;
      const dir = ev.shiftKey ? -1 : 1;
      if (state.focusedHotspotIndex < 0) {
        state.focusedHotspotIndex = dir > 0 ? 0 : HOTSPOTS.length - 1;
      } else {
        state.focusedHotspotIndex = (state.focusedHotspotIndex + dir + HOTSPOTS.length) % HOTSPOTS.length;
      }
      const focused = HOTSPOTS[state.focusedHotspotIndex];
      announceStatus(`Focused ${focused.label}`);
      return;
    }

    if (ev.key === 'Escape') {
      ev.preventDefault();
      if (state.dialogue) {
        closeDialogue(state);
        playClick();
      } else if (state.selectedItem) {
        state.selectedItem = null;
        playClick();
      } else {
        state.screen = SCREEN_TITLE;
        playClick();
      }
      return;
    }

    if (ev.key === '1') {
      if (selectInventoryItem(state, 'key')) playClick();
      return;
    }
    if (ev.key === '2') {
      if (selectInventoryItem(state, 'lantern')) playClick();
      return;
    }

    if (ev.key === 'Enter' || ev.key === ' ') {
      ev.preventDefault();
      if (ev.key === 'Enter' && state.focusedHotspotIndex >= 0) {
        const hs = HOTSPOTS[state.focusedHotspotIndex];
        interactHotspot(state, hs.id);
        announceStatus(`Walking to ${hs.label}`);
      } else if (state.dialogue) {
        closeDialogue(state);
        playClick();
      }
    }
  });
}
