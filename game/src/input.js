// Mouse and keyboard input: hover labels, hotspot clicks, inventory
// selection, dialogue advance, Tab cycling, pause / mute / restart keys.
// All coordinates are translated from CSS pixels to the 1280×720 logical
// field before hit-testing.

import { FIELD } from './config.js';
import { MUTE_BTN, PAUSE_BTN } from './render.js';

function inRect(x, y, r) {
  return x >= r.x && x <= r.x + r.w && y >= r.y && y <= r.y + r.h;
}

export function createInput(canvas, api) {
  function toLogical(event) {
    const rect = canvas.getBoundingClientRect();
    return {
      x: ((event.clientX - rect.left) / rect.width) * FIELD.width,
      y: ((event.clientY - rect.top) / rect.height) * FIELD.height,
    };
  }

  function pickInventory(x, y) {
    const slots = api.inventorySlots();
    for (let i = 0; i < slots.length; i += 1) {
      if (inRect(x, y, slots[i])) return slots[i].item;
    }
    return null;
  }

  canvas.addEventListener('mousemove', (event) => {
    const { x, y } = toLogical(event);
    const view = api.getView();
    let hover = null;
    if (view.screen === 'play' && !view.dialogueOpen) {
      const item = pickInventory(x, y);
      if (item) {
        hover = { verb: 'Use', label: api.itemLabel(item) };
      } else {
        const hotspot = api.pickHotspot(x, y);
        if (hotspot) hover = hotspot;
      }
    }
    api.onHover(hover, x, y);
  });

  canvas.addEventListener('mouseleave', () => {
    api.onHover(null, -1, -1);
  });

  canvas.addEventListener('click', (event) => {
    const { x, y } = toLogical(event);
    const view = api.getView();
    if (view.screen === 'title') {
      // A card click picks the mode; anywhere else starts the Long Night.
      api.onStart(api.titleCardAt(x, y) ?? 'story');
      return;
    }
    if (view.screen === 'win' || view.screen === 'lose') {
      api.onRestart();
      return;
    }
    if (view.screen === 'paused') {
      api.onPauseToggle();
      return;
    }
    if (view.dialogueOpen) {
      api.onDialogueAdvance();
      return;
    }
    if (inRect(x, y, MUTE_BTN)) {
      api.onMuteToggle();
      return;
    }
    if (inRect(x, y, PAUSE_BTN)) {
      api.onPauseToggle();
      return;
    }
    const item = pickInventory(x, y);
    if (item) {
      api.onSelect(item);
      return;
    }
    const hotspot = api.pickHotspot(x, y);
    if (hotspot) {
      api.onHotspot(hotspot.id);
      return;
    }
    api.onGround(x, y);
  });

  window.addEventListener('keydown', (event) => {
    const view = api.getView();
    const key = event.key;
    if (key === 'Enter' || key === ' ') {
      event.preventDefault();
      if (view.screen === 'title') api.onStart();
      else if (view.screen === 'win' || view.screen === 'lose') api.onRestart();
      else if (view.screen === 'play') api.onConfirm();
      return;
    }
    if (key === '1' || key === '2') {
      if (view.screen === 'title') api.onStart(key === '2' ? 'rush' : 'story');
      return;
    }
    if (key === 'Tab') {
      event.preventDefault();
      if (view.screen === 'play') api.onCycle(event.shiftKey ? -1 : 1);
      return;
    }
    if (key === 'p' || key === 'P' || key === 'Escape') {
      if (view.screen === 'play' || view.screen === 'paused') api.onPauseToggle();
      return;
    }
    if (key === 'm' || key === 'M') {
      api.onMuteToggle();
      return;
    }
    if (key === 'r' || key === 'R') {
      if (view.screen === 'win' || view.screen === 'lose') api.onRestart();
      return;
    }
    if (key >= '1' && key <= '4') {
      if (view.screen === 'play') api.onSelectIndex(Number(key) - 1);
    }
  });
}
