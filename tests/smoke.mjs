// Headless smoke tests for the world rules (no browser): the full win
// chain, the lose-on-timeout, wrong-item use, locked doors, dialogue
// blocking, and the goal line. Run: node tests/smoke.mjs

import { createWorld, goalLine, ITEM_CAN } from '../game/src/world.js';
import { createRandom } from '../game/src/random.js';
import { TIMER_SECONDS } from '../game/src/config.js';

let passed = 0;
let failed = 0;

function check(name, cond) {
  if (cond) {
    passed += 1;
    console.log(`  ok  ${name}`);
  } else {
    failed += 1;
    console.log(`FAIL  ${name}`);
  }
}

/** Drive a hotspot through the real rules and settle the walk. */
function drive(world, id) {
  world.clearDialogue();
  const ok = world.walkToUse(id);
  let guard = 0;
  while (world.state.player.walking && guard < 3000) {
    world.step(1 / 60);
    guard += 1;
  }
  for (let i = 0; i < 30; i += 1) world.step(1 / 60);
  return ok;
}

function newWorld() {
  return createWorld(createRandom(20261207));
}

// --- The full win chain -------------------------------------------------
console.log('win chain');
{
  const world = newWorld();
  world.start();
  check('starts on the cliff with 480s', world.state.scene === 'cliff' && world.state.timeLeft === TIMER_SECONDS);
  check('gull is visible', world.visibleHotspots().some((h) => h.id === 'gull'));
  drive(world, 'gull');
  check('gull talks (dialogue opens)', world.state.dialogue.length > 0);
  drive(world, 'can');
  check('oil can taken', world.state.inventory.includes('can') && !world.state.canFilled);
  drive(world, 'mat');
  check('brass key found', world.state.inventory.includes('key'));
  drive(world, 'door');
  check('door unlocks and scene changes', world.state.scene === 'workshop');
  check('key is consumed', !world.state.inventory.includes('key'));
  drive(world, 'journal');
  check('journal read', world.state.dialogue.join(' ').includes('Oil first'));
  drive(world, 'cloth');
  check('lens cloth taken', world.state.inventory.includes('cloth'));
  drive(world, 'drum');
  check('can filled at the drum', world.state.canFilled);
  world.select(ITEM_CAN);
  drive(world, 'drawer');
  check('drawer opens with a full can', world.state.drawerOpen);
  drive(world, 'drawer');
  check('crank handle taken', world.state.inventory.includes('handle'));
  drive(world, 'stairs');
  check('stairs reach the lamp room', world.state.scene === 'lamp');
  world.select(ITEM_CAN);
  drive(world, 'lamp');
  check('lamp oiled', world.state.lampOiled);
  drive(world, 'lens');
  check('lens cleaned', world.state.lensCleaned);
  drive(world, 'crank');
  check('handle fitted', world.state.handleFitted);
  drive(world, 'crank');
  check('crank turned: won', world.state.won);
  check('win seconds recorded', world.state.winSeconds > 0 && world.state.winSeconds < TIMER_SECONDS);
  check('goal line is the win line', world.state.dialogue.join(' ').includes('lamp catches'));
}

// --- Wrong-item use ------------------------------------------------------
console.log('wrong-item use');
{
  const world = newWorld();
  world.start();
  drive(world, 'can');
  world.clearDialogue();
  world.select('can');
  world.walkToUse('gull');
  let guard = 0;
  while (world.state.player.walking && guard < 3000) {
    world.step(1 / 60);
    guard += 1;
  }
  check('wrong item on the gull gets a wrong-use line',
    world.state.dialogue.join(' ').includes('does not help with that'));
  check('can stays in inventory after a wrong use', world.state.inventory.includes('can'));
}

// --- Locked door ---------------------------------------------------------
console.log('locked door');
{
  const world = newWorld();
  world.start();
  drive(world, 'door');
  check('door stays locked without the key', world.state.scene === 'cliff');
  check('locked door says so', world.state.dialogue.join(' ').includes('Locked'));
}

// --- Dialogue blocks interaction ----------------------------------------
console.log('dialogue blocking');
{
  const world = newWorld();
  world.start();
  drive(world, 'gull');
  check('dialogue is open', world.state.dialogue.length > 0);
  check('interact returns false while dialogue is open', world.interact('can') === false);
  world.clearDialogue();
  check('dialogue clears', world.state.dialogue.length === 0);
}

// --- Timer expiry ---------------------------------------------------------
console.log('timeout');
{
  const world = newWorld();
  world.start();
  for (let i = 0; i < TIMER_SECONDS * 60; i += 1) world.step(1 / 60);
  check('time out loses the game', world.state.lost && world.state.timeLeft === 0);
  check('dialogue never stops the clock', world.state.time > 0);
}

// --- Order enforcement ----------------------------------------------------
console.log('order enforcement');
{
  const world = newWorld();
  world.start();
  drive(world, 'can');
  drive(world, 'mat');
  drive(world, 'door');
  drive(world, 'cloth');
  drive(world, 'drum');
  world.select(ITEM_CAN);
  drive(world, 'drawer');
  drive(world, 'drawer');
  drive(world, 'stairs');
  drive(world, 'lens');
  check('lens refuses before oiling', !world.state.lensCleaned);
  drive(world, 'crank');
  check('crank refuses before the lens is cleaned', !world.state.handleFitted);
  world.select(ITEM_CAN);
  drive(world, 'lamp');
  drive(world, 'lens');
  check('lens cleans after oiling', world.state.lensCleaned);
}

// --- Ship hotspot follows the ship ---------------------------------------
console.log('ship hotspot');
{
  const world = newWorld();
  world.start();
  const x0 = world.visibleHotspots().find((h) => h.id === 'ship').x;
  for (let i = 0; i < 240 * 60; i += 1) world.step(1 / 60);
  const x1 = world.visibleHotspots().find((h) => h.id === 'ship').x;
  check('ship hotspot moves left as time runs down', x1 < x0);
  check('ship progress is 0.5 at half time', Math.abs(world.shipProgress() - 0.5) < 0.01);
}

// --- Goal line -------------------------------------------------------------
console.log('goal line');
{
  const world = newWorld();
  world.start();
  check('goal starts with the gull', goalLine(world.state).includes('Beak'));
  drive(world, 'gull');
  drive(world, 'can');
  check('goal moves on after the can', !goalLine(world.state).includes('Beak'));
}

// --- The branch: two ways to win the handle --------------------------------
console.log('branch: trade the gull storm glass');
{
  const world = newWorld();
  world.start();
  drive(world, 'gull');
  drive(world, 'can');
  drive(world, 'mat');
  drive(world, 'door');
  drive(world, 'journal');
  drive(world, 'cloth');
  drive(world, 'drum');
  check('can is full before the branch', world.state.canFilled);
  drive(world, 'doorback');
  check('back on the cliff', world.state.scene === 'cliff');
  check('goal line names both ways to the handle', goalLine(world.state).includes('trade Captain Beak'));
  check('tide pool verb is Take before the glass',
    world.visibleHotspots().find((h) => h.id === 'tidepool').verb === 'Take');
  drive(world, 'tidepool');
  check('storm glass taken from the tide pool', world.state.inventory.includes('glass'));
  drive(world, 'gull');
  check('the gull trades the glass for the crank handle',
    world.state.inventory.includes('handle') && !world.state.inventory.includes('glass'));
  check('the drawer was never opened on the trade path', !world.state.drawerOpen);
  drive(world, 'door');
  drive(world, 'stairs');
  world.select(ITEM_CAN);
  drive(world, 'lamp');
  drive(world, 'lens');
  drive(world, 'crank');
  drive(world, 'crank');
  check('trade path still wins the chain', world.state.won);
}

// --- Storm Rush v3: Keep the Light ---------------------------------------
console.log('storm rush v3');
{
  const world = newWorld();
  world.startRush();
  check('rush starts in the lamp room with 90s',
    world.state.scene === 'lamp' && world.state.timeLeft === 90 && world.state.timerTotal === 90);
  check('rush starts with the lamp lit and a full flame',
    world.state.lampOiled && world.state.lensCleaned && world.state.flame.level === 3);
  check('rush starts with a full can (2 oil)',
    world.state.flame.oil === 2 && world.state.inventory.includes('can'));
  check('rush goal line is about the flame', goalLine(world.state).includes('flame'));
  check('rush lamp verb is Stoke when no gust',
    world.visibleHotspots().find((h) => h.id === 'lamp').verb === 'Stoke');
  // Step until the first gust warning arrives.
  let warned = false;
  for (let i = 0; i < 30 * 60 && !warned; i += 1) {
    world.step(1 / 60);
    warned = world.state.flame.warning > 0;
  }
  check('a gust warning arrives within 30s', warned);
  check('rush lamp verb is Shield during a warning',
    world.visibleHotspots().find((h) => h.id === 'lamp').verb === 'Shield');
  check('rush goal line names the gust during a warning', goalLine(world.state).includes('SHIELD'));
  const blocked0 = world.state.flame.blocked;
  drive(world, 'lamp');
  check('shielding the lamp blocks the gust',
    world.state.flame.blocked === blocked0 + 1 && world.state.flame.level === 3);
  // Ignore the next two gusts: the flame drops twice.
  for (let g = 0; g < 2; g += 1) {
    while (world.state.flame.warning <= 0 && !world.state.lost) world.step(1 / 60);
    while (world.state.flame.warning > 0 && !world.state.lost) world.step(1 / 60);
  }
  check('two unshielded gusts drop the flame to 1', world.state.flame.level === 1);
  check('rush goal line asks for a stoke when the flame is low', goalLine(world.state).includes('Stoke'));
  drive(world, 'lamp');
  check('stoking the lamp spends oil and restores a level',
    world.state.flame.level === 2 && world.state.flame.oil === 1);
  drive(world, 'lamp');
  check('second stoke empties the can at full flame',
    world.state.flame.level === 3 && world.state.flame.oil === 0);
  check('rush goal line asks for a refill when the can is empty', goalLine(world.state).includes('Refill'));
  drive(world, 'stairsdown');
  check('rush stairs down reach the workshop', world.state.scene === 'workshop');
  drive(world, 'drum');
  check('refilling at the drum fills the can', world.state.flame.oil === 2);
  drive(world, 'stairs');
  check('rush stairs reach the lamp room again', world.state.scene === 'lamp');
}
console.log('storm rush v3 win/lose');
{
  // Shield every warning: survive the full 90 seconds.
  const world = newWorld();
  world.startRush();
  let steps = 0;
  while (!world.state.won && !world.state.lost && steps < 120 * 60) {
    if (world.state.flame.warning > 0) {
      world.clearDialogue();
      world.walkToUse('lamp');
      let g2 = 0;
      while (world.state.player.walking && g2 < 3000) {
        world.step(1 / 60);
        g2 += 1;
        steps += 1;
      }
      for (let i = 0; i < 30; i += 1) {
        world.step(1 / 60);
        steps += 1;
      }
    } else {
      world.step(1 / 60);
      steps += 1;
    }
  }
  check('shielding every gust survives 90s: won', world.state.won);
  check('rush win seconds are 90', world.state.winSeconds === 90);
  check('rush win line names the storm held', goalLine(world.state).includes('held through the storm'));
}
{
  // Ignore every gust: the flame dies on the third.
  const world = newWorld();
  world.startRush();
  let guard = 0;
  while (!world.state.won && !world.state.lost && guard < 120 * 60) {
    world.step(1 / 60);
    guard += 1;
  }
  check('ignoring gusts loses the game', world.state.lost);
  check('the flame is out at the loss', world.state.flame.level <= 0);
  check('the loss comes before the clock runs out', world.state.timeLeft > 0);
}
console.log('story still starts at 480s');
{
  const world = newWorld();
  world.start();
  check('story mode is not rush', world.state.mode === 'story' && !world.state.rush);
  check('story timer is 480', world.state.timerTotal === 480);
}

console.log(`\nsmoke: ${passed} passed, ${failed} failed`);
process.exit(failed === 0 ? 0 : 1);
