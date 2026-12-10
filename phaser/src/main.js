import { readOriginal } from './assets.js';
import { loadAssets } from './assets.js';
import { makeScene } from './scenes.js';

const get = id => document.getElementById(id);
const controls = get('controls');
let game;
const netStatus = get('net-status');
const network = { room: null, partner: null, error: error => { netStatus.textContent = error.message; } };
const scene = () => game?.scene.getScene('adventure');

async function setupRooms() {
  const panel = get('room-panel');
  const response = await fetch('./room-config.json');
  if (!response.ok) return;
  const config = await response.json();
  if (!config.firebase) return;
  const { connectRoom } = await import('./rooms.js');
  panel.hidden = false;
  const entry = get('room-code');
  const open = get('room-open');
  const join = get('room-join');
  const leave = get('room-leave');
  const enter = async code => {
    open.disabled = join.disabled = true;
    try {
      let pendingScene, ready = false;
      const pendingActions = [];
      const room = await connectRoom(config, code, {
        connection: connected => { netStatus.textContent = connected ? '已連線' : '重新連線中'; },
        partner: value => { network.partner = value; },
        scene: name => { if (ready) scene()?.enter(name); else pendingScene = name; },
        action: event => { if (ready) scene()?.receiveAction(event); else pendingActions.push(event); },
        error: network.error
      });
      network.room = room;
      ready = true;
      if (pendingScene) scene()?.enter(pendingScene);
      for (const event of pendingActions) scene()?.receiveAction(event);
      entry.value = room.code;
      leave.disabled = false;
      if (room.role === 0) await room.go('base');
    } catch (error) {
      network.error(error);
      open.disabled = join.disabled = false;
    }
  };
  open.onclick = () => enter('');
  join.onclick = () => { if (entry.value.trim()) enter(entry.value); };
  leave.onclick = async () => {
    const room = network.room;
    network.room = network.partner = null;
    leave.disabled = true;
    open.disabled = join.disabled = false;
    scene()?.enter('base');
    try { await room?.close(); } catch (error) { network.error(error); }
  };
}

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
      scene: [makeScene(assets, ui, network)]
    });
}

async function addApproved(assets) {
  const response = await fetch('./assets/approved-characters/animations.json');
  if (response.ok) assets.approved = await response.json();
  return assets;
}

async function start() {
  try {
    if (!window.Phaser) throw new Error('Phaser 載入失敗。');
    const response = await fetch('./assets/manifest.json');
    if (!response.ok) {
      const chooser = document.getElementById('source');
      chooser.hidden = false;
      chooser.onchange = async () => {
        try {
          const file = chooser.files[0];
          if (!file) return;
          boot(await addApproved(await loadAssets(readOriginal(await file.text()), url => url)));
          chooser.hidden = true;
          setupRooms().catch(network.error);
        } catch (error) { ui.status(error.message); }
      };
      ui.status('目前分支缺少素材包：可開啟線上試玩，或載入原版 V6.3.1。');
      return;
    }
    boot(await addApproved(await loadAssets(await response.json(), filename => './assets/' + filename)));
    setupRooms().catch(network.error);
  } catch (error) {
    ui.status('遊戲啟動失敗：' + error.message);
  }
}

start();
