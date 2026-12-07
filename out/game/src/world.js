// The whole game: state, the three scenes, the puzzle chain, dialogue and
// the timer. The renderer only paints this state; input only calls
// interact() (after walking Wren there) and select().

import { FIELD, TIMER_SECONDS, RUSH_TIMER_SECONDS, RUSH_FLAME_MAX, RUSH_OIL_PER_CAN, WALK_SPEED } from './config.js';
import {
  createFlame, stepFlame, shieldFlame, stokeFlame, refillOil,
  gustWarning, flameOut,
} from './flame.js';

export const SCENE_CLIFF = 'cliff';
export const SCENE_WORKSHOP = 'workshop';
export const SCENE_LAMP = 'lamp';

export const ITEM_CAN = 'can';
export const ITEM_KEY = 'key';
export const ITEM_CLOTH = 'cloth';
export const ITEM_HANDLE = 'handle';
export const ITEM_GLASS = 'glass';

export const ITEMS = {
  [ITEM_CAN]: { name: 'Oil can', emptyName: 'Oil can (empty)', fullName: 'Oil can (full)' },
  [ITEM_KEY]: { name: 'Brass key' },
  [ITEM_CLOTH]: { name: 'Lens cloth' },
  [ITEM_HANDLE]: { name: 'Crank handle' },
  [ITEM_GLASS]: { name: 'Storm glass' },
};

/** Which items each hotspot accepts; any other selected item gets a wrong-use line. */
const ACCEPTS = {
  door: [ITEM_KEY],
  drum: [ITEM_CAN],
  drawer: [ITEM_CAN],
  lamp: [ITEM_CAN],
  lens: [ITEM_CLOTH],
  crank: [ITEM_HANDLE],
  gull: [ITEM_GLASS],
};

const GULL_LINES = [
  [
    'Caw! Another wick-keeper? The lamp has been dark three nights, and the',
    'Merryweather is steering straight for the rocks.',
    'Start with the oil can by the door — and mind the doormat.',
  ],
  [
    'The can is empty, mind. Fill it at the drum inside — but the door is',
    'locked, and the key is under the mat. Gulls notice everything.',
  ],
  [
    'Inside, then. The keeper’s journal on the desk knows the order.',
    'Read it twice — the lamp is particular about such things.',
  ],
  [
    'Oil, then lens, then crank — that is the order. The cloth is on the',
    'workbench. And the drawer sticks; oil its runners.',
  ],
  [
    'Good, the can is full. Oil that drawer and take the handle.',
    'The lamp room is up the stairs.',
  ],
  [
    'Up you go. Oil the lamp, clean the lens, fit the handle, turn the',
    'crank. And hurry — the Merryweather is nearly on the rocks.',
  ],
  [
    'The lamp is oiled! Now the lens — use the cloth on it.',
  ],
  [
    'Clear as a gull’s eye. Fit the handle and turn the crank!',
  ],
];

const JOURNAL_LINES = [
  'The keeper’s journal, in a careful hand:',
  '“Oil first, while the lamp is cold. Then the lens, with the cloth,',
  'until it is clear. Then fit the handle and turn the crank. Never',
  'the crank before the lens — the lamp will only smoke.”',
];

/** What Captain Beak says in Storm Rush — the lamp is lit, and the storm
 * wants it out. He has no handle to give any more; he has advice. */
const RUSH_GULL_LINES = [
  [
    'Caw! The lamp is lit, keeper — and the storm wants it out. The',
    'gusts will rattle the glass. Stay by the lamp and shield it.',
  ],
];

/** The branch: trade Captain Beak storm glass for the crank handle. */
const TRADE_LINES = [
  'You hold out the storm glass. The gull\'s eyes go wide — shiny!',
  'He drops the crank handle at your feet and snatches the glass away.',
];

/** What stage of the gull's advice Wren is at, 0..7. */
function gullStage(s) {
  if (s.lensCleaned) return 7;
  if (s.lampOiled) return 6;
  if (s.hasHandle) return 5;
  if (s.canFilled) return 4;
  if (s.journalRead) return 3;
  if (s.doorUnlocked) return 2;
  if (s.hasCan) return 1;
  return 0;
}

/** The goal line: always one sentence saying what to do next. */
export function goalLine(s) {
  if (s.won) {
    return s.rush
      ? 'The lamp held through the storm — the Merryweather turns away!'
      : 'The lamp is lit — the Merryweather turns away!';
  }
  if (s.rush) {
    if (!s.flame) return 'Keep the flame alive.';
    if (gustWarning(s.flame)) return 'A gust is coming — SHIELD the lamp!';
    if (s.flame.oil <= 0) return 'Refill the can at the oil drum below.';
    if (s.flame.level < RUSH_FLAME_MAX) return 'Stoke the lamp with the oil can.';
    return 'Keep the flame alive — the Merryweather is counting on it.';
  }
  if (!s.talkedGull) return 'Talk to Captain Beak, the gull.';
  if (!s.hasCan) return 'Take the oil can by the door.';
  if (!s.hasKey) return 'Look under the doormat.';
  if (!s.doorUnlocked) return 'Unlock the door with the brass key.';
  if (!s.journalRead) return 'Read the keeper’s journal on the desk.';
  if (!s.hasCloth) return 'Take the lens cloth from the workbench.';
  if (!s.canFilled) return 'Fill the oil can at the oil drum.';
  if (s.drawerOpen && !s.hasHandle) return 'Take the crank handle from the drawer.';
  if (!s.hasHandle) return 'Oil the stuck drawer — or trade Captain Beak storm glass from the tide pool.';
  if (s.scene !== SCENE_LAMP) return 'Climb to the lamp room.';
  if (!s.lampOiled) return 'Oil the lamp with the filled can.';
  if (!s.lensCleaned) return 'Clean the lens with the cloth.';
  if (!s.handleFitted) return 'Fit the crank handle.';
  return 'Turn the crank to light the lamp!';
}

function freshState() {
  return {
    scene: SCENE_CLIFF,
    time: 0,
    timeLeft: TIMER_SECONDS,
    timerTotal: TIMER_SECONDS,
    mode: 'story',
    rush: false,
    playing: false,
    player: { x: 220, y: FIELD.groundY, targetX: 220, walking: false, facing: 1 },
    inventory: [],
    selected: null,
    dialogue: [],
    talkedGull: false,
    hasCan: false,
    canFilled: false,
    hasKey: false,
    hasGlass: false,
    doorUnlocked: false,
    journalRead: false,
    hasCloth: false,
    drawerOiled: false,
    drawerOpen: false,
    hasHandle: false,
    lampOiled: false,
    lensCleaned: false,
    handleFitted: false,
    crankTurned: false,
    won: false,
    lost: false,
    winSeconds: 0,
    flame: null,
    pendingUse: null,
  };
}

/** One hotspot: where it is, what it is called, when it shows, what it does. */
function spot(id, x, y, w, h, label, verb, visible, use) {
  return { id, x, y, w, h, label, verb, visible, use };
}

function say(world, lines) {
  world.state.dialogue = lines.slice();
}

function sound(world, name) {
  world.lastSound = name;
}

function take(world, item) {
  if (!world.state.inventory.includes(item)) world.state.inventory.push(item);
}

/** The wrong-use line for an item that does not belong on this hotspot. */
function wrongUse(item) {
  const name = ITEMS[item].name;
  return [`The ${name.toLowerCase()} does not help with that.`];
}

function buildHotspots(world) {
  const s = world.state;
  const cliff = [
    spot('gull', 300, 470, 120, 130, 'Captain Beak, the gull', 'Talk', () => true, (item) => {
      s.talkedGull = true;
      if (s.rush) {
        say(world, RUSH_GULL_LINES[0]);
        sound(world, 'gull');
        return true;
      }
      if (item === ITEM_GLASS || s.hasGlass) {
        // The branch: trade the storm glass for the crank handle.
        if (!s.hasHandle) {
          s.hasHandle = true;
          s.hasGlass = false;
          s.inventory = s.inventory.filter((i) => i !== ITEM_GLASS);
          take(world, ITEM_HANDLE);
          say(world, TRADE_LINES);
          sound(world, 'gull');
          return true;
        }
        say(world, ['The gull eyes your pockets for more shiny things.']);
        sound(world, 'gull');
        return true;
      }
      say(world, GULL_LINES[gullStage(s)]);
      sound(world, 'gull');
      return true;
    }),
    spot('can', 640, 545, 70, 55, 'Oil can', 'Take', () => !s.hasCan, () => {
      s.hasCan = true;
      take(world, ITEM_CAN);
      say(world, ['You take the oil can. It is empty — it sloshes hollow.']);
      sound(world, 'chime');
      return true;
    }),
    spot('mat', 700, 585, 110, 30, 'Doormat', 'Lift', () => !s.hasKey, () => {
      s.hasKey = true;
      take(world, ITEM_KEY);
      say(world, ['You lift the mat. A brass key glints underneath.']);
      sound(world, 'chime');
      return true;
    }),
    spot('door', 740, 380, 130, 220, 'Workshop door', 'Open', () => true, (item) => {
      if (s.doorUnlocked) {
        s.scene = SCENE_WORKSHOP;
        s.player.x = 300;
        s.player.targetX = 300;
        sound(world, 'creak');
        return true;
      }
      if (item === ITEM_KEY || s.hasKey) {
        s.doorUnlocked = true;
        s.inventory = s.inventory.filter((i) => i !== ITEM_KEY);
        s.scene = SCENE_WORKSHOP;
        s.player.x = 300;
        s.player.targetX = 300;
        say(world, ['The brass key turns. The door swings open on the lamplit workshop.']);
        sound(world, 'creak');
        return true;
      }
      say(world, ['Locked. The keeper’s key must be somewhere near.']);
      return true;
    }),
    spot('tidepool', 80, 620, 180, 60, 'Tide pool', 'Look', () => true, () => {
      if (s.rush) {
        say(world, ['The tide pool glints with shells and storm glass. Pretty — and useless right now.']);
        return true;
      }
      if (!s.hasGlass && !s.hasHandle) {
        // The branch: storm glass is what Captain Beak will trade for.
        s.hasGlass = true;
        take(world, ITEM_GLASS);
        say(world, ['Among the shells: a shard of storm glass, bright as a caught star. Captain Beak loves shiny things.']);
        sound(world, 'chime');
        return true;
      }
      say(world, ['The tide pool glints with shells and storm glass. Pretty — and useless right now.']);
      return true;
    }),
    spot('ship', 0, 420, 200, 110, 'The Merryweather', 'Look', () => true, () => {
      say(world, ['The Merryweather, sails straining, steering for the rocks. She has minutes, not hours.']);
      return true;
    }),
    spot('storm', 60, 60, 400, 160, 'Storm clouds', 'Look', () => true, () => {
      say(world, ['Lightning walks the horizon. The storm is not letting up tonight.']);
      return true;
    }),
    spot('lighthouse', 1050, 180, 150, 420, 'The lighthouse', 'Look', () => true, () => {
      say(world, ['Gull Rock lighthouse, tall and dark. Its lamp should be sweeping the sea — and is not.']);
      return true;
    }),
  ];
  const workshop = [
    spot('journal', 300, 430, 130, 80, 'Keeper’s journal', 'Read', () => true, () => {
      s.journalRead = true;
      say(world, JOURNAL_LINES);
      sound(world, 'chime');
      return true;
    }),
    spot('cloth', 560, 470, 90, 50, 'Lens cloth', 'Take', () => !s.hasCloth, () => {
      s.hasCloth = true;
      take(world, ITEM_CLOTH);
      say(world, ['You take the lens cloth — soft, lint-free, smelling faintly of brass polish.']);
      sound(world, 'chime');
      return true;
    }),
    spot('drum', 900, 460, 120, 140, 'Oil drum', 'Use', () => true, () => {
      if (s.rush) {
        // Storm Rush: the drum refills the can the flame drinks from.
        if (s.flame.oil >= RUSH_OIL_PER_CAN) {
          say(world, ['The can is already full of oil.']);
          return true;
        }
        refillOil(s.flame);
        say(world, ['You fill the oil can at the drum. Heavy again — back to the lamp!']);
        sound(world, 'chime');
        return true;
      }
      if (!s.hasCan) {
        say(world, ['The drum is heavy with lamp oil. You need something to carry it in.']);
        return true;
      }
      if (s.canFilled) {
        say(world, ['The drum is heavy with oil. Your can is already full.']);
        return true;
      }
      s.canFilled = true;
      say(world, ['You fill the oil can at the drum. It is heavy now, and it sloshes.']);
      sound(world, 'chime');
      return true;
    }),
    spot('drawer', 620, 500, 110, 80, 'Stuck drawer', 'Open', () => true, (item) => {
      if (s.rush) {
        say(world, ['The drawer is shut tight — nothing in there will help the flame.']);
        return true;
      }
      if (s.drawerOpen) {
        if (!s.hasHandle) {
          s.hasHandle = true;
          take(world, ITEM_HANDLE);
          say(world, ['Inside the drawer: the crank handle, brass and worn smooth. You take it.']);
          sound(world, 'chime');
        } else {
          say(world, ['The drawer is open and empty now.']);
        }
        return true;
      }
      if (item === ITEM_CAN) {
        if (!s.canFilled) {
          say(world, ['The can is empty. Fill it at the drum first.']);
          return true;
        }
        s.drawerOiled = true;
        s.drawerOpen = true;
        say(world, ['You oil the drawer’s runners. It slides open, smooth as a gull’s glide.']);
        sound(world, 'creak');
        return true;
      }
      say(world, ['Stuck fast. The runners are dry as bone — they need oil.']);
      return true;
    }),
    spot('window', 120, 300, 130, 170, 'Rainy window', 'Look', () => true, () => {
      say(world, ['Rain runs down the glass in bright threads. The storm owns the night.']);
      return true;
    }),
    spot('stairs', 1080, 380, 120, 220, 'Stairs to the lamp room', 'Climb', () => true, () => {
      s.scene = SCENE_LAMP;
      s.player.x = 300;
      s.player.targetX = 300;
      sound(world, 'step');
      return true;
    }),
    spot('doorback', 60, 380, 110, 220, 'Door to the cliff', 'Open', () => true, () => {
      s.scene = SCENE_CLIFF;
      s.player.x = 700;
      s.player.targetX = 700;
      sound(world, 'creak');
      return true;
    }),
  ];
  const lamp = [
    spot('lamp', 580, 400, 120, 120, 'The great lamp', 'Use', () => true, (item) => {
      if (s.rush) {
        // Storm Rush: the lamp is the flame to keep alive — shield it
        // while a gust rattles the glass, stoke it when it burns low.
        if (gustWarning(s.flame)) {
          if (shieldFlame(s.flame)) {
            say(world, ['You throw yourself over the lamp — the gust breaks around you!']);
            sound(world, 'ratchet');
            return true;
          }
        }
        if (s.flame.level < RUSH_FLAME_MAX) {
          if (s.flame.oil > 0) {
            stokeFlame(s.flame);
            say(world, ['You feed the flame oil. It leaps back up, bright and hungry.']);
            sound(world, 'chime');
            return true;
          }
          say(world, ['The can is empty — refill it at the oil drum below.']);
          return true;
        }
        say(world, ['The flame burns bright and steady.']);
        return true;
      }
      if (!s.lampOiled) {
        if (item === ITEM_CAN) {
          if (!s.canFilled) {
            say(world, ['The can is empty. Fill it at the drum first.']);
            return true;
          }
          s.lampOiled = true;
          s.canFilled = false;
          say(world, ['You oil the lamp. The wick drinks it up. Now the lens.']);
          sound(world, 'chime');
          return true;
        }
        say(world, ['The lamp is dry, and the lens is clouded. The journal says: oil first.']);
        return true;
      }
      if (!s.lensCleaned) {
        say(world, ['The lamp is oiled. The lens is still clouded — clean it with the cloth.']);
        return true;
      }
      if (!s.handleFitted) {
        say(world, ['The lamp is oiled and the lens is clear. Fit the handle, then turn the crank.']);
        return true;
      }
      say(world, ['The lamp is ready. Turn the crank.']);
      return true;
    }),
    spot('lens', 540, 230, 200, 150, 'Fresnel lens', 'Clean', () => true, (item) => {
      if (s.lensCleaned) {
        say(world, ['The lens is clear as a gull’s eye.']);
        return true;
      }
      if (!s.lampOiled) {
        say(world, ['Oil first, says the journal — then the lens.']);
        return true;
      }
      if (item === ITEM_CLOTH || s.hasCloth) {
        s.lensCleaned = true;
        say(world, ['You clean the lens with the cloth until it shines. The lamp is ready for its handle.']);
        sound(world, 'chime');
        return true;
      }
      say(world, ['The lens is clouded. You need the lens cloth from the workbench.']);
      return true;
    }),
    spot('crank', 850, 420, 140, 140, 'Crank wheel', 'Turn', () => true, (item) => {
      if (s.rush) {
        say(world, ['The crank has done its work — the flame is what matters now.']);
        return true;
      }
      if (!s.handleFitted) {
        if (item === ITEM_HANDLE || s.hasHandle) {
          if (!s.lensCleaned) {
            say(world, ['The lens is still clouded. Clean it first — the journal is clear on the order.']);
            return true;
          }
          s.handleFitted = true;
          s.inventory = s.inventory.filter((i) => i !== ITEM_HANDLE);
          say(world, ['You fit the crank handle. It seats with a solid click.']);
          sound(world, 'ratchet');
          return true;
        }
        say(world, ['The crank wheel has no handle. It must be somewhere in the workshop.']);
        return true;
      }
      s.crankTurned = true;
      s.won = true;
      s.winSeconds = s.timerTotal - s.timeLeft;
      say(world, ['You turn the crank — and the lamp catches! Light sweeps the sea.']);
      sound(world, 'win');
      return true;
    }),
    spot('stormwin', 150, 200, 160, 180, 'Storm window', 'Look', () => true, () => {
      say(world, ['Through the glass: rain, black sea, and the Merryweather, closer than ever.']);
      return true;
    }),
    spot('stairsdown', 60, 420, 110, 180, 'Stairs down', 'Go down', () => true, () => {
      s.scene = SCENE_WORKSHOP;
      s.player.x = 1080;
      s.player.targetX = 1080;
      sound(world, 'step');
      return true;
    }),
  ];
  return { [SCENE_CLIFF]: cliff, [SCENE_WORKSHOP]: workshop, [SCENE_LAMP]: lamp };
}

export function createWorld(rng) {
  const world = {
    state: freshState(),
    lastSound: null,
    rng,
    hotspots: null,
    reset() {
      this.state = freshState();
      this.hotspots = buildHotspots(this);
      this.lastSound = null;
    },
    /** Begin the run: the clock starts. */
    start() {
      this.state.playing = true;
    },
    /**
     * Begin Storm Rush v3 ("Keep the Light"): a different loop, not the
     * story chain shortened. The lamp is already lit; Wren starts beside
     * it, can in hand. Gusts try to blow the flame out — shield the lamp
     * while a gust rattles the glass, stoke it with oil when it burns
     * low, refill the can at the drum. Survive ninety seconds with the
     * flame alive. The workshop door stands open, so the refill trip is
     * always possible.
     */
    startRush() {
      const s = this.state;
      s.mode = 'rush';
      s.rush = true;
      s.timerTotal = RUSH_TIMER_SECONDS;
      s.timeLeft = RUSH_TIMER_SECONDS;
      s.scene = SCENE_LAMP;
      s.player.x = 300;
      s.player.targetX = 300;
      s.lampOiled = true;
      s.lensCleaned = true;
      s.doorUnlocked = true;
      s.flame = createFlame(this.rng);
      s.hasCan = true;
      s.inventory = [ITEM_CAN];
      s.playing = true;
    },
    /** Dismiss the open dialogue box. */
    clearDialogue() {
      this.state.dialogue = [];
    },
    /** Hotspots of the current scene that are visible right now. */
    visibleHotspots() {
      const s = this.state;
      return this.hotspots[s.scene]
        .filter((h) => h.visible(s))
        .map((h) => {
          if (h.id === 'ship') {
            // The ship steers for the rocks as the timer runs down; its
            // hotspot sails with it (same x as the renderer draws it).
            const progress = 1 - s.timeLeft / s.timerTotal;
            return { ...h, x: Math.round(1250 - progress * 690) - 100 };
          }
          if (h.id === 'lamp' && s.rush && s.flame) {
            // The lamp's verb is the loop: Shield while a gust rattles
            // the glass, Stoke otherwise.
            return { ...h, verb: gustWarning(s.flame) ? 'Shield' : 'Stoke' };
          }
          if (h.id === 'tidepool' && !s.rush && !s.hasGlass && !s.hasHandle) {
            // The branch: the tide pool hides storm glass to trade.
            return { ...h, verb: 'Take' };
          }
          return h;
        });
    },
    /** Find a hotspot by id in the current scene (or null). */
    findHotspot(id) {
      return this.hotspots[this.state.scene].find((h) => h.id === id) ?? null;
    },
    /** Select (or deselect) an inventory item. */
    select(item) {
      const s = this.state;
      s.selected = s.selected === item ? null : item;
      return s.selected;
    },
    /**
     * Use a hotspot: with the selected item if one is selected, else bare.
     * Returns false when the hotspot is not usable now (hidden, or the game
     * is over); otherwise the hotspot's own lines are queued as dialogue.
     */
    interact(id) {
      const s = this.state;
      if (s.won || s.lost) return false;
      if (s.dialogue.length) return false;
      const hotspot = this.findHotspot(id);
      if (!hotspot || !hotspot.visible(s)) return false;
      const item = s.selected;
      s.selected = null;
      if (item && !s.inventory.includes(item)) return false;
      if (item) {
        if (!(ACCEPTS[id] ?? []).includes(item)) {
          say(this, wrongUse(item));
          return true;
        }
        return hotspot.use(item);
      }
      return hotspot.use(null);
    },
    /**
     * Advance the world by dt seconds. The clock runs only while playing and
     * not won/lost; walking always advances; dialogue never stops the clock.
     */
    /** Walk to an x position with no hotspot to use (clicking bare ground). */
    walkTo(x) {
      const s = this.state;
      if (s.won || s.lost) return;
      s.player.targetX = x;
      s.player.walking = true;
      s.pendingUse = null;
    },

    step(dt) {
      const s = this.state;
      s.time += dt;
      if (s.playing && !s.won && !s.lost) {
        if (s.rush && s.flame) {
          // Storm Rush: the gusts are the clock's teeth.
          const event = stepFlame(s.flame, this.rng, dt);
          if (event === 'gust') {
            say(this, ['A gust rattles the storm window — shield the lamp, quick!']);
            sound(this, 'hum');
          } else if (event === 'hit') {
            say(this, ['The gust tears at the flame — it burns lower!']);
            sound(this, 'creak');
          }
          if (flameOut(s.flame)) {
            s.lost = true;
            say(this, ['The lamp gutters out. The Merryweather strikes the rocks.']);
            this.lastSound = 'lose';
          }
        }
        if (!s.lost) {
          s.timeLeft -= dt;
          // A 1 ms epsilon: repeated 1/60 subtractions never land exactly on 0.
          if (s.timeLeft <= 0.001) {
            s.timeLeft = 0;
            if (s.rush) {
              // Survived the ninety seconds with the flame alive: won.
              s.won = true;
              s.winSeconds = s.timerTotal;
              say(this, ['Ninety seconds — and the lamp never went out! Light sweeps the sea.']);
              this.lastSound = 'win';
            } else {
              s.lost = true;
              say(this, ['The Merryweather strikes the rocks. The lamp never lit.']);
              this.lastSound = 'lose';
            }
          }
        }
      }
      const p = s.player;
      if (p.walking) {
        const dx = p.targetX - p.x;
        const stepLen = WALK_SPEED * dt;
        if (Math.abs(dx) <= stepLen) {
          p.x = p.targetX;
          p.walking = false;
          if (s.pendingUse) {
            const id = s.pendingUse;
            s.pendingUse = null;
            this.interact(id);
          }
        } else {
          p.x += Math.sign(dx) * stepLen;
          p.facing = Math.sign(dx);
        }
      }
    },
    /** Walk to a hotspot, then use it on arrival. */
    walkToUse(id) {
      const s = this.state;
      // visibleHotspots, not findHotspot: the ship's hotspot moves with it.
      const hotspot = this.visibleHotspots().find((h) => h.id === id);
      if (!hotspot) return false;
      const target = hotspot.x + hotspot.w / 2;
      s.player.targetX = Math.max(60, Math.min(FIELD.width - 60, target));
      if (Math.abs(s.player.x - s.player.targetX) < 6) {
        return this.interact(id);
      }
      s.player.walking = true;
      s.pendingUse = id;
      return true;
    },
    /** 0..1: how far the ship has come toward the rocks. */
    shipProgress() {
      return 1 - this.state.timeLeft / this.state.timerTotal;
    },
  };
  world.hotspots = buildHotspots(world);
  return world;
}
