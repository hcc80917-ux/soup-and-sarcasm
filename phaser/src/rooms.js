import { initializeApp } from '../vendor/firebase.js';
import { getAuth, signInAnonymously, connectAuthEmulator } from '../vendor/firebase.js';
import {
  getDatabase, ref, get, set, push, onValue, onChildAdded, onDisconnect, serverTimestamp,
  connectDatabaseEmulator
} from '../vendor/firebase.js';

export async function connectRoom(config, wantedCode, callbacks) {
  const app = initializeApp(config.firebase, 'phaser-room');
  const auth = getAuth(app);
  const db = getDatabase(app);
  if (config.emulator) {
    connectAuthEmulator(auth, 'http://127.0.0.1:9099', { disableWarnings: true });
    connectDatabaseEmulator(db, '127.0.0.1', 9000);
  }
  const { user } = await signInAnonymously(auth);
  const uid = user.uid;
  const invited = wantedCode.trim().toLowerCase();
  if (invited && !/^[a-f0-9]{24}$/.test(invited)) throw new Error('房號應為 24 位十六進位字元');
  const code = invited || Array.from(crypto.getRandomValues(new Uint8Array(12)), b => b.toString(16).padStart(2, '0')).join('');
  const at = path => ref(db, 'phaserRooms/' + code + '/' + path);
  let role = invited ? 1 : 0;
  if (invited) {
    const host = await get(at('host'));
    if (!host.exists()) throw new Error('找不到房間');
    if (host.val() === uid) role = 0;
    else await set(at('guest'), uid);
  } else {
    await set(at('host'), uid);
  }
  const presence = at('positions/' + role);
  let off = [];
  let scene = null;
  let lastPositionTime = 0;
  let lastPosition = '';
  let closed = false;
  let stopActions = () => {};
  off.push(onValue(ref(db, '.info/connected'), async snapshot => {
    callbacks.connection(snapshot.val() === true);
    if (snapshot.val() !== true || closed) return;
    lastPositionTime = 0;
    lastPosition = '';
    try { await onDisconnect(presence).remove(); } catch (error) { callbacks.error(error); }
  }));
  off.push(onValue(at('positions/' + (1 - role)), snapshot => callbacks.partner(snapshot.val())));
  off.push(onValue(at('scene'), snapshot => {
    const next = snapshot.val();
    if (!next || next.id === scene?.id) return;
    stopActions();
    scene = next;
    callbacks.scene(next.name);
    stopActions = onChildAdded(at('actions/' + next.id), event => callbacks.action(event.val()));
  }));
  return {
    code, role,
    async go(name) {
      if (role !== 0) return;
      await set(at('scene'), { name, id: crypto.randomUUID() });
    },
    async action(name) {
      if (!scene) return;
      await push(at('actions/' + scene.id), { name, role, at: serverTimestamp() });
    },
    position(x, y, action, flip) {
      const time = performance.now();
      const position = { x: Math.round(x), y: Math.round(y), action, flip };
      const signature = JSON.stringify(position);
      if (time - lastPositionTime < 90 || signature === lastPosition) return;
      lastPositionTime = time;
      lastPosition = signature;
      set(presence, position).catch(callbacks.error);
    },
    async close() {
      closed = true;
      off.forEach(stop => stop());
      off = [];
      stopActions();
      await set(presence, null);
    }
  };
}
