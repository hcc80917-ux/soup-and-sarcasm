import { loadAssets, readOriginal } from './assets.js';
import { makeScene } from './scenes.js';
import { attachOriginal } from './legacy.js';

const get = id => document.getElementById(id);
const source = get('source');
const controls = get('controls');
let game;
const ui = {
  pad: get('pad'),
  interact: get('interact'),
  held: new Set(),
  status(message) { get('status').textContent = message; },
  reset() { controls.replaceChildren(); this.pad.hidden = true; this.held.clear(); },
  button(label, action) {
    const button = document.createElement('button');
    button.textContent = label;
    button.addEventListener('click', action);
    controls.append(button);
    return button;
  }
};

for (const button of ui.pad.querySelectorAll('[data-dir]')) {
  const direction = button.dataset.dir;
  button.addEventListener('pointerdown', event => {
    button.setPointerCapture(event.pointerId);
    ui.held.add(direction);
  });
  for (const event of ['pointerup', 'pointercancel', 'lostpointercapture']) {
    button.addEventListener(event, () => ui.held.delete(direction));
  }
}
window.addEventListener('blur', () => ui.held.clear());
ui.interact.addEventListener('click', () => game?.scene.getScene('adventure')?.interact());

function boot(assets) {
  if (game) game.destroy(true);
    game = new Phaser.Game({
      type: Phaser.AUTO, parent: 'game', width: 960, height: 540,
      scale: { mode: Phaser.Scale.FIT, autoCenter: Phaser.Scale.CENTER_BOTH },
      physics: { default: 'arcade', arcade: { gravity: { x: 0, y: 0 } } },
      scene: [makeScene(assets, ui)]
    });
}

async function start() {
  try {
    if (!window.Phaser) throw new Error('Phaser 載入失敗。');
    const response = await fetch('./assets/manifest.json');
    if (!response.ok) throw new Error('No packaged assets');
    boot(await loadAssets(await response.json(), filename => './assets/' + filename));
    source.closest('header').hidden = true;
  } catch {
    ui.status('選擇 V6.3.1 HTML，以原版素材啟動開發試玩。');
  }
}

source.addEventListener('change', async () => {
  const file = source.files[0];
  if (!file) return;
  source.disabled = true;
  ui.status('載入角色及場景素材…');
  try {
    if (!window.Phaser) throw new Error('Phaser 載入失敗，請檢查網路後重新整理。');
    boot(await loadAssets(readOriginal(await file.text()), url => url));
    attachOriginal(file, get('legacy'));
  } catch (error) {
    ui.status(error.message);
  } finally {
    source.value = '';
    source.disabled = false;
  }
});
start();