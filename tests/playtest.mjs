// Full browser play-through with real mouse clicks (Playwright): title →
// the whole puzzle chain → win → restart, plus pause and ground walking.
// Run: node tests/playtest.mjs (starts its own server on port 8901).

import { spawn } from 'node:child_process';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';

const require = createRequire(import.meta.url);
const { chromium } = require('/home/hatch/workspace/makefun/tools/node_modules/playwright-core');

const here = dirname(fileURLToPath(import.meta.url));
const root = join(here, '..');
// A fresh high port per run: a leaked server from an earlier run can never
// shadow this one.
const PORT = 8931 + Math.floor(Math.random() * 50);
const BASE = `http://localhost:${PORT}`;

let passed = 0;
let failed = 0;
const errors = [];

function check(name, cond) {
  if (cond) {
    passed += 1;
    console.log(`  ok  ${name}`);
  } else {
    failed += 1;
    console.log(`FAIL  ${name}`);
  }
}

function startServer() {
  const child = spawn('node', ['serve.ts', '--port', String(PORT)], { cwd: root, stdio: 'ignore' });
  return child;
}

async function waitForServer() {
  for (let i = 0; i < 50; i += 1) {
    try {
      const res = await fetch(`${BASE}/`);
      if (res.ok) return;
    } catch {
      // Not up yet.
    }
    await new Promise((r) => setTimeout(r, 200));
  }
  throw new Error('server did not start');
}

async function main() {
  const server = startServer();
  let browser;
  try {
    await waitForServer();
    browser = await chromium.launch();
    const page = await browser.newPage({ viewport: { width: 1280, height: 720 } });
    page.on('console', (msg) => {
      if (msg.type() === 'error') errors.push(`console: ${msg.text()}`);
    });
    page.on('pageerror', (err) => errors.push(`pageerror: ${err.message}`));

    const state = () => page.evaluate(() => window.__game.state);
    const screen = () => page.evaluate(() => window.__game.screen);
    const hotspots = () => page.evaluate(() => window.__game.hotspots);

    async function clickHotspot(id) {
      const spots = await hotspots();
      const h = spots.find((s) => s.id === id);
      if (!h) throw new Error(`hotspot ${id} not visible`);
      await page.mouse.click(h.x + h.w / 2, h.y + h.h / 2);
    }

    async function waitFor(fn, label, timeout = 8000) {
      const start = Date.now();
      while (Date.now() - start < timeout) {
        if (await page.evaluate(fn)) return true;
        await new Promise((r) => setTimeout(r, 120));
      }
      throw new Error(`timeout waiting for ${label}`);
    }

    async function clearDialogue() {
      for (let i = 0; i < 4; i += 1) {
        const open = await page.evaluate(() => window.__game.state.dialogue.length > 0);
        if (!open) return;
        await page.mouse.click(640, 300);
        await new Promise((r) => setTimeout(r, 250));
      }
      const stillOpen = await page.evaluate(() => window.__game.state.dialogue.length > 0);
      if (stillOpen) throw new Error('dialogue did not clear');
    }

    async function clickInventorySlot(index) {
      const inv = await page.evaluate(() => window.__game.state.inventory);
      const n = inv.length;
      const total = n * 72 + (n - 1) * 8;
      const x0 = (1280 - total) / 2;
      await page.mouse.click(x0 + index * 80 + 36, 636 + 36);
    }

    await page.goto(`${BASE}/`, { waitUntil: 'load' });
    await page.waitForFunction(() => window.__game !== undefined);
    check('title screen shows', (await screen()) === 'title');

    await page.mouse.click(640, 360);
    await new Promise((r) => setTimeout(r, 300));
    check('click starts the game', (await screen()) === 'play');

    await clickHotspot('gull');
    await waitFor(() => window.__game.state.dialogue.length > 0, 'gull dialogue');
    check('gull talks', true);
    await clearDialogue();

    await clickHotspot('can');
    await waitFor(() => window.__game.state.inventory.includes('can'), 'can in inventory');
    check('oil can taken', true);
    await clearDialogue();

    await clickHotspot('mat');
    await waitFor(() => window.__game.state.inventory.includes('key'), 'key in inventory');
    check('brass key found', true);
    await clearDialogue();

    await clickHotspot('door');
    await waitFor(() => window.__game.state.scene === 'workshop', 'workshop scene');
    check('door unlocks into the workshop', true);
    await clearDialogue();

    await clickHotspot('journal');
    await waitFor(() => window.__game.state.dialogue.length > 0, 'journal dialogue');
    check('journal reads', true);
    await clearDialogue();

    await clickHotspot('cloth');
    await waitFor(() => window.__game.state.inventory.includes('cloth'), 'cloth in inventory');
    check('lens cloth taken', true);
    await clearDialogue();

    await clickHotspot('drum');
    await waitFor(() => window.__game.state.canFilled, 'can filled');
    check('can filled at the drum', true);
    await clearDialogue();

    await clickInventorySlot(0);
    await new Promise((r) => setTimeout(r, 200));
    check('can selected from the inventory', (await state()).selected === 'can');
    await clickHotspot('drawer');
    await waitFor(() => window.__game.state.drawerOpen, 'drawer opens');
    check('drawer oiled open with the can', true);
    await clearDialogue();

    await clickHotspot('drawer');
    await waitFor(() => window.__game.state.inventory.includes('handle'), 'handle in inventory');
    check('crank handle taken', true);
    await clearDialogue();

    await clickHotspot('stairs');
    await waitFor(() => window.__game.state.scene === 'lamp', 'lamp room scene');
    check('stairs reach the lamp room', true);

    await clickInventorySlot(0);
    await new Promise((r) => setTimeout(r, 200));
    check('can selected again', (await state()).selected === 'can');
    await clickHotspot('lamp');
    await waitFor(() => window.__game.state.lampOiled, 'lamp oiled');
    check('lamp oiled', true);
    await clearDialogue();

    await clickHotspot('lens');
    await waitFor(() => window.__game.state.lensCleaned, 'lens cleaned');
    check('lens cleaned', true);
    await clearDialogue();

    await clickHotspot('crank');
    await waitFor(() => window.__game.state.handleFitted, 'handle fitted');
    check('handle fitted', true);
    await clearDialogue();

    await clickHotspot('crank');
    await waitFor(() => window.__game.state.won, 'won');
    check('crank turned: won', true);
    await waitFor(() => window.__game.screen === 'win', 'win screen');
    check('win screen shows', true);
    const winSeconds = (await state()).winSeconds;
    check('win recorded under the timer', winSeconds > 0 && winSeconds < 480);

    await page.keyboard.press('r');
    await new Promise((r) => setTimeout(r, 300));
    check('R restarts the run', (await screen()) === 'play' && (await state()).scene === 'cliff');

    await page.keyboard.press('p');
    await new Promise((r) => setTimeout(r, 200));
    check('P pauses', (await screen()) === 'paused');
    await page.keyboard.press('p');
    await new Promise((r) => setTimeout(r, 200));
    check('P resumes', (await screen()) === 'play');

    // Click far across the cliff (900, 650 is bare ground): the walk takes
    // ~2.6 s, so the walking flag is certainly still set 150 ms later.
    await page.mouse.click(900, 650);
    await new Promise((r) => setTimeout(r, 150));
    check('clicking ground walks Wren there', (await state()).player.walking === true);

    await page.keyboard.press('m');
    await new Promise((r) => setTimeout(r, 100));
    check('M mutes without an error', true);

    // --- The branch: trade the gull storm glass for the handle -----------
    // A fresh run, driven to the drum, then the tide pool instead of the drawer.
    await page.goto(`${BASE}/`, { waitUntil: 'load' });
    await page.waitForFunction(() => window.__game !== undefined);
    check('title shows again for the branch run', (await screen()) === 'title');
    await page.mouse.click(640, 360);
    await new Promise((r) => setTimeout(r, 300));
    check('branch run starts the Long Night', (await screen()) === 'play' && (await state()).mode === 'story');

    await clickHotspot('gull');
    await waitFor(() => window.__game.state.dialogue.length > 0, 'branch gull dialogue');
    await clearDialogue();
    await clickHotspot('can');
    await waitFor(() => window.__game.state.inventory.includes('can'), 'branch can in inventory');
    await clearDialogue();
    await clickHotspot('mat');
    await waitFor(() => window.__game.state.inventory.includes('key'), 'branch key in inventory');
    await clearDialogue();
    await clickHotspot('door');
    await waitFor(() => window.__game.state.scene === 'workshop', 'branch workshop scene');
    await clearDialogue();
    await clickHotspot('journal');
    await waitFor(() => window.__game.state.dialogue.length > 0, 'branch journal dialogue');
    await clearDialogue();
    await clickHotspot('cloth');
    await waitFor(() => window.__game.state.inventory.includes('cloth'), 'branch cloth in inventory');
    await clearDialogue();
    await clickHotspot('drum');
    await waitFor(() => window.__game.state.canFilled, 'branch can filled');
    await clearDialogue();
    await clickHotspot('doorback');
    await waitFor(() => window.__game.state.scene === 'cliff', 'branch cliff again');
    await clearDialogue();
    await clickHotspot('tidepool');
    await waitFor(() => window.__game.state.inventory.includes('glass'), 'storm glass taken');
    check('storm glass taken from the tide pool', true);
    await clearDialogue();
    await clickHotspot('gull');
    await waitFor(() => window.__game.state.inventory.includes('handle'), 'handle traded from the gull');
    check('the gull trades storm glass for the crank handle', true);
    check('the drawer stayed shut on the trade path', !(await state()).drawerOpen);
    await clearDialogue();
    await clickHotspot('door');
    await waitFor(() => window.__game.state.scene === 'workshop', 'branch workshop again');
    await clearDialogue();
    await clickHotspot('stairs');
    await waitFor(() => window.__game.state.scene === 'lamp', 'branch lamp room');
    await clickInventorySlot(0);
    await clickHotspot('lamp');
    await waitFor(() => window.__game.state.lampOiled, 'branch lamp oiled');
    await clearDialogue();
    await clickHotspot('lens');
    await waitFor(() => window.__game.state.lensCleaned, 'branch lens cleaned');
    await clearDialogue();
    await clickHotspot('crank');
    await waitFor(() => window.__game.state.handleFitted, 'branch handle fitted');
    await clearDialogue();
    await clickHotspot('crank');
    await waitFor(() => window.__game.state.won, 'branch won');
    check('trade path wins the chain', true);

    // --- Storm Rush v3: Keep the Light -----------------------------------
    // Back to the title, then into Rush by clicking its card.
    await page.goto(`${BASE}/`, { waitUntil: 'load' });
    await page.waitForFunction(() => window.__game !== undefined);
    check('title shows again after reload', (await screen()) === 'title');
    await page.mouse.click(880, 480);
    await new Promise((r) => setTimeout(r, 300));
    check('rush card starts Storm Rush', (await screen()) === 'play' && (await state()).mode === 'rush');
    check('rush starts in the lamp room with 90 seconds',
      (await state()).scene === 'lamp' && Math.abs((await state()).timeLeft - 90) < 2);
    check('rush starts with the lamp lit and a full flame',
      (await state()).lampOiled && (await state()).lensCleaned && (await state()).flame.level === 3);

    // Wait for the first gust warning, then shield it by clicking the lamp.
    // The warning opens a dialogue box, so clear it first — otherwise the
    // click advances the dialogue instead of reaching the lamp.
    await waitFor(() => window.__game.state.flame.warning > 0, 'first gust warning', 30000);
    check('a gust warning arrives', true);
    await clearDialogue();
    await clickHotspot('lamp');
    await waitFor(() => window.__game.state.flame.blocked >= 1, 'gust blocked', 8000);
    check('shielding the lamp blocks the gust', true);
    await clearDialogue();

    // Survive to the win: shield every warning, stoke when low, refill
    // when the can is empty (walk down, drum, walk back up).
    const rushEnd = Date.now() + 105000;
    let rushDone = false;
    while (Date.now() < rushEnd) {
      const st = await state();
      if (st.won || st.lost) {
        rushDone = true;
        break;
      }
      if (st.dialogue.length > 0) {
        await clearDialogue();
        continue;
      }
      if (st.flame.warning > 0) {
        await clickHotspot('lamp');
        await new Promise((r) => setTimeout(r, 300));
        continue;
      }
      if (st.flame.level < 3 && st.flame.oil > 0) {
        await clickHotspot('lamp');
        await new Promise((r) => setTimeout(r, 300));
        continue;
      }
      if (st.flame.oil === 0) {
        await clickHotspot('stairsdown');
        await waitFor(() => window.__game.state.scene === 'workshop', 'workshop for a refill', 8000);
        await clearDialogue();
        await clickHotspot('drum');
        await waitFor(() => window.__game.state.flame.oil === 2, 'can refilled', 8000);
        await clearDialogue();
        await clickHotspot('stairs');
        await waitFor(() => window.__game.state.scene === 'lamp', 'back in the lamp room', 8000);
        await clearDialogue();
        continue;
      }
      await new Promise((r) => setTimeout(r, 400));
    }
    check('rush survived to a result', rushDone);
    check('rush won by keeping the flame alive', (await state()).won);
    await waitFor(() => window.__game.screen === 'win', 'rush win screen');
    check('rush win screen shows', true);
    check('rush win is the full 90 seconds', (await state()).winSeconds === 90);

    // R restarts in the same mode.
    await page.keyboard.press('r');
    await new Promise((r) => setTimeout(r, 300));
    check('R restarts Storm Rush', (await screen()) === 'play' && (await state()).mode === 'rush');
    check('restarted Rush is back in the lamp room', (await state()).scene === 'lamp');

    // Key 2 also starts Rush from the title.
    await page.goto(`${BASE}/`, { waitUntil: 'load' });
    await page.waitForFunction(() => window.__game !== undefined);
    await page.keyboard.press('2');
    await new Promise((r) => setTimeout(r, 300));
    check('key 2 starts Storm Rush', (await screen()) === 'play' && (await state()).mode === 'rush');

    check('no console or page errors', errors.length === 0);
    if (errors.length) console.log(`  errors: ${errors.join(' | ')}`);
  } finally {
    if (browser) await browser.close();
    server.kill('SIGKILL');
  }
  console.log(`\nplaytest: ${passed} passed, ${failed} failed`);
  process.exit(failed === 0 && errors.length === 0 ? 0 : 1);
}

main().catch((err) => {
  console.error(`playtest crashed: ${err.message}`);
  process.exit(1);
});
