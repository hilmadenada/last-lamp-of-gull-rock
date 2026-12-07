// Boot, fixed-step loop, screen state, typewriter dialogue, sounds, the
// best-time record, and the ?shot= staging hook for screenshots.

import { BEST_KEY, RUSH_GUSTS_KEY, FIELD, STEP, TYPE_SPEED } from './config.js';
import { createRandom } from './random.js';
import { createWorld } from './world.js';
import {
  ensureAudio, setMuted, playClick, playStep, playGull, playChime,
  playCreak, playRatchet, playHum, playWin, playLose,
} from './audio.js';
import {
  createRenderer,
  SCREEN_TITLE, SCREEN_PLAY, SCREEN_PAUSED, SCREEN_WIN, SCREEN_LOSE,
  STORY_CARD, RUSH_CARD,
} from './render.js';
import { createInput } from './input.js';
import { SHOTS, stageShot } from './shots.js';

const canvas = document.getElementById('game');
const status = document.getElementById('status');
const renderer = createRenderer(canvas);

const params = new URLSearchParams(window.location.search);
const shotId = params.get('shot');
const shotMode = SHOTS.some((s) => s.id === shotId);

let world = createWorld(createRandom(shotMode ? 20261207 : (Date.now() % 2147483647)));
let screen = SCREEN_TITLE;
let hover = null;
let mouse = { x: -1, y: -1 };
let dialogueShown = 0;
let lastDialogue = null;
let muted = false;
let best = null;
let rushGusts = null;
try {
  const raw = window.localStorage.getItem(BEST_KEY);
  best = raw === null ? null : Number(raw);
  if (Number.isNaN(best)) best = null;
  const rawRush = window.localStorage.getItem(RUSH_GUSTS_KEY);
  rushGusts = rawRush === null ? null : Number(rawRush);
  if (Number.isNaN(rushGusts)) rushGusts = null;
} catch (err) {
  best = null;
  rushGusts = null;
}
let prevSound = null;
let prevWon = false;
let prevLost = false;
let stepTimer = 0;

function saveBest(seconds) {
  if (best === null || seconds < best) {
    best = seconds;
    try {
      window.localStorage.setItem(BEST_KEY, String(seconds));
    } catch (err) {
      // Private mode: the record simply does not persist.
    }
  }
}

/** Storm Rush keeps the most gusts weathered in one run. */
function saveRushGusts(n) {
  if (rushGusts === null || n > rushGusts) {
    rushGusts = n;
    try {
      window.localStorage.setItem(RUSH_GUSTS_KEY, String(n));
    } catch (err) {
      // Private mode: the record simply does not persist.
    }
  }
}

function freshWorld() {
  world = createWorld(createRandom(Date.now() % 2147483647));
  dialogueShown = 0;
  lastDialogue = null;
  prevSound = null;
  prevWon = false;
  prevLost = false;
}

function currentDialogueText() {
  return world.state.dialogue.join(' ');
}

const api = {
  getView() {
    return {
      screen,
      dialogueOpen: world.state.dialogue.length > 0,
      hotspots: world.visibleHotspots(),
      inventory: world.state.inventory,
    };
  },
  inventorySlots() {
    return renderer.slotRects(world.state.inventory.length).map((r, i) => ({
      ...r,
      item: world.state.inventory[i],
    }));
  },
  itemLabel(item) {
    return renderer.itemLabel(world.state, item);
  },
  pickHotspot(x, y) {
    return world.visibleHotspots().find((h) => x >= h.x && x <= h.x + h.w && y >= h.y && y <= h.y + h.h) ?? null;
  },
  onHover(h, x, y) {
    hover = h;
    mouse = { x, y };
  },
  onStart(mode = 'story') {
    ensureAudio();
    if (mode === 'rush') world.startRush();
    else world.start();
    screen = SCREEN_PLAY;
  },
  /** Which title card (if any) a click at logical (x, y) lands on. */
  titleCardAt(x, y) {
    for (const [rect, mode] of [[STORY_CARD, 'story'], [RUSH_CARD, 'rush']]) {
      if (x >= rect.x && x <= rect.x + rect.w && y >= rect.y && y <= rect.y + rect.h) return mode;
    }
    return null;
  },
  onRestart() {
    ensureAudio();
    const mode = world.state.mode;
    freshWorld();
    if (mode === 'rush') world.startRush();
    else world.start();
    screen = SCREEN_PLAY;
  },
  onPauseToggle() {
    if (screen === SCREEN_PLAY) {
      screen = SCREEN_PAUSED;
    } else if (screen === SCREEN_PAUSED) {
      screen = SCREEN_PLAY;
    }
  },
  onMuteToggle() {
    muted = !muted;
    setMuted(muted);
  },
  onSelect(item) {
    playClick();
    world.select(item);
  },
  onSelectIndex(i) {
    const item = world.state.inventory[i];
    if (item) {
      playClick();
      world.select(item);
    }
  },
  onHotspot(id) {
    if (world.state.dialogue.length) return;
    playClick();
    world.walkToUse(id);
  },
  onGround(x) {
    if (world.state.dialogue.length) return;
    world.walkTo(x);
  },
  onDialogueAdvance() {
    const full = currentDialogueText();
    if (dialogueShown < full.length) {
      dialogueShown = full.length;
    } else {
      world.clearDialogue();
      dialogueShown = 0;
      lastDialogue = null;
    }
  },
  onConfirm() {
    if (world.state.dialogue.length) {
      api.onDialogueAdvance();
      return;
    }
    if (hover && hover.id) {
      api.onHotspot(hover.id);
      return;
    }
    const spots = world.visibleHotspots();
    if (spots.length) api.onHotspot(spots[0].id);
  },
  onCycle(dir) {
    const spots = world.visibleHotspots();
    if (!spots.length) return;
    const idx = spots.findIndex((h) => hover && h.id === hover.id);
    const next = spots[(idx + dir + spots.length) % spots.length];
    hover = next;
    mouse = { x: next.x + next.w / 2, y: next.y + next.h / 2 };
  },
};

createInput(canvas, api);

document.addEventListener('visibilitychange', () => {
  if (document.hidden && screen === SCREEN_PLAY) screen = SCREEN_PAUSED;
});

// Read-only handle for automated play-tests (state, never a cheat: it only
// exposes what the screen already shows).
window.__game = {
  get state() { return world.state; },
  get screen() { return screen; },
  get hotspots() { return world.visibleHotspots(); },
};

let last = performance.now();
let acc = 0;

function frame(now) {
  const dt = Math.min(0.1, (now - last) / 1000);
  last = now;
  if (screen === SCREEN_PLAY) {
    acc += dt;
    while (acc >= STEP) {
      world.step(STEP);
      acc -= STEP;
    }
    // Typewriter
    const text = currentDialogueText();
    if (world.state.dialogue.length && lastDialogue !== world.state.dialogue) {
      lastDialogue = world.state.dialogue;
      dialogueShown = 0;
    }
    if (world.state.dialogue.length && dialogueShown < text.length) {
      dialogueShown = Math.min(text.length, dialogueShown + TYPE_SPEED * dt);
    }
    // Footsteps
    if (world.state.player.walking) {
      stepTimer += dt;
      if (stepTimer > 0.32) {
        stepTimer = 0;
        playStep();
      }
    } else {
      stepTimer = 0;
    }
    // One-shot sounds: the world names them in lastSound as they happen.
    if (world.lastSound !== prevSound) {
      prevSound = world.lastSound;
      const play = {
        gull: playGull, chime: playChime, creak: playCreak,
        ratchet: playRatchet, hum: playHum, win: playWin,
        lose: playLose, step: playStep,
      }[world.lastSound];
      if (play) play();
    }
    if (world.state.won && !prevWon) {
      if (world.state.rush) saveRushGusts(world.state.flame ? world.state.flame.blocked : 0);
      else saveBest(world.state.winSeconds);
      screen = SCREEN_WIN;
    }
    if (world.state.lost && !prevLost) {
      screen = SCREEN_LOSE;
    }
    prevWon = world.state.won;
    prevLost = world.state.lost;
  }
  const view = {
    screen,
    hover,
    mouse,
    dialogueShown: Math.floor(dialogueShown),
    selected: world.state.selected,
    hotspots: world.visibleHotspots(),
    best,
    rushGusts,
    muted,
  };
  renderer.draw(world.state, view);
  const s = world.state;
  status.textContent = screen === SCREEN_TITLE
    ? 'The Last Lamp of Gull Rock — click or press Enter to begin'
    : `Scene: ${s.scene} · ${Math.ceil(s.timeLeft)}s left · ${s.inventory.length} item${s.inventory.length === 1 ? '' : 's'}`;
  requestAnimationFrame(frame);
}

if (shotMode) {
  screen = stageShot(world, shotId);
  if (screen === SCREEN_WIN) {
    saveBest(world.state.winSeconds);
  }
  renderer.draw(world.state, {
    screen,
    hover: null,
    mouse: { x: -1, y: -1 },
    dialogueShown: currentDialogueText().length,
    selected: null,
    hotspots: world.visibleHotspots(),
    best,
    rushGusts,
    muted,
  });
  // Let one animation frame paint before signalling readiness.
  requestAnimationFrame(() => {
    window.__shotReady = true;
  });
} else {
  requestAnimationFrame(frame);
}
