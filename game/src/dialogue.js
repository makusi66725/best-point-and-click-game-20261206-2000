// Story dialogue lines, NPC memory responses, and dialogue log management.

export function showDialogue(state, speaker, text) {
  state.dialogue = { speaker, text };
  state.dialogueLog.push({ speaker, text, time: state.elapsed });
  if (state.dialogueLog.length > 40) state.dialogueLog.shift();
}

export function closeDialogue(state) {
  state.dialogue = null;
}

export function getMiraLine(state) {
  if (state.lampLit) {
    return "Look at that beam cut the dusk! I've signalled the ferry—she's steaming right up to the gangplank!";
  }
  if (state.doorUnlocked) {
    return "The door is open! Take the Oil Lantern up to the lighthouse lamp and light the beacon.";
  }
  if (state.hasKey && state.hasLantern) {
    return "You have both the Brass Key and the Oil Lantern. Unlock the lighthouse door with that key.";
  }
  if (state.hasKey) {
    return "You found the Brass Key by the ticket booth! You'll still need an oil lantern to light the tower.";
  }
  if (state.hasLantern) {
    return "That Oil Lantern will burn bright up top—now find the key to the lighthouse door.";
  }
  return "The last ferry turned back into the fog. Until the lighthouse lamp is lit, I can't call it in.";
}

export function getWrongUseLine(itemId, hotspotId) {
  if (itemId === 'key') {
    switch (hotspotId) {
      case 'crate':
        return { speaker: 'Wira', text: "The Brass Key doesn't fit the fish crate—it's meant for a proper lock." };
      case 'booth':
        return { speaker: 'Wira', text: 'The ticket booth is shut for the night; this key came from its hook.' };
      case 'lamp':
        return { speaker: 'Wira', text: "You can't unlock glass—the lamp needs a flame from the Oil Lantern." };
      case 'mira':
        return { speaker: 'Mira', text: "That's the lighthouse key, traveller—try it on the tower door." };
      case 'cat':
        return { speaker: 'Harbour Cat', text: 'The cat sniffs the brass key and turns its whiskers toward the lighthouse.' };
      case 'notice':
        return { speaker: 'Wira', text: 'No keyhole on the timetable board.' };
      case 'gangplank':
        return { speaker: 'Wira', text: 'The gangplank is just weathered timber—no lock to turn here.' };
      default:
        return { speaker: 'Wira', text: "The Brass Key doesn't work there." };
    }
  }

  if (itemId === 'lantern') {
    switch (hotspotId) {
      case 'door':
        return { speaker: 'Wira', text: 'No need to light the door—use the Oil Lantern on the lighthouse lamp at the top.' };
      case 'booth':
        return { speaker: 'Wira', text: 'The ticket booth is closed; the lighthouse needs this lantern more.' };
      case 'crate':
        return { speaker: 'Wira', text: 'I already took the Oil Lantern from this crate.' };
      case 'mira':
        return { speaker: 'Mira', text: 'Keep that lantern—take it up to the lighthouse lamp room!' };
      case 'cat':
        return { speaker: 'Harbour Cat', text: 'The cat blinks at the warm glass, then looks up toward the tower.' };
      case 'notice':
        return { speaker: 'Wira', text: 'I can read the timetable by the dusk sky without lighting it.' };
      case 'gangplank':
        return { speaker: 'Wira', text: 'A lantern on the gangplank is too low for the ferry to spot past the headland.' };
      default:
        return { speaker: 'Wira', text: "The Oil Lantern doesn't belong there." };
    }
  }

  return { speaker: 'Wira', text: "That doesn't seem to work here." };
}
