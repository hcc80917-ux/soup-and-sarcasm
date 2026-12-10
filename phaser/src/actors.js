const rate = { walk: 7, run: 9, sit: 5, eat: 5, scooter: 5 };
const ATLAS = 'approved-characters';

export function registerAnimations(scene, roles, approved) {
  roles.forEach((actions, role) => {
    for (const [action, count] of Object.entries(actions)) {
      const key = `${role}-${action}`;
      scene.anims.create({
        key, frames: Array.from({ length: count }, (_, frame) => ({ key: key + '-' + frame })),
        frameRate: rate[action], repeat: action === 'sit' ? 0 : -1
      });
    }
  });
  if (!approved) return;
  for (const [key, animation] of Object.entries(approved.animations)) {
    scene.anims.create({
      key: ATLAS + '-' + key, frames: animation.frames.map(frame => ({ key: ATLAS, frame })),
      frameRate: animation.fps, repeat: animation.repeat
    });
  }
}

export function actor(scene, role, x, y, profile = {}, approved) {
  const image = approved
    ? scene.add.sprite(x, y, ATLAS, role + '-idle-0').setOrigin(.5, 88 / 96).setScale(approved.roles[role].scale)
    : scene.add.sprite(x, y, role + '-walk-0').setOrigin(.5, 212 / 224);
  let currentAction;
  return {
    image,
    get action() { return currentAction; },
    face(dx) {
      if (!approved && Math.abs(dx) > 4) image.setFlipX((dx < 0) !== (profile.faces === 'left'));
    },
    play(action) {
      if (action === currentAction) return;
      currentAction = action;
      if (approved) {
        const key = role + '-' + (action === 'sit' ? 'seated' : action);
        if (approved.animations[key]) image.play(ATLAS + '-' + key, true);
        else image.play(ATLAS + '-' + role + '-idle', true);
      } else if (action === 'idle') {
        image.anims.stop();
        image.setTexture(role + '-walk-0');
      } else {
        image.play(role + '-' + action, true);
      }
    }
  };
}
