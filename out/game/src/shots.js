// Screenshot staging: drive the real rules (walkToUse + interact) to four
// distinct states, so every screenshot shows genuine play, not a mock.

import { ITEM_CAN } from './world.js';

export const SHOTS = [
  { id: 'cover', caption: 'The cliff at half-time: ship close, Wren with the can, Captain Beak talking' },
  { id: 'title', caption: 'Title screen: two ways to play' },
  { id: 'workshop', caption: 'The workshop: drum, drawer, and the keeper\'s journal' },
  { id: 'win', caption: 'The lamp is lit — the Merryweather turns away' },
];

/** Step the world until Wren stops walking (or the cap hits). */
function settle(world, maxSteps = 1200) {
  for (let i = 0; i < maxSteps; i += 1) {
    if (!world.state.player.walking) return;
    world.step(1 / 60);
  }
}

/** Use a hotspot through the real rules: clear any open dialogue, walk to
 * it, let the interaction fire, then step a little so the scene settles. */
function drive(world, id) {
  world.clearDialogue();
  world.walkToUse(id);
  settle(world);
  for (let i = 0; i < 30; i += 1) world.step(1 / 60);
}

/** Put a fresh world into the state for shot `id`. Returns the screen the
 * main loop should show afterwards. */
export function stageShot(world, id) {
  if (id === 'title') return 'title';
  world.start();
  if (id === 'cover') {
    // The cover frame: the cliff at half-time — the ship close to the
    // rocks, Wren by the gull with the can and the key, dialogue open,
    // HUD and inventory on screen. Real rules, real state: the clock
    // runs 240 seconds, then the gull, the can and the mat are played.
    for (let i = 0; i < 240 * 60; i += 1) world.step(1 / 60);
    drive(world, 'gull');
    drive(world, 'can');
    drive(world, 'mat');
    drive(world, 'gull');
    return 'play';
  }
  if (id === 'workshop') {
    drive(world, 'gull');
    drive(world, 'can');
    drive(world, 'mat');
    drive(world, 'door');
    drive(world, 'journal');
    drive(world, 'cloth');
    drive(world, 'drum');
    // Leave the scene clean: the dialogue box would hide Wren and the
    // drawer, and shot 2 already shows a dialogue line.
    world.clearDialogue();
    return 'play';
  }
  if (id === 'win') {
    drive(world, 'gull');
    drive(world, 'can');
    drive(world, 'mat');
    drive(world, 'door');
    drive(world, 'journal');
    drive(world, 'cloth');
    drive(world, 'drum');
    // The drawer and the lamp need the can used on them: select it first.
    world.select(ITEM_CAN);
    drive(world, 'drawer');
    drive(world, 'drawer');
    drive(world, 'stairs');
    world.select(ITEM_CAN);
    drive(world, 'lamp');
    drive(world, 'lens');
    drive(world, 'crank');
    drive(world, 'crank');
    // The win panel carries the message; the dialogue box would stack under
    // it and hide the lit lamp.
    world.clearDialogue();
    return 'win';
  }
  return 'play';
}
