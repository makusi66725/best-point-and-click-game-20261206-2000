// Tuning constants, layout rectangles, hotspot definitions, and dusk palette for Senja Harbour.
// The logical playfield is 1280x720; the renderer scales it cleanly to any window size.

export const FIELD = {
  width: 1280,
  height: 720,
  horizonY: 350,
  pierTopY: 432,
  pierBottomY: 536,
  walkY: 468,
  minWalkX: 145,
  maxWalkX: 912,
};

export const STEP = 1 / 60;
export const WALK_SPEED = 350;

export const SCREEN_TITLE = 'title';
export const SCREEN_PLAY = 'play';
export const SCREEN_END = 'end';

export const COMPLETED_KEY = 'senja-harbour.completed';

export const PALETTE = {
  backdrop: '#0d1322',
  skyTop: '#101830',
  skyMid: '#3f2c52',
  skyLow: '#d97648',
  skyHorizon: '#f4aa64',
  sunCore: '#ffe5a3',
  sunGlow: 'rgba(248, 174, 92, 0.35)',
  headlandFar: '#1e243a',
  headlandNear: '#272b42',
  seaTop: '#1b2b47',
  seaBottom: '#0d1729',
  pierLight: '#5a3e2e',
  pierMid: '#462f23',
  pierDark: '#2c1d16',
  stoneLight: '#e6dfd3',
  stoneMid: '#c6bfb2',
  stoneShade: '#8b8a91',
  crimson: '#a83c36',
  brass: '#e3b45a',
  brassDark: '#9a712b',
  amberGlow: '#ffd470',
  panelBg: 'rgba(15, 22, 38, 0.90)',
  panelBorder: '#d7a55b',
  text: '#f5efe6',
  muted: '#aeb7c9',
  highlight: '#ffe082',
};

export const FONT = 'Georgia, "Times New Roman", serif';
export const UI_FONT = 'system-ui, -apple-system, "Segoe UI", sans-serif';

export const ITEMS = [
  { id: 'key', name: 'Brass Key', shortLabel: 'Brass Key' },
  { id: 'lantern', name: 'Oil Lantern', shortLabel: 'Oil Lantern' },
];

export const HOTSPOTS = [
  {
    id: 'gangplank',
    label: 'Gangplank',
    x: 68,
    y: 446,
    w: 132,
    h: 74,
    walkX: 155,
  },
  {
    id: 'notice',
    label: 'Notice Board',
    x: 242,
    y: 368,
    w: 88,
    h: 92,
    walkX: 286,
  },
  {
    id: 'booth',
    label: 'Ticket Booth',
    x: 364,
    y: 318,
    w: 128,
    h: 138,
    walkX: 430,
  },
  {
    id: 'crate',
    label: 'Fish Crate',
    x: 526,
    y: 414,
    w: 86,
    h: 58,
    walkX: 568,
  },
  {
    id: 'cat',
    label: 'Harbour Cat',
    x: 636,
    y: 418,
    w: 58,
    h: 48,
    walkX: 658,
  },
  {
    id: 'mira',
    label: 'Mira (Ferry Keeper)',
    x: 738,
    y: 338,
    w: 68,
    h: 132,
    walkX: 720,
  },
  {
    id: 'door',
    label: 'Lighthouse Door',
    x: 924,
    y: 368,
    w: 62,
    h: 78,
    walkX: 904,
  },
  {
    id: 'lamp',
    label: 'Lighthouse Lamp',
    x: 918,
    y: 132,
    w: 74,
    h: 68,
    walkX: 904,
  },
];

export const UI_RECTS = {
  dialogue: { x: 190, y: 546, w: 900, h: 80 },
  invStrip: { x: 430, y: 636, w: 420, h: 74 },
  invSlots: [
    { x: 446, y: 644, w: 186, h: 58 },
    { x: 648, y: 644, w: 186, h: 58 },
  ],
  hintBtn: { x: 974, y: 18, w: 140, h: 34 },
  muteBtn: { x: 1126, y: 18, w: 136, h: 34 },
  beginBtn: { x: 490, y: 428, w: 300, h: 58 },
  againBtn: { x: 490, y: 436, w: 300, h: 56 },
};
