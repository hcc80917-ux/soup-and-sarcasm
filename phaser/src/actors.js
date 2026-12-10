const rate = { walk: 7, run: 9, sit: 5, eat: 5, scooter: 5 };

export function registerAnimations(scene, roles) {
  roles.forEach((actions, role) => {
    for (const [action, count] of Object.entries(actions)) {
      const key = `${role}-${action}`;
      scene.anims.create({
        key,
        frames: Array.from({ length: count }, (_, frame) => ({ key: key + '-' + frame })),
        frameRate: rate[action],
        repeat: action === 'sit' ? 0 : -1
      });
    }
  });
}

export function actor(scene, role, x, y, profile = {}) {
  const image = scene.add.sprite(x, y, role + '-walk-0').setOrigin(.5, 212 / 224);
  let currentAction;
  return {
    image,
    get action() { return currentAction; },
    face(dx) {
      if (Math.abs(dx) > 4) image.setFlipX((dx < 0) !== (profile.faces === 'left'));
    },
    play(action) {
      if (action === currentAction) return;
      currentAction = action;
      if (action === 'idle') {
        image.anims.stop();
        image.setTexture(role + '-walk-0');
      } else {
        image.play(role + '-' + action, true);
      }
    }
  };
}