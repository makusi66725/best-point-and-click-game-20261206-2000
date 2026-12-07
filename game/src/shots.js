// The screenshot scenes behind ?shot=start|play|end|beam. Each one stages a real game
// state reachable by playing, deterministically, so the frame is what a short game really
// looks like and the same seed always gives the same frame.
import { SCREEN_END, SCREEN_PLAY, SCREEN_TITLE, STEP } from './config.js';
import { getMiraLine, showDialogue } from './dialogue.js';
import { resetPuzzle, stepWorld } from './world.js';

/** Advance the world `seconds` of fixed steps. */
function advance(state, seconds) {
  const steps = Math.round(seconds / STEP);
  for (let i = 0; i < steps; i += 1) stepWorld(state, STEP);
}

/**
 * Set `state` to the named scene: start (title over the harbour), play (mid-puzzle with
 * both inventory objects, the door open and Mira's line showing), end (lamp lit, ferry
 * docked, end card), beam (lamp lit, beam sweeping, ferry mid-approach). Any other name
 * is start.
 */
export function stageShot(name, state) {
  if (name === 'play') {
    resetPuzzle(state, SCREEN_PLAY);
    state.talkedToMira = true;
    state.hasKey = true;
    state.hasLantern = true;
    state.doorUnlocked = true;
    state.wira.x = 880;
    state.wira.targetX = 880;
    state.highlightHotspots = true;
    showDialogue(state, 'Mira', getMiraLine(state));
    advance(state, 3);
    return;
  }
  if (name === 'end') {
    resetPuzzle(state, SCREEN_PLAY);
    state.talkedToMira = true;
    state.hasKey = true;
    state.hasLantern = true;
    state.doorUnlocked = true;
    state.lampLit = true;
    state.ferryProgress = 0.05;
    showDialogue(state, 'Mira', getMiraLine(state));
    advance(state, 6);
    state.screen = SCREEN_END;
    state.completedOnce = true;
    state.steps = 6;
    state.playTime = 86;
    return;
  }
  if (name === 'beam') {
    resetPuzzle(state, SCREEN_PLAY);
    state.talkedToMira = true;
    state.hasKey = true;
    state.hasLantern = true;
    state.doorUnlocked = true;
    state.lampLit = true;
    state.ferryProgress = 0.45;
    state.wira.x = 640;
    state.wira.targetX = 640;
    showDialogue(state, 'Mira', getMiraLine(state));
    // Short advance only: the ferry must still be mid-approach, before it docks and
    // the end card appears (ferryProgress grows 0.55/s once the lamp is lit).
    advance(state, 0.8);
    return;
  }
  state.screen = SCREEN_TITLE;
  advance(state, 4);
}
