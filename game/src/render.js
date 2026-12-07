// Painted 2D canvas renderer for Senja Harbour: The Last Ferry (1280x720 logical playfield).
import {
  FIELD,
  FONT,
  HOTSPOTS,
  ITEMS,
  PALETTE,
  SCREEN_END,
  SCREEN_PLAY,
  SCREEN_TITLE,
  UI_FONT,
  UI_RECTS,
} from './config.js';
import { isMuted } from './audio.js';

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, r);
}

function drawKeyIcon(ctx, cx, cy, scale = 1) {
  ctx.save();
  ctx.translate(cx, cy);
  ctx.scale(scale, scale);
  ctx.strokeStyle = PALETTE.brass;
  ctx.fillStyle = PALETTE.brass;
  ctx.lineWidth = 3;
  // Bow
  ctx.beginPath();
  ctx.arc(-10, 0, 7, 0, Math.PI * 2);
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(-10, 0, 2.5, 0, Math.PI * 2);
  ctx.fillStyle = PALETTE.brassDark;
  ctx.fill();
  // Shaft & teeth
  ctx.fillStyle = PALETTE.brass;
  ctx.fillRect(-3, -2, 18, 4);
  ctx.fillRect(8, 2, 3, 6);
  ctx.fillRect(13, 2, 3, 4);
  ctx.restore();
}

function drawLanternIcon(ctx, cx, cy, scale = 1, lit = true) {
  ctx.save();
  ctx.translate(cx, cy);
  ctx.scale(scale, scale);
  // Handle
  ctx.strokeStyle = PALETTE.brass;
  ctx.lineWidth = 2.2;
  ctx.beginPath();
  ctx.arc(0, -10, 7, Math.PI, 0);
  ctx.stroke();
  // Cap
  ctx.fillStyle = '#5b3c2c';
  ctx.fillRect(-8, -10, 16, 4);
  // Glass body
  ctx.fillStyle = lit ? '#ffd875' : '#859bb5';
  ctx.fillRect(-6, -6, 12, 14);
  if (lit) {
    ctx.fillStyle = '#fff5cc';
    ctx.beginPath();
    ctx.ellipse(0, 1, 3, 5, 0, 0, Math.PI * 2);
    ctx.fill();
  }
  // Base & cage
  ctx.fillStyle = PALETTE.brassDark;
  ctx.fillRect(-8, 8, 16, 4);
  ctx.strokeStyle = PALETTE.brass;
  ctx.lineWidth = 1.5;
  ctx.strokeRect(-6, -6, 12, 14);
  ctx.restore();
}

function drawSkyAndSun(ctx, t) {
  const sky = ctx.createLinearGradient(0, 0, 0, FIELD.horizonY);
  sky.addColorStop(0, PALETTE.skyTop);
  sky.addColorStop(0.48, PALETTE.skyMid);
  sky.addColorStop(0.84, PALETTE.skyLow);
  sky.addColorStop(1, PALETTE.skyHorizon);
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, FIELD.width, FIELD.horizonY);

  // Subtle stars in upper dusk sky
  const stars = [
    [120, 44], [260, 72], [410, 38], [580, 62], [740, 34], [890, 56], [1080, 42], [1190, 78],
  ];
  for (let i = 0; i < stars.length; i += 1) {
    const [sx, sy] = stars[i];
    const alpha = 0.35 + 0.25 * Math.sin(t * 1.4 + i * 1.7);
    ctx.fillStyle = `rgba(255, 244, 220, ${alpha.toFixed(2)})`;
    ctx.beginPath();
    ctx.arc(sx, sy, 1.5, 0, Math.PI * 2);
    ctx.fill();
  }

  // Low setting sun + warm dusk halo
  const sunX = 330;
  const sunY = 304;
  const glow = ctx.createRadialGradient(sunX, sunY, 12, sunX, sunY, 150);
  glow.addColorStop(0, 'rgba(255, 232, 166, 0.85)');
  glow.addColorStop(0.35, 'rgba(247, 164, 90, 0.38)');
  glow.addColorStop(1, 'rgba(247, 164, 90, 0)');
  ctx.fillStyle = glow;
  ctx.beginPath();
  ctx.arc(sunX, sunY, 150, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = PALETTE.sunCore;
  ctx.beginPath();
  ctx.arc(sunX, sunY, 34, 0, Math.PI * 2);
  ctx.fill();

  // Painted dusk clouds
  const clouds = [
    { x: 140, y: 128, w: 170, h: 24, speed: 4 },
    { x: 520, y: 98, w: 220, h: 26, speed: 3 },
    { x: 790, y: 150, w: 190, h: 22, speed: 3.5 },
  ];
  for (const c of clouds) {
    const cx = ((c.x + t * c.speed) % (FIELD.width + 240)) - 120;
    ctx.fillStyle = 'rgba(242, 156, 108, 0.24)';
    roundRect(ctx, cx, c.y, c.w, c.h, 12);
    ctx.fill();
    ctx.fillStyle = 'rgba(84, 54, 92, 0.28)';
    roundRect(ctx, cx + 18, c.y + 8, c.w - 30, c.h - 6, 10);
    ctx.fill();
  }

  // Gulls gliding across the dusk sky
  const gulls = [
    { x: 210, y: 110, s: 1 },
    { x: 256, y: 132, s: 0.8 },
    { x: 640, y: 92, s: 0.9 },
    { x: 690, y: 114, s: 0.75 },
    { x: 1120, y: 120, s: 0.85 },
  ];
  ctx.strokeStyle = '#261f36';
  ctx.lineWidth = 2;
  for (let i = 0; i < gulls.length; i += 1) {
    const g = gulls[i];
    const gx = ((g.x + t * (12 + i * 2)) % (FIELD.width + 80)) - 40;
    const flap = Math.sin(t * 3.2 + i * 1.3) * 4;
    ctx.beginPath();
    ctx.moveTo(gx - 12 * g.s, g.y + flap);
    ctx.quadraticCurveTo(gx - 5 * g.s, g.y - 6 * g.s, gx, g.y);
    ctx.quadraticCurveTo(gx + 5 * g.s, g.y - 6 * g.s, gx + 12 * g.s, g.y + flap);
    ctx.stroke();
  }
}

function drawHeadlandsAndBoats(ctx, t) {
  // Far headland
  ctx.fillStyle = PALETTE.headlandFar;
  ctx.beginPath();
  ctx.moveTo(0, FIELD.horizonY);
  ctx.lineTo(0, 316);
  ctx.quadraticCurveTo(130, 294, 240, 330);
  ctx.quadraticCurveTo(420, 318, 570, 344);
  ctx.lineTo(760, 350);
  ctx.lineTo(760, FIELD.horizonY);
  ctx.closePath();
  ctx.fill();

  // Right headland behind lighthouse
  ctx.fillStyle = PALETTE.headlandNear;
  ctx.beginPath();
  ctx.moveTo(790, FIELD.horizonY);
  ctx.quadraticCurveTo(930, 292, 1080, 310);
  ctx.quadraticCurveTo(1200, 318, 1280, 296);
  ctx.lineTo(1280, FIELD.horizonY);
  ctx.closePath();
  ctx.fill();

  // Distant moored fishing boats
  const boats = [
    { x: 195, y: 376, scale: 0.9, phase: 0 },
    { x: 525, y: 368, scale: 0.72, phase: 1.8 },
  ];
  for (const b of boats) {
    const bob = Math.sin(t * 1.7 + b.phase) * 2.2;
    ctx.save();
    ctx.translate(b.x, b.y + bob);
    ctx.scale(b.scale, b.scale);
    // Hull
    ctx.fillStyle = '#23283d';
    ctx.beginPath();
    ctx.moveTo(-34, 0);
    ctx.lineTo(34, 0);
    ctx.lineTo(24, 13);
    ctx.lineTo(-26, 13);
    ctx.closePath();
    ctx.fill();
    // Cabin & mast
    ctx.fillStyle = '#3c384a';
    ctx.fillRect(-14, -10, 22, 10);
    ctx.strokeStyle = '#3c384a';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(10, 0);
    ctx.lineTo(10, -28);
    ctx.stroke();
    // Warm cabin porthole
    ctx.fillStyle = '#f8c973';
    ctx.fillRect(-8, -7, 6, 4);
    ctx.restore();
  }
}

function drawSeaAndReflections(ctx, t, state) {
  const sea = ctx.createLinearGradient(0, FIELD.horizonY, 0, FIELD.height);
  sea.addColorStop(0, PALETTE.seaTop);
  sea.addColorStop(0.5, '#132038');
  sea.addColorStop(1, PALETTE.seaBottom);
  ctx.fillStyle = sea;
  ctx.fillRect(0, FIELD.horizonY, FIELD.width, FIELD.height - FIELD.horizonY);

  // Sun reflection shimmer column
  for (let i = 0; i < 16; i += 1) {
    const ry = FIELD.horizonY + 8 + i * 11;
    const width = 56 - i * 2 + Math.sin(t * 2.5 + i) * 8;
    const rx = 330 - width / 2 + Math.sin(t * 1.9 + i * 0.7) * 6;
    ctx.fillStyle = `rgba(248, 188, 106, ${(0.28 - i * 0.013).toFixed(3)})`;
    ctx.fillRect(rx, ry, Math.max(10, width), 3);
  }

  // Gentle sea ripples
  ctx.strokeStyle = 'rgba(130, 165, 210, 0.16)';
  ctx.lineWidth = 1.5;
  for (let i = 0; i < 14; i += 1) {
    const wy = FIELD.horizonY + 18 + i * 16;
    const wx = ((i * 173 + t * (10 + (i % 3) * 4)) % FIELD.width) - 60;
    ctx.beginPath();
    ctx.moveTo(wx, wy);
    ctx.lineTo(wx + 70 + (i % 4) * 18, wy);
    ctx.stroke();
  }

  // Lighthouse beam reflection on water when lit
  if (state.lampLit) {
    const sweep = Math.sin(state.beamAngle);
    const rx = 560 + sweep * 260;
    const beamRef = ctx.createLinearGradient(rx - 140, 360, rx + 140, 440);
    beamRef.addColorStop(0, 'rgba(255, 224, 130, 0)');
    beamRef.addColorStop(0.5, 'rgba(255, 224, 130, 0.24)');
    beamRef.addColorStop(1, 'rgba(255, 224, 130, 0)');
    ctx.fillStyle = beamRef;
    ctx.fillRect(rx - 140, 362, 280, 72);
  }
}

function drawLighthouseAndBeam(ctx, t, state) {
  const cx = 955;
  const baseY = 446;

  // Rocky breakwater mound
  ctx.fillStyle = '#252636';
  ctx.beginPath();
  ctx.moveTo(855, 456);
  ctx.quadraticCurveTo(905, 416, 960, 422);
  ctx.quadraticCurveTo(1035, 418, 1085, 456);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#36384c';
  ctx.beginPath();
  ctx.ellipse(955, 444, 68, 14, 0, 0, Math.PI * 2);
  ctx.fill();

  // Sweeping light beam (behind/around lantern room)
  if (state.lampLit) {
    const lampX = cx;
    const lampY = 166;
    const dir = Math.cos(state.beamAngle) >= 0 ? -1 : -1;
    const tilt = Math.sin(state.beamAngle) * 0.22;
    ctx.save();
    ctx.translate(lampX, lampY);
    ctx.rotate(tilt);

    // Main left-sweeping beam across harbour & sky
    const grad = ctx.createLinearGradient(0, 0, -960, 120);
    grad.addColorStop(0, 'rgba(255, 236, 158, 0.56)');
    grad.addColorStop(0.45, 'rgba(255, 224, 132, 0.20)');
    grad.addColorStop(1, 'rgba(255, 224, 132, 0)');
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.moveTo(-12, -10);
    ctx.lineTo(-960 * Math.abs(dir), -165);
    ctx.lineTo(-960 * Math.abs(dir), 225);
    ctx.lineTo(-12, 10);
    ctx.closePath();
    ctx.fill();

    // Secondary right-side beam
    const gradR = ctx.createLinearGradient(0, 0, 340, 20);
    gradR.addColorStop(0, 'rgba(255, 236, 158, 0.42)');
    gradR.addColorStop(1, 'rgba(255, 224, 132, 0)');
    ctx.fillStyle = gradR;
    ctx.beginPath();
    ctx.moveTo(12, -10);
    ctx.lineTo(360, -85);
    ctx.lineTo(360, 105);
    ctx.lineTo(12, 10);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }

  // Lighthouse tapered tower
  ctx.fillStyle = PALETTE.stoneLight;
  ctx.beginPath();
  ctx.moveTo(cx - 46, baseY);
  ctx.lineTo(cx - 28, 198);
  ctx.lineTo(cx + 28, 198);
  ctx.lineTo(cx + 46, baseY);
  ctx.closePath();
  ctx.fill();

  // Shaded right edge of tower for painterly volume
  ctx.fillStyle = 'rgba(38, 44, 68, 0.24)';
  ctx.beginPath();
  ctx.moveTo(cx + 8, baseY);
  ctx.lineTo(cx + 6, 198);
  ctx.lineTo(cx + 28, 198);
  ctx.lineTo(cx + 46, baseY);
  ctx.closePath();
  ctx.fill();

  // Crimson-terracotta nautical band
  ctx.fillStyle = PALETTE.crimson;
  ctx.beginPath();
  ctx.moveTo(cx - 38, 338);
  ctx.lineTo(cx - 33, 274);
  ctx.lineTo(cx + 33, 274);
  ctx.lineTo(cx + 38, 338);
  ctx.closePath();
  ctx.fill();

  // Spiral-staircase slit windows
  ctx.fillStyle = '#252b3d';
  roundRect(ctx, cx - 5, 234, 10, 20, 4);
  ctx.fill();
  roundRect(ctx, cx - 5, 296, 10, 22, 4);
  ctx.fill();

  // Gallery deck & iron railing
  ctx.fillStyle = '#33384a';
  ctx.fillRect(cx - 36, 192, 72, 9);
  ctx.strokeStyle = '#222636';
  ctx.lineWidth = 2;
  ctx.strokeRect(cx - 35, 178, 70, 14);
  for (let rx = cx - 25; rx <= cx + 25; rx += 12.5) {
    ctx.beginPath();
    ctx.moveTo(rx, 178);
    ctx.lineTo(rx, 192);
    ctx.stroke();
  }

  // Lamp room (glass lantern housing)
  ctx.fillStyle = state.lampLit ? '#ffe58f' : '#4a5c78';
  ctx.fillRect(cx - 22, 146, 44, 42);
  if (state.lampLit) {
    const halo = ctx.createRadialGradient(cx, 166, 4, cx, 166, 68);
    halo.addColorStop(0, 'rgba(255, 250, 205, 0.95)');
    halo.addColorStop(0.5, 'rgba(255, 212, 112, 0.42)');
    halo.addColorStop(1, 'rgba(255, 212, 112, 0)');
    ctx.fillStyle = halo;
    ctx.beginPath();
    ctx.arc(cx, 166, 68, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.strokeStyle = '#242938';
  ctx.lineWidth = 2.5;
  ctx.strokeRect(cx - 22, 146, 44, 42);
  ctx.beginPath();
  ctx.moveTo(cx - 8, 146);
  ctx.lineTo(cx - 8, 188);
  ctx.moveTo(cx + 8, 146);
  ctx.lineTo(cx + 8, 188);
  ctx.stroke();

  // Copper cupola roof & finial
  ctx.fillStyle = PALETTE.crimson;
  ctx.beginPath();
  ctx.moveTo(cx - 28, 146);
  ctx.quadraticCurveTo(cx, 118, cx + 28, 146);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = PALETTE.brass;
  ctx.fillRect(cx - 2, 116, 4, 14);

  // Lighthouse Door at base
  const doorX = cx - 20;
  const doorY = baseY - 64;
  ctx.fillStyle = '#261b18';
  roundRect(ctx, doorX - 4, doorY - 4, 48, 68, [22, 22, 0, 0]);
  ctx.fill();

  if (state.doorUnlocked) {
    // Open doorway with warm interior glow
    const inner = ctx.createLinearGradient(doorX, doorY, doorX, baseY);
    inner.addColorStop(0, '#ffd47a');
    inner.addColorStop(1, '#8c5a2b');
    ctx.fillStyle = inner;
    roundRect(ctx, doorX, doorY, 40, 64, [18, 18, 0, 0]);
    ctx.fill();
    // Swung-open wooden door leaf on right
    ctx.fillStyle = '#633c26';
    ctx.fillRect(doorX + 34, doorY + 4, 12, 60);
  } else {
    // Locked heavy timber door with brass padlock
    ctx.fillStyle = '#5c3824';
    roundRect(ctx, doorX, doorY, 40, 64, [18, 18, 0, 0]);
    ctx.fill();
    ctx.strokeStyle = '#2e1b12';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(cx, doorY + 4);
    ctx.lineTo(cx, baseY);
    ctx.stroke();
    // Brass padlock
    ctx.fillStyle = PALETTE.brass;
    ctx.fillRect(doorX + 26, doorY + 34, 10, 11);
    ctx.strokeStyle = PALETTE.brass;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(doorX + 31, doorY + 34, 4, Math.PI, 0);
    ctx.stroke();
  }

  // Subtle pulse on lamp when dark & ready to light
  if (!state.lampLit && state.doorUnlocked) {
    const pulse = 0.25 + 0.2 * Math.sin(t * 3.5);
    ctx.strokeStyle = `rgba(255, 224, 130, ${pulse.toFixed(2)})`;
    ctx.lineWidth = 3;
    roundRect(ctx, cx - 28, 140, 56, 54, 8);
    ctx.stroke();
  }
}

function drawFerry(ctx, t, state) {
  if (!state.lampLit || state.ferryProgress <= 0) return;
  const ease = 1 - Math.pow(1 - state.ferryProgress, 3);
  const fx = -240 + ease * 270; // arrives at x = 30 beside gangplank
  const fy = 420 + Math.sin(t * 2.1) * 2.5;

  ctx.save();
  ctx.translate(fx, fy);

  // Wake ripples
  ctx.strokeStyle = 'rgba(215, 235, 255, 0.35)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(-140, 26);
  ctx.lineTo(130, 26);
  ctx.stroke();

  // Ferry hull
  ctx.fillStyle = '#23324a';
  ctx.beginPath();
  ctx.moveTo(-135, 0);
  ctx.lineTo(125, 0);
  ctx.lineTo(106, 26);
  ctx.lineTo(-118, 26);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = PALETTE.crimson;
  ctx.fillRect(-124, 14, 236, 7);

  // Cream upper deck & wheelhouse
  ctx.fillStyle = '#e7dfd0';
  roundRect(ctx, -98, -32, 194, 32, 6);
  ctx.fill();
  ctx.fillStyle = '#d3cab8';
  roundRect(ctx, -36, -58, 76, 26, 5);
  ctx.fill();

  // Smokestack
  ctx.fillStyle = '#333b4d';
  ctx.fillRect(14, -76, 16, 20);
  ctx.fillStyle = PALETTE.crimson;
  ctx.fillRect(14, -70, 16, 6);

  // Warm illuminated portholes & cabin windows
  ctx.fillStyle = '#ffd573';
  for (let px = -78; px <= 68; px += 28) {
    roundRect(ctx, px, -22, 16, 12, 3);
    ctx.fill();
  }
  roundRect(ctx, -22, -50, 48, 12, 3);
  ctx.fill();

  // Bow lantern
  ctx.fillStyle = '#fff0a8';
  ctx.beginPath();
  ctx.arc(118, -8, 4.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function drawPierAndProps(ctx, t, state) {
  // Timber pilings under pier
  ctx.fillStyle = PALETTE.pierDark;
  for (let px = 88; px <= 930; px += 118) {
    ctx.fillRect(px, FIELD.pierTopY + 34, 18, 96);
  }

  // Wooden pier deck
  const pierGrad = ctx.createLinearGradient(0, FIELD.pierTopY, 0, FIELD.pierBottomY);
  pierGrad.addColorStop(0, PALETTE.pierLight);
  pierGrad.addColorStop(0.5, PALETTE.pierMid);
  pierGrad.addColorStop(1, PALETTE.pierDark);
  ctx.fillStyle = pierGrad;
  ctx.beginPath();
  ctx.moveTo(56, FIELD.pierTopY + 12);
  ctx.lineTo(940, FIELD.pierTopY + 12);
  ctx.lineTo(985, FIELD.pierBottomY);
  ctx.lineTo(24, FIELD.pierBottomY);
  ctx.closePath();
  ctx.fill();

  // Plank seams
  ctx.strokeStyle = 'rgba(24, 15, 10, 0.45)';
  ctx.lineWidth = 1.5;
  for (let x = 76; x < 950; x += 38) {
    ctx.beginPath();
    ctx.moveTo(x, FIELD.pierTopY + 12);
    ctx.lineTo(x - 16, FIELD.pierBottomY);
    ctx.stroke();
  }
  // Front pier beam
  ctx.fillStyle = '#332118';
  ctx.fillRect(24, FIELD.pierBottomY - 12, 962, 14);

  // 1. Gangplank (left edge of pier)
  ctx.fillStyle = '#755039';
  ctx.beginPath();
  ctx.moveTo(66, 464);
  ctx.lineTo(188, 452);
  ctx.lineTo(194, 492);
  ctx.lineTo(72, 508);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = '#3d281c';
  ctx.lineWidth = 2;
  ctx.stroke();
  // Gangplank cleats & mooring bollard
  for (let cx = 86; cx <= 176; cx += 22) {
    ctx.beginPath();
    ctx.moveTo(cx, 462);
    ctx.lineTo(cx + 4, 502);
    ctx.stroke();
  }
  ctx.fillStyle = '#333a4a';
  roundRect(ctx, 182, 444, 16, 26, 4);
  ctx.fill();
  ctx.fillStyle = '#c9a66b';
  ctx.fillRect(180, 458, 20, 4);

  // 2. Notice Board
  ctx.fillStyle = '#472f21';
  ctx.fillRect(280, 405, 10, 48);
  ctx.fillStyle = '#5c3c29';
  roundRect(ctx, 246, 372, 78, 52, 4);
  ctx.fill();
  ctx.strokeStyle = '#2d1c13';
  ctx.lineWidth = 2;
  ctx.stroke();
  // Timetable parchment
  ctx.fillStyle = '#efe3c6';
  ctx.fillRect(256, 380, 58, 36);
  ctx.fillStyle = '#6c4d3b';
  ctx.fillRect(262, 386, 44, 4);
  ctx.fillStyle = '#8b6f5c';
  ctx.fillRect(262, 395, 36, 3);
  ctx.fillRect(262, 402, 42, 3);
  ctx.fillRect(262, 409, 30, 3);

  // 3. Ticket Booth
  ctx.fillStyle = '#3d4f5e';
  roundRect(ctx, 376, 344, 106, 108, 4);
  ctx.fill();
  // Booth pitched roof & striped awning
  ctx.fillStyle = '#293542';
  ctx.beginPath();
  ctx.moveTo(366, 348);
  ctx.lineTo(429, 316);
  ctx.lineTo(492, 348);
  ctx.closePath();
  ctx.fill();
  // Awning stripes
  for (let i = 0; i < 6; i += 1) {
    ctx.fillStyle = i % 2 === 0 ? PALETTE.crimson : '#ece2cf';
    ctx.fillRect(374 + i * 18.5, 352, 18.5, 16);
  }
  // Service window
  ctx.fillStyle = '#202634';
  roundRect(ctx, 396, 376, 56, 42, 4);
  ctx.fill();
  ctx.fillStyle = '#735038';
  ctx.fillRect(390, 416, 68, 8);
  // Brass hook & Brass Key (visible until picked up!)
  ctx.strokeStyle = PALETTE.brass;
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  ctx.arc(468, 394, 4, 0, Math.PI);
  ctx.stroke();
  if (!state.hasKey) {
    drawKeyIcon(ctx, 468, 408, 0.72);
  }

  // 4. Fish Crate & Oil Lantern
  ctx.fillStyle = '#7a5438';
  roundRect(ctx, 532, 434, 74, 34, 3);
  ctx.fill();
  ctx.strokeStyle = '#402a1b';
  ctx.lineWidth = 2;
  ctx.strokeRect(532, 434, 74, 34);
  ctx.beginPath();
  ctx.moveTo(532, 446);
  ctx.lineTo(606, 446);
  ctx.moveTo(532, 458);
  ctx.lineTo(606, 458);
  ctx.stroke();
  // Oil Lantern resting on crate until picked up
  if (!state.hasLantern) {
    drawLanternIcon(ctx, 569, 422, 0.95, true);
  }

  // 5. Harbour Cat on a small barrel
  ctx.fillStyle = '#5c3c29';
  roundRect(ctx, 646, 442, 38, 26, 5);
  ctx.fill();
  ctx.strokeStyle = '#2e1d13';
  ctx.strokeRect(646, 442, 38, 26);
  // Cat body
  ctx.fillStyle = '#d9843b';
  ctx.beginPath();
  ctx.ellipse(665, 434, 13, 10, 0, 0, Math.PI * 2);
  ctx.fill();
  // Cat head & ears
  ctx.beginPath();
  ctx.arc(673, 424, 7.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();
  ctx.moveTo(667, 419);
  ctx.lineTo(669, 411);
  ctx.lineTo(673, 417);
  ctx.moveTo(674, 417);
  ctx.lineTo(678, 411);
  ctx.lineTo(680, 419);
  ctx.fill();
  // Flicking tail
  const tailSwing = Math.sin(t * 2.8) * 5;
  ctx.strokeStyle = '#d9843b';
  ctx.lineWidth = 3.5;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(654, 436);
  ctx.quadraticCurveTo(642, 430 + tailSwing, 645, 420 + tailSwing * 0.5);
  ctx.stroke();
  ctx.lineCap = 'butt';
}

function drawMira(ctx, t, state) {
  const x = 772;
  const y = 466;
  const bob = Math.sin(t * 2.1) * 1.2;

  ctx.save();
  ctx.translate(x, y + bob);

  // Soft pier shadow
  ctx.fillStyle = 'rgba(10, 12, 20, 0.35)';
  ctx.beginPath();
  ctx.ellipse(0, 2, 22, 6, 0, 0, Math.PI * 2);
  ctx.fill();

  // Boots
  ctx.fillStyle = '#1b1d26';
  ctx.fillRect(-10, -14, 8, 14);
  ctx.fillRect(3, -14, 8, 14);

  // Long sea-coat (distinctive silhouette)
  ctx.fillStyle = '#244659';
  ctx.beginPath();
  ctx.moveTo(-14, -76);
  ctx.lineTo(14, -76);
  ctx.lineTo(22, -12);
  ctx.lineTo(-22, -12);
  ctx.closePath();
  ctx.fill();

  // Warm scarf
  ctx.fillStyle = '#d47448';
  roundRect(ctx, -11, -82, 22, 10, 4);
  ctx.fill();

  // Head
  ctx.fillStyle = '#e7c19e';
  ctx.beginPath();
  ctx.arc(0, -94, 11, 0, Math.PI * 2);
  ctx.fill();

  // Wide-brim ferry keeper hat (signature silhouette)
  ctx.fillStyle = '#1e2736';
  ctx.beginPath();
  ctx.ellipse(0, -101, 24, 5.5, -0.06, 0, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();
  ctx.moveTo(-12, -101);
  ctx.lineTo(-9, -116);
  ctx.lineTo(9, -116);
  ctx.lineTo(12, -101);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = PALETTE.brass;
  ctx.fillRect(-11, -105, 22, 3);

  // Arm: waves cheerfully once lamp is lit!
  ctx.strokeStyle = '#244659';
  ctx.lineWidth = 7;
  ctx.lineCap = 'round';
  ctx.beginPath();
  if (state.lampLit) {
    const wave = Math.sin(t * 7) * 8;
    ctx.moveTo(-12, -70);
    ctx.lineTo(-28, -96 + wave);
  } else {
    ctx.moveTo(-12, -70);
    ctx.lineTo(-20, -48);
  }
  ctx.stroke();
  ctx.lineCap = 'butt';
  ctx.restore();
}

function drawWira(ctx, t, state) {
  const { x, facing, walking, walkPhase } = state.wira;
  const y = FIELD.walkY + 4;
  const stride = walking ? Math.sin(walkPhase) * 8 : 0;
  const bob = walking ? Math.abs(Math.sin(walkPhase)) * 3 : Math.sin(t * 2.4) * 1;

  ctx.save();
  ctx.translate(x, y - bob);
  ctx.scale(facing, 1);

  // Shadow
  ctx.fillStyle = 'rgba(10, 12, 20, 0.35)';
  ctx.beginPath();
  ctx.ellipse(0, bob + 2, 18, 5, 0, 0, Math.PI * 2);
  ctx.fill();

  // Legs
  ctx.strokeStyle = '#22283a';
  ctx.lineWidth = 6.5;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(-4, -30);
  ctx.lineTo(-4 - stride, -3);
  ctx.moveTo(4, -30);
  ctx.lineTo(4 + stride, -3);
  ctx.stroke();

  // Mustard-ochre traveller jacket
  ctx.fillStyle = '#cf8c3c';
  roundRect(ctx, -12, -68, 24, 40, 6);
  ctx.fill();

  // Satchel strap & bag
  ctx.strokeStyle = '#5b3924';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(-8, -66);
  ctx.lineTo(10, -40);
  ctx.stroke();
  ctx.fillStyle = '#6c442a';
  roundRect(ctx, -14, -46, 12, 14, 3);
  ctx.fill();

  // Head & tousled hair
  ctx.fillStyle = '#e5be9a';
  ctx.beginPath();
  ctx.arc(0, -80, 10.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#251e28';
  ctx.beginPath();
  ctx.arc(-1, -83, 11, Math.PI * 0.9, Math.PI * 2.05);
  ctx.fill();

  ctx.lineCap = 'butt';
  ctx.restore();
}

function drawHotspotOverlays(ctx, t, state) {
  if (state.screen !== SCREEN_PLAY) return;

  for (let i = 0; i < HOTSPOTS.length; i += 1) {
    const h = HOTSPOTS[i];
    const isHovered = state.hoveredHotspot && state.hoveredHotspot.id === h.id;
    const isFocused = state.focusedHotspotIndex === i;
    const showBox = state.highlightHotspots || isHovered || isFocused;
    if (!showBox) continue;

    const pulse = 0.65 + 0.25 * Math.sin(t * 5 + i);
    ctx.save();
    ctx.strokeStyle = isHovered || isFocused
      ? `rgba(255, 224, 130, ${pulse.toFixed(2)})`
      : 'rgba(255, 212, 112, 0.55)';
    ctx.lineWidth = isHovered || isFocused ? 2.5 : 1.5;
    if (!isHovered && !isFocused) ctx.setLineDash([5, 4]);
    roundRect(ctx, h.x, h.y, h.w, h.h, 8);
    ctx.stroke();
    ctx.setLineDash([]);

    // Label pill
    const itemName = state.selectedItem === 'key' ? 'Brass Key' : state.selectedItem === 'lantern' ? 'Oil Lantern' : null;
    const labelText = (isHovered || isFocused) && itemName ? `Use ${itemName} on ${h.label}` : h.label;
    ctx.font = `600 13px ${UI_FONT}`;
    const tw = ctx.measureText(labelText).width;
    const pw = tw + 18;
    const px = Math.max(12, Math.min(FIELD.width - pw - 12, h.x + h.w / 2 - pw / 2));
    const py = Math.max(12, h.y - 30);

    ctx.fillStyle = 'rgba(15, 22, 38, 0.90)';
    roundRect(ctx, px, py, pw, 24, 6);
    ctx.fill();
    ctx.strokeStyle = PALETTE.panelBorder;
    ctx.lineWidth = 1.2;
    ctx.stroke();

    ctx.fillStyle = PALETTE.highlight;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(labelText, px + pw / 2, py + 12.5);
    ctx.restore();
  }
}

function wrapText(ctx, text, maxWidth) {
  const words = text.split(' ');
  const lines = [];
  let current = '';
  for (const word of words) {
    const test = current ? `${current} ${word}` : word;
    if (ctx.measureText(test).width > maxWidth && current) {
      lines.push(current);
      current = word;
    } else {
      current = test;
    }
  }
  if (current) lines.push(current);
  return lines;
}

function drawHudAndInventory(ctx, state) {
  // Top-left subtle scene badge
  ctx.save();
  ctx.fillStyle = 'rgba(15, 22, 38, 0.72)';
  roundRect(ctx, 18, 18, 250, 34, 8);
  ctx.fill();
  ctx.strokeStyle = 'rgba(215, 165, 91, 0.55)';
  ctx.lineWidth = 1;
  ctx.stroke();
  ctx.fillStyle = PALETTE.text;
  ctx.font = `600 14px ${FONT}`;
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.fillText('Senja Harbour  •  Dusk', 32, 35);

  // Top-right Hint (Tab) & Mute buttons
  const { hintBtn, muteBtn } = UI_RECTS;
  ctx.fillStyle = state.highlightHotspots ? 'rgba(215, 165, 91, 0.25)' : 'rgba(15, 22, 38, 0.78)';
  roundRect(ctx, hintBtn.x, hintBtn.y, hintBtn.w, hintBtn.h, 8);
  ctx.fill();
  ctx.strokeStyle = PALETTE.panelBorder;
  ctx.stroke();
  ctx.fillStyle = PALETTE.text;
  ctx.font = `600 13px ${UI_FONT}`;
  ctx.textAlign = 'center';
  ctx.fillText('[Tab] Hotspots', hintBtn.x + hintBtn.w / 2, hintBtn.y + 17);

  ctx.fillStyle = 'rgba(15, 22, 38, 0.78)';
  roundRect(ctx, muteBtn.x, muteBtn.y, muteBtn.w, muteBtn.h, 8);
  ctx.fill();
  ctx.strokeStyle = PALETTE.panelBorder;
  ctx.stroke();
  ctx.fillStyle = PALETTE.text;
  ctx.fillText(isMuted() ? '[M] Sound: Off' : '[M] Sound: On', muteBtn.x + muteBtn.w / 2, muteBtn.y + 17);

  // Dialogue Box
  if (state.dialogue) {
    const d = UI_RECTS.dialogue;
    ctx.fillStyle = PALETTE.panelBg;
    roundRect(ctx, d.x, d.y, d.w, d.h, 10);
    ctx.fill();
    ctx.strokeStyle = PALETTE.panelBorder;
    ctx.lineWidth = 2;
    ctx.stroke();

    // Speaker badge
    ctx.font = `700 14px ${UI_FONT}`;
    const sw = ctx.measureText(state.dialogue.speaker).width + 24;
    ctx.fillStyle = PALETTE.panelBorder;
    roundRect(ctx, d.x + 16, d.y - 13, sw, 24, 6);
    ctx.fill();
    ctx.fillStyle = '#181c28';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(state.dialogue.speaker, d.x + 16 + sw / 2, d.y - 1);

    // Dialogue text
    ctx.fillStyle = PALETTE.text;
    ctx.font = `18px ${FONT}`;
    ctx.textAlign = 'left';
    ctx.textBaseline = 'top';
    const lines = wrapText(ctx, state.dialogue.text, d.w - 48);
    for (let i = 0; i < Math.min(2, lines.length); i += 1) {
      ctx.fillText(lines[i], d.x + 22, d.y + 18 + i * 24);
    }

    // Subtle continue hint
    ctx.fillStyle = PALETTE.muted;
    ctx.font = `12px ${UI_FONT}`;
    ctx.textAlign = 'right';
    ctx.textBaseline = 'bottom';
    ctx.fillText('Click / Space to continue', d.x + d.w - 16, d.y + d.h - 8);
  }

  // Always-visible Inventory Strip at bottom
  const strip = UI_RECTS.invStrip;
  ctx.fillStyle = PALETTE.panelBg;
  roundRect(ctx, strip.x, strip.y, strip.w, strip.h, 12);
  ctx.fill();
  ctx.strokeStyle = PALETTE.panelBorder;
  ctx.lineWidth = 2;
  ctx.stroke();

  const owned = [state.hasKey, state.hasLantern];
  for (let i = 0; i < ITEMS.length; i += 1) {
    const slot = UI_RECTS.invSlots[i];
    const item = ITEMS[i];
    const hasItem = owned[i];
    const isSelected = state.selectedItem === item.id;

    ctx.fillStyle = isSelected
      ? 'rgba(227, 180, 90, 0.24)'
      : hasItem
      ? 'rgba(34, 46, 70, 0.90)'
      : 'rgba(18, 25, 42, 0.65)';
    roundRect(ctx, slot.x, slot.y, slot.w, slot.h, 8);
    ctx.fill();

    ctx.strokeStyle = isSelected ? PALETTE.highlight : hasItem ? PALETTE.panelBorder : 'rgba(174, 183, 201, 0.35)';
    ctx.lineWidth = isSelected ? 2.5 : 1.4;
    if (!hasItem) ctx.setLineDash([4, 4]);
    ctx.stroke();
    ctx.setLineDash([]);

    if (hasItem) {
      if (item.id === 'key') drawKeyIcon(ctx, slot.x + 32, slot.y + 29, 1.05);
      else drawLanternIcon(ctx, slot.x + 32, slot.y + 29, 1.05, true);

      ctx.fillStyle = isSelected ? PALETTE.highlight : PALETTE.text;
      ctx.font = `600 15px ${UI_FONT}`;
      ctx.textAlign = 'left';
      ctx.textBaseline = 'middle';
      ctx.fillText(item.shortLabel, slot.x + 60, slot.y + 23);

      ctx.fillStyle = isSelected ? PALETTE.highlight : PALETTE.muted;
      ctx.font = `12px ${UI_FONT}`;
      ctx.fillText(isSelected ? 'Selected — click target' : `[${i + 1}] Select`, slot.x + 60, slot.y + 42);
    } else {
      ctx.fillStyle = 'rgba(174, 183, 201, 0.45)';
      ctx.font = `600 14px ${UI_FONT}`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(`${item.shortLabel} (empty)`, slot.x + slot.w / 2, slot.y + 29);
    }
  }
  ctx.restore();
}

function drawTitleOverlay(ctx, state) {
  ctx.save();
  ctx.fillStyle = 'rgba(11, 16, 30, 0.56)';
  ctx.fillRect(0, 0, FIELD.width, FIELD.height);

  // Title card
  const cx = FIELD.width / 2;
  ctx.fillStyle = 'rgba(15, 22, 38, 0.90)';
  roundRect(ctx, cx - 320, 178, 640, 344, 16);
  ctx.fill();
  ctx.strokeStyle = PALETTE.panelBorder;
  ctx.lineWidth = 2.5;
  ctx.stroke();

  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = PALETTE.brass;
  ctx.font = `600 14px ${UI_FONT}`;
  ctx.fillText('A POINT-AND-CLICK HARBOUR TALE', cx, 218);

  ctx.fillStyle = PALETTE.text;
  ctx.font = `700 44px ${FONT}`;
  ctx.fillText('Senja Harbour', cx, 266);

  ctx.fillStyle = PALETTE.amberGlow;
  ctx.font = `italic 24px ${FONT}`;
  ctx.fillText('The Last Ferry', cx, 308);

  ctx.fillStyle = PALETTE.muted;
  ctx.font = `17px ${UI_FONT}`;
  ctx.fillText('Light the dark lighthouse lamp so Mira can call the last ferry home.', cx, 362);

  if (state.completedOnce) {
    ctx.fillStyle = 'rgba(227, 180, 90, 0.18)';
    roundRect(ctx, cx - 130, 386, 260, 28, 14);
    ctx.fill();
    ctx.fillStyle = PALETTE.highlight;
    ctx.font = `600 13px ${UI_FONT}`;
    ctx.fillText('Completed  •  Harbour Master', cx, 400);
  }

  // Click to begin button
  const btn = UI_RECTS.beginBtn;
  ctx.fillStyle = PALETTE.brass;
  roundRect(ctx, btn.x, btn.y, btn.w, btn.h, 10);
  ctx.fill();
  ctx.fillStyle = '#181c28';
  ctx.font = `700 20px ${UI_FONT}`;
  ctx.fillText('Click to begin', cx, btn.y + btn.h / 2 + 1);
  ctx.restore();
}

function drawEndOverlay(ctx, state) {
  ctx.save();
  ctx.fillStyle = 'rgba(11, 16, 30, 0.45)';
  ctx.fillRect(0, 0, FIELD.width, FIELD.height);

  const cx = FIELD.width / 2;
  ctx.fillStyle = 'rgba(15, 22, 38, 0.92)';
  roundRect(ctx, cx - 310, 198, 620, 324, 16);
  ctx.fill();
  ctx.strokeStyle = PALETTE.panelBorder;
  ctx.lineWidth = 2.5;
  ctx.stroke();

  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = PALETTE.amberGlow;
  ctx.font = `600 14px ${UI_FONT}`;
  ctx.fillText('BEACON LIT  •  FERRY DOCKED', cx, 236);

  ctx.fillStyle = PALETTE.text;
  ctx.font = `700 32px ${FONT}`;
  ctx.fillText('The ferry is in —', cx, 282);
  ctx.fillText('Senja Harbour thanks you', cx, 322);

  const secs = Math.max(1, Math.round(state.playTime));
  ctx.fillStyle = PALETTE.muted;
  ctx.font = `17px ${UI_FONT}`;
  ctx.fillText(`Steps taken: ${state.steps}   •   Time: ${secs}s`, cx, 378);

  const btn = UI_RECTS.againBtn;
  ctx.fillStyle = PALETTE.brass;
  roundRect(ctx, btn.x, btn.y, btn.w, btn.h, 10);
  ctx.fill();
  ctx.fillStyle = '#181c28';
  ctx.font = `700 19px ${UI_FONT}`;
  ctx.fillText('Play again', cx, btn.y + btn.h / 2 + 1);
  ctx.restore();
}

export function renderFrame(ctx, canvas, state) {
  const dpr = Math.min(2, window.devicePixelRatio || 1);
  const vw = canvas.clientWidth || window.innerWidth;
  const vh = canvas.clientHeight || window.innerHeight;
  const targetW = Math.max(1, Math.round(vw * dpr));
  const targetH = Math.max(1, Math.round(vh * dpr));
  if (canvas.width !== targetW || canvas.height !== targetH) {
    canvas.width = targetW;
    canvas.height = targetH;
  }

  ctx.save();
  ctx.fillStyle = PALETTE.backdrop;
  ctx.fillRect(0, 0, targetW, targetH);

  const scale = Math.min(targetW / FIELD.width, targetH / FIELD.height);
  const ox = (targetW - FIELD.width * scale) / 2;
  const oy = (targetH - FIELD.height * scale) / 2;
  ctx.translate(ox, oy);
  ctx.scale(scale, scale);

  // Clip to logical 1280x720 playfield
  ctx.beginPath();
  ctx.rect(0, 0, FIELD.width, FIELD.height);
  ctx.clip();

  const t = state.elapsed;
  drawSkyAndSun(ctx, t);
  drawHeadlandsAndBoats(ctx, t);
  drawSeaAndReflections(ctx, t, state);
  drawLighthouseAndBeam(ctx, t, state);
  drawFerry(ctx, t, state);
  drawPierAndProps(ctx, t, state);
  drawMira(ctx, t, state);
  drawWira(ctx, t, state);
  drawHotspotOverlays(ctx, t, state);

  if (state.screen === SCREEN_PLAY) {
    drawHudAndInventory(ctx, state);
  } else if (state.screen === SCREEN_TITLE) {
    drawTitleOverlay(ctx, state);
  } else if (state.screen === SCREEN_END) {
    drawHudAndInventory(ctx, state);
    drawEndOverlay(ctx, state);
  }

  ctx.restore();
}
