// Game state, puzzle flags, NPC memory, inventory actions, and persistence.
import { COMPLETED_KEY, HOTSPOTS, SCREEN_END, SCREEN_PLAY, SCREEN_TITLE } from './config.js';
import { playFoghorn, playLamp, playPickup, playUnlock } from './audio.js';
import { closeDialogue, getMiraLine, getWrongUseLine, showDialogue } from './dialogue.js';
import { startWalk } from './walk.js';

export function readCompletedFlag() {
  try {
    return window.localStorage.getItem(COMPLETED_KEY) === '1';
  } catch {
    return false;
  }
}

export function writeCompletedFlag() {
  try {
    window.localStorage.setItem(COMPLETED_KEY, '1');
  } catch {
    // Storage unavailable (private mode or sandbox); keep in-memory flag only.
  }
}

export function createWorld() {
  const state = {
    screen: SCREEN_TITLE,
    elapsed: 0,
    playTime: 0,
    steps: 0,
    completedOnce: readCompletedFlag(),

    // Puzzle flags
    talkedToMira: false,
    hasKey: false,
    hasLantern: false,
    doorUnlocked: false,
    lampLit: false,
    ferryArrived: false,
    ferryProgress: 0, // 0 = offscreen, 1 = docked at gangplank
    endCardDelay: 0,

    // Inventory & UI
    selectedItem: null, // null | 'key' | 'lantern'
    hoveredHotspot: null,
    highlightHotspots: false,
    focusedHotspotIndex: -1,
    dialogue: null,
    dialogueLog: [],
    statusText: '',

    // Animation
    beamAngle: 0.28,
    wira: {
      x: 210,
      targetX: 210,
      facing: 1,
      walking: false,
      walkPhase: 0,
      pendingAction: null,
    },
  };
  return state;
}

export function resetPuzzle(state, nextScreen = SCREEN_PLAY) {
  state.screen = nextScreen;
  state.playTime = 0;
  state.steps = 0;
  state.talkedToMira = false;
  state.hasKey = false;
  state.hasLantern = false;
  state.doorUnlocked = false;
  state.lampLit = false;
  state.ferryArrived = false;
  state.ferryProgress = 0;
  state.endCardDelay = 0;
  state.selectedItem = null;
  state.hoveredHotspot = null;
  state.highlightHotspots = false;
  state.focusedHotspotIndex = -1;
  state.beamAngle = 0.28;
  state.wira.x = 210;
  state.wira.targetX = 210;
  state.wira.facing = 1;
  state.wira.walking = false;
  state.wira.walkPhase = 0;
  state.wira.pendingAction = null;
  closeDialogue(state);
  if (nextScreen === SCREEN_PLAY) {
    showDialogue(
      state,
      'Wira',
      'Dusk is falling over Senja Harbour. Better speak with Mira on the pier about the last ferry.'
    );
  }
}

export function stepWorld(state, dt) {
  state.elapsed += dt;
  if (state.screen === SCREEN_PLAY && !state.lampLit) {
    state.playTime += dt;
  }
  if (state.lampLit) {
    state.beamAngle = (state.beamAngle + dt * 0.65) % (Math.PI * 2);
    if (state.ferryProgress < 1) {
      state.ferryProgress = Math.min(1, state.ferryProgress + dt * 0.55);
      if (state.ferryProgress >= 1) {
        state.ferryArrived = true;
      }
    } else if (!state.ferryArrived) {
      state.ferryArrived = true;
    }
    if (state.ferryArrived && state.screen === SCREEN_PLAY) {
      state.endCardDelay += dt;
      if (state.endCardDelay >= 0.7) {
        state.screen = SCREEN_END;
        state.completedOnce = true;
        writeCompletedFlag();
      }
    }
  }
}

export function selectInventoryItem(state, itemId) {
  if (itemId === 'key' && !state.hasKey) return false;
  if (itemId === 'lantern' && !state.hasLantern) return false;
  state.selectedItem = state.selectedItem === itemId ? null : itemId;
  return true;
}

export function interactHotspot(state, hotspotId) {
  const hotspot = HOTSPOTS.find((h) => h.id === hotspotId);
  if (!hotspot || state.screen !== SCREEN_PLAY) return;

  startWalk(state, hotspot.walkX, () => {
    resolveHotspotAction(state, hotspot.id);
  });
}

export function resolveHotspotAction(state, hotspotId) {
  state.steps += 1;
  const item = state.selectedItem;

  // Handle using an inventory item on a hotspot
  if (item !== null) {
    if (item === 'key' && hotspotId === 'door') {
      if (state.doorUnlocked) {
        showDialogue(state, 'Wira', 'The lighthouse door is already unlocked.');
      } else {
        state.doorUnlocked = true;
        state.selectedItem = null;
        playUnlock();
        showDialogue(state, 'Wira', 'The Brass Key turns with a heavy clunk—the lighthouse door swings ajar!');
      }
      return;
    }

    if (item === 'lantern' && hotspotId === 'lamp') {
      if (state.lampLit) {
        showDialogue(state, 'Wira', 'The lighthouse beacon is already blazing across the dusk.');
      } else if (!state.doorUnlocked) {
        showDialogue(
          state,
          'Wira',
          'The lighthouse door below is still locked. Use the Brass Key on the door first!'
        );
      } else {
        state.lampLit = true;
        state.selectedItem = null;
        state.ferryProgress = 0.05;
        playLamp();
        playFoghorn();
        showDialogue(state, 'Mira', getMiraLine(state));
      }
      return;
    }

    if (item === 'lantern' && hotspotId === 'door' && !state.doorUnlocked) {
      showDialogue(state, 'Wira', 'The lighthouse door is locked tight. Try the Brass Key first.');
      return;
    }

    const wrong = getWrongUseLine(item, hotspotId);
    showDialogue(state, wrong.speaker, wrong.text);
    state.selectedItem = null;
    return;
  }

  // Direct hotspot interaction (no inventory item selected)
  switch (hotspotId) {
    case 'mira': {
      state.talkedToMira = true;
      showDialogue(state, 'Mira', getMiraLine(state));
      break;
    }
    case 'booth': {
      if (!state.hasKey) {
        state.hasKey = true;
        playPickup();
        showDialogue(state, 'Wira', 'Took the Brass Key from the ticket-booth hook.');
      } else {
        showDialogue(state, 'Wira', 'The ticket booth is shuttered for the night; only the empty hook remains.');
      }
      break;
    }
    case 'crate': {
      if (!state.hasLantern) {
        state.hasLantern = true;
        playPickup();
        showDialogue(state, 'Wira', 'Picked up the Oil Lantern from the fish crate—its reservoir is full.');
      } else {
        showDialogue(state, 'Wira', 'Salt-stained slats and crushed ice, nothing else inside the crate.');
      }
      break;
    }
    case 'door': {
      if (!state.doorUnlocked) {
        if (state.hasKey) {
          showDialogue(
            state,
            'Wira',
            'A heavy brass padlock holds the door shut. Select the Brass Key below and click the door.'
          );
        } else {
          showDialogue(
            state,
            'Wira',
            'The lighthouse door is locked with a brass padlock. Maybe a spare key hangs near the ticket booth.'
          );
        }
      } else {
        showDialogue(state, 'Wira', 'The timber door stands open, showing spiral stone steps up to the lamp room.');
      }
      break;
    }
    case 'lamp': {
      if (state.lampLit) {
        showDialogue(state, 'Wira', 'The lighthouse lamp blazes warmly, guiding the ferry home.');
      } else if (state.doorUnlocked && state.hasLantern) {
        showDialogue(
          state,
          'Wira',
          'The great lens is cold and dark. Select the Oil Lantern below and click the lamp to light it!'
        );
      } else if (state.doorUnlocked) {
        showDialogue(state, 'Wira', 'The lamp room is dark. It needs an oil lantern to light the beacon.');
      } else {
        showDialogue(
          state,
          'Wira',
          'The lighthouse lamp is dark high above the pier. Unlock the lighthouse door first.'
        );
      }
      break;
    }
    case 'gangplank': {
      if (state.lampLit) {
        showDialogue(state, 'Wira', 'The Senja Ferry is pulling right up to the gangplank!');
      } else {
        showDialogue(state, 'Wira', 'Dark ripples lap under the gangplank. No ferry will dock until the beacon is lit.');
      }
      break;
    }
    case 'notice': {
      showDialogue(
        state,
        'Notice Board',
        'SENJA HARBOUR TIMETABLE — Last Ferry: Dusk. "No vessel may approach while the lighthouse beacon is dark."'
      );
      break;
    }
    case 'cat': {
      showDialogue(
        state,
        'Harbour Cat',
        'The ginger cat purrs on its barrel, flicking one ear toward the lighthouse tower.'
      );
      break;
    }
    default:
      break;
  }
}
