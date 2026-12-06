// Every tuning number and colour in one place. The playfield is a fixed
// 1280x720 logical area; the renderer scales it to the window, so no rule
// below depends on the screen size.

export const FIELD = { width: 1280, height: 720, groundY: 600 };

/** The simulation's fixed step, in seconds: 60 updates a second. */
export const STEP = 1 / 60;

/** The ship strikes the rocks when this runs out. */
export const TIMER_SECONDS = 480;

/** Storm Rush: the same lamp, a fiercer storm, one missing handle. */
export const RUSH_TIMER_SECONDS = 90;

/** How fast Wren walks, in logical pixels per second. */
export const WALK_SPEED = 260;

/** Typewriter speed for dialogue, characters per second. */
export const TYPE_SPEED = 45;

/** Where the fastest win (in seconds) is kept between visits. */
export const BEST_KEY = 'gull-rock.best-seconds';

/** The fastest Storm Rush win has its own record. */
export const RUSH_BEST_KEY = 'gull-rock.rush-best-seconds';

export const PALETTE = {
  skyTop: '#1a2233',
  skyMid: '#2c3550',
  horizon: '#e8a33d',
  horizonGlow: '#f5c86e',
  sea: '#16202e',
  seaLight: '#22384f',
  rock: '#2b2f3a',
  rockDark: '#1e222c',
  lighthouse: '#e8e2d4',
  lighthouseTop: '#3a3f4a',
  lampGlow: '#ffd977',
  wrenCoat: '#f2c230',
  wrenScarf: '#c0392b',
  gull: '#f4f6f8',
  gullWing: '#9aa5b1',
  brass: '#b08d3e',
  brassDark: '#7d6430',
  wood: '#5a4230',
  woodDark: '#3e2c1e',
  parchment: '#f5eeda',
  parchmentDark: '#e3d6b4',
  ink: '#2b2620',
  muted: '#8b93a3',
  text: '#eef1f5',
  panel: '#252b38',
  danger: '#e5534b',
};

export const FONT_SERIF = 'Georgia, "Times New Roman", serif';
export const FONT_SANS = 'system-ui, -apple-system, "Segoe UI", sans-serif';
