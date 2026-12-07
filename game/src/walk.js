// Wira's pier walk-to-hotspot movement with immediate re-targeting and action on arrival.
import { FIELD, WALK_SPEED } from './config.js';

export function startWalk(state, targetX, onArrive) {
  const clamped = Math.max(FIELD.minWalkX, Math.min(FIELD.maxWalkX, targetX));
  const wira = state.wira;
  if (Math.abs(wira.x - clamped) <= 6) {
    wira.x = clamped;
    wira.walking = false;
    wira.pendingAction = null;
    if (onArrive) onArrive();
    return;
  }
  wira.facing = clamped >= wira.x ? 1 : -1;
  wira.targetX = clamped;
  wira.walking = true;
  wira.pendingAction = onArrive || null;
}

export function stepWalk(state, dt) {
  const wira = state.wira;
  if (!wira.walking) return;
  const dx = wira.targetX - wira.x;
  const step = WALK_SPEED * dt;
  if (Math.abs(dx) <= step) {
    wira.x = wira.targetX;
    wira.walking = false;
    wira.walkPhase = 0;
    const action = wira.pendingAction;
    wira.pendingAction = null;
    if (action) action();
    return;
  }
  wira.facing = dx >= 0 ? 1 : -1;
  wira.x += wira.facing * step;
  wira.walkPhase += dt * 11;
}
