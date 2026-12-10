import { actor, registerAnimations } from './actors.js';
import { entrances, ingredients, stops } from './gameplay.js';

export function makeScene(assets, ui) {
  return class Adventure extends Phaser.Scene {
    constructor() { super('adventure'); }

    preload() {
      for (const [key, url] of Object.entries(assets.textures)) this.load.image(key, url);
    }

    create() {
      registerAnimations(this, assets.roles);
      this.keys = this.input.keyboard.addKeys('W,A,S,D,UP,DOWN,LEFT,RIGHT,E');
      this.enter('base');
    }

    reset() {
      this.time.removeAllEvents();
      this.tweens.killAll();
      this.collider?.destroy();
      this.collider = null;
      this.children.removeAll(true);
      this.runner = null;
      this.road = null;
      this.active = null;
      ui.reset();
    }

    background(key) {
      return this.add.image(0, 0, key).setOrigin(0).setDisplaySize(960, 540);
    }

    enter(id) {
      this.reset();
      this.mode = id;
      if (id !== 'base') ui.button('回基地', () => this.enter('base'));
      if (id === 'base') this.base();
      if (id === 'ride') this.ride();
      if (id === 'cook') this.cook();
      if (id === 'sea') this.seat('安靜', '一起在海邊坐坐');
      if (id === 'living') this.living();
    }

    base() {
      this.background('基地');
      ui.status('神奇搭檔基地｜方向鍵、WASD 或觸控移動，靠近入口按 E 或互動。');
      ui.pad.hidden = false;
      const blocks = this.physics.add.staticGroup();
      for (const [x, y, w, h] of [[480, 224, 960, 42], [480, 386, 100, 42]]) {
        const block = this.add.rectangle(x, y, w, h, 0x342846, .35);
        this.physics.add.existing(block, true);
        blocks.add(block);
      }
      this.body = this.add.zone(330, 466, 27, 20);
      this.physics.add.existing(this.body);
      this.body.body.setCollideWorldBounds(true);
      this.physics.world.setBounds(65, 255, 830, 255);
      this.collider = this.physics.add.collider(this.body, blocks);
      this.runner = actor(this, 0, 330, 466);
      this.partner = actor(this, 1, 375, 466);
      for (const door of entrances) {
        this.add.ellipse(door.x, door.y, 100, 32, 0x443259, .58);
        this.add.text(door.x, door.y + 13, door.title, {
          fontSize: '18px', backgroundColor: '#332746', padding: { x: 8, y: 4 }
        }).setOrigin(.5);
      }
    }

    interact() {
      if (this.mode === 'base' && this.active) this.enter(this.active.id);
    }

    ride() {
      const texture = this.textures.get('環島').getSourceImage();
      this.road = this.add.tileSprite(0, 0, 960, 540, '環島').setOrigin(0);
      this.road.setTileScale(540 / texture.height);
      const pair = this.add.sprite(473, 507, '1-scooter-0')
        .setOrigin(.5, 308 / 320).setScale(1.22).setFlipX(true);
      pair.play('1-scooter');
      this.tweens.add({ targets: pair, y: 503, duration: 330, yoyo: true, repeat: -1 });
      let index = 0;
      const caption = () => ui.status(`小金門環島｜${index + 1} / ${stops.length}・${stops[index]}`);
      caption();
      const next = ui.button('騎往下一站', () => {
        index++;
        if (index === stops.length) {
          this.road = null;
          this.tweens.killTweensOf(pair);
          pair.anims.stop();
          next.disabled = true;
          ui.status('環島完成！一起完成八段旅程。');
        } else {
          this.rideSpeed = index % 2 ? .045 : .09;
          caption();
          if (index === stops.length - 1) next.textContent = '完成環島';
        }
      });
      this.rideSpeed = .09;
    }

    cook() {
      this.background('廚房');
      const soup = actor(this, 0, 350, 452);
      const coach = actor(this, 1, 660, 447);
      const bowl = this.add.ellipse(640, 398, 87, 30, 0xceb296);
      const ladle = this.add.rectangle(640, 375, 7, 51, 0x79442d).setOrigin(.5, 1);
      const chosen = new Set();
      ui.status('廚房｜選擇食材，請教練攪拌料理。');
      const food = ingredients.map(item => ui.button(item, () => {
        chosen.add(item);
        ui.status('已選食材：' + [...chosen].join('、'));
        stir.disabled = false;
      }));
      const eat = ui.button('一起吃飯', () => {
        eat.disabled = true;
        soup.image.setPosition(386, 478);
        coach.image.setPosition(578, 478);
        soup.play('sit');
        coach.play('sit');
        const table = this.add.ellipse(482, 488, 315, 66, 0xad7950).setStrokeStyle(3, 0x633e2c);
        table.setDepth(2);
        this.add.ellipse(482, 477, 67, 22, 0xffe5b5).setDepth(3);
        ui.status('黃雞湯坐下，準備一起吃飯。');
        soup.image.once('animationcomplete-0-sit', () => {
          soup.play('eat');
          coach.play('eat');
          ui.status('一起吃飯｜' + [...chosen].join('、'));
          ui.button('吃飽了，去客廳', () => this.enter('living'));
        });
      });
      eat.disabled = true;
      const stir = ui.button('教練攪拌料理', () => {
        stir.disabled = true;
        food.forEach(button => { button.disabled = true; });
        coach.image.setFlipX(true);
        ui.status('教練正在攪拌料理。');
        this.tweens.add({ targets: coach.image, angle: { from: -3, to: 3 }, duration: 280, yoyo: true, repeat: 3 });
        this.tweens.add({
          targets: ladle, angle: { from: -29, to: 29 }, x: { from: 627, to: 650 },
          duration: 280, yoyo: true, repeat: 3,
          onComplete: () => { coach.image.setAngle(0); eat.disabled = false; bowl.setFillStyle(0xffc47c); ui.status('開飯了！'); }
        });
      });
      stir.disabled = true;
    }

    seat(art, caption) {
      this.background(art);
      actor(this, 0, 355, 475).play('sit');
      actor(this, 1, 585, 475).play('sit');
      ui.status(caption);
    }

    living() {
      this.seat('吃飽', '吃飽了，在客廳坐坐。');
      ui.button('滑手機', () => ui.status('兩人在客廳滑手機。'));
      ui.button('一起看電視', () => ui.status('兩人在客廳一起看電視。'));
    }

    update(_, delta) {
      if (this.road) this.road.tilePositionX += delta * this.rideSpeed;
      if (!this.runner) return;
      const k = this.keys, p = ui.held;
      const dx = Number(k.D.isDown || k.RIGHT.isDown || p.has('right'))
        - Number(k.A.isDown || k.LEFT.isDown || p.has('left'));
      const dy = Number(k.S.isDown || k.DOWN.isDown || p.has('down'))
        - Number(k.W.isDown || k.UP.isDown || p.has('up'));
      this.body.body.setVelocity(dx * 170, dy * 170);
      if (dx && dy) this.body.body.velocity.normalize().scale(170);
      const { x, y } = this.body;
      this.runner.image.setPosition(x, y).setDepth(y);
      if (dx) this.runner.image.setFlipX(dx < 0);
      if (dx || dy) this.runner.play('walk');
      else if (this.runner.image.anims.isPlaying) this.runner.play('idle');
      this.partner.image.setDepth(this.partner.image.y);
      this.active = entrances.find(door => Phaser.Math.Distance.Between(x, y, door.x, door.y) < 61);
      ui.interact.disabled = !this.active;
      if (Phaser.Input.Keyboard.JustDown(k.E)) this.interact();
    }
  };
}