import { locations, locationArtwork } from './locations.js';
import { actor, registerAnimations } from './actors.js';
import { entrances, ingredients, stops, refereeQuestions } from './gameplay.js';

export function makeScene(assets, ui, network) {
  return class Adventure extends Phaser.Scene {
    constructor() { super('adventure'); }

    preload() {
      if (assets.ride) this.load.atlas('approved-ride', assets.ride.image, assets.ride.atlas);
      if (assets.approved) this.load.atlas('approved-characters',
        './assets/approved-characters/characters.png', './assets/approved-characters/atlas.json');
      for (const [key, url] of Object.entries(assets.textures)) this.load.image(key, url);
    }

    create() {
      registerAnimations(this, assets.roles, assets.approved);
      if (assets.ride) this.anims.create({ key:'approved-ride-loop',
        frames:assets.ride.frames.map(frame=>({ key:'approved-ride',frame })), frameRate:6, repeat:-1 });
      this.keys = this.input.keyboard.addKeys('W,A,S,D,UP,DOWN,LEFT,RIGHT,E,SHIFT');
      this.enter('base');
    }

    reset() {
      this.cameras.main.setBackgroundColor('#362b47');
      this.time.removeAllEvents();
      this.tweens.killAll();
      this.collider?.destroy();
      this.collider = null;
      this.children.removeAll(true);
      this.party = null;
      this.road = null;
      this.rideLayers = null;
      this.active = null;
      ui.reset();
    }

    travel(name) {
      if (network.room?.role === 1) ui.status('由房主切換搭檔的共同場景。');
      else if (network.room) network.room.go(name).catch(network.error);
      else this.enter(name);
    }

    actionButton(label, effect) {
      this.effects.set(label, effect);
      return ui.button(label, () => {
        if (network.room) network.room.action(label).catch(network.error);
        else effect();
      });
    }

    receiveAction(event) {
      this.effects.get(event?.name)?.();
    }

    makeActor(role, x, y) {
      return actor(this, role, x, y, assets.calibration[role], assets.approved);
    }

    background(key) {
      return this.add.image(0, 0, key).setOrigin(0).setDisplaySize(960, 540);
    }

    enter(id) {
      this.reset();
      this.mode = id;
      this.effects = new Map();
      if (id !== 'base') ui.button('回基地', () => this.travel('base'));
      if (id === 'base') this.base();
      if (id === 'ride') this.ride();
      if (id === 'cook') this.cook();
      if (id === 'sea') this.seat(assets.locations.sea ? 'location-sea' : '安靜', '一起在海邊坐坐');
      const location = locations.find(entry => entry.id === id);
      if (location && id !== 'sea') this.visit(location);
      if (id === 'living') this.living();
      if (id === 'referee') this.referee();
      if (id === 'lake' || id === 'marathon') this.run(id);
    }

    base() {
      this.background('基地');
      ui.button('百日跑步', () => this.travel('lake'));
      ui.button('古都半馬', () => this.travel('marathon'));
      if (!network.room) ui.button('裁判之路', () => this.travel('referee'));
      ui.status('神奇搭檔基地｜方向鍵、WASD 或觸控移動，靠近入口按 E 或互動。');
      ui.pad.hidden = false;
      const blocks = this.physics.add.staticGroup();
      for (const [x, y, w, h] of [[480, 224, 960, 42], [480, 386, 100, 42]]) {
        const block = this.add.rectangle(x, y, w, h, 0x342846, .35);
        this.physics.add.existing(block, true);
        blocks.add(block);
      }
      this.physics.world.setBounds(65, 255, 830, 255);
      this.party = [0, 1].map(role => {
        const x = 330 + role * 45;
        const body = this.add.zone(x, 466, 27, 20);
        this.physics.add.existing(body);
        body.body.setCollideWorldBounds(true);
        return { controller: this.makeActor(role, x, 466), body };
      });
      this.collider = this.physics.add.collider(this.party.map(member => member.body), blocks);
      this.controlled = network.room?.role ?? this.controlled ?? 0;
      const switchRole = ui.button('', () => {
        this.controlled = 1 - this.controlled;
        label();
      });
      const label = () => {
        switchRole.textContent = '目前控制：' + ['黃雞湯', '狗嘴教練'][this.controlled] + '（切換）';
      };
      label();
      switchRole.disabled = Boolean(network.room);
      for (const name of ['無限雞湯','宇宙級應援','狗嘴攻擊','戰術領域']) {
        this.actionButton(name, () => {
          const fx = this.add.text(480, 300, name, { fontSize: '24px', color: '#ffdb99', stroke: '#3a274d', strokeThickness: 5 }).setOrigin(.5).setDepth(600);
          this.tweens.add({ targets: fx, y: 250, alpha: 0, duration: 1000, onComplete: () => fx.destroy() });
        });
      }
      const map = ui.button('小島地點', () => {
        const hidden = list.hidden;
        list.hidden = !hidden;
        map.setAttribute('aria-expanded', String(hidden));
      });
      map.setAttribute('aria-expanded', 'false');
      const list = document.createElement('div');
      list.hidden = true;
      map.after(list);
      for (const entry of locations) {
        const button = ui.button(entry.title, () => this.travel(entry.id));
        list.append(button);
      }
      for (const door of entrances) {
        this.add.ellipse(door.x, door.y, 100, 32, 0x443259, .58);
        this.add.text(door.x, door.y + 13, door.title, {
          fontSize: '18px', backgroundColor: '#332746', padding: { x: 8, y: 4 }
        }).setOrigin(.5);
      }
    }

    visit(location) {
      if (locationArtwork(location.id, assets.locations)) {
        this.background(assets.locations[location.id] ? 'location-' + location.id : 'location-default');
      } else {
        this.cameras.main.setBackgroundColor('#2b2342');
      }
      this.add.text(480, 270, location.title, { fontSize: '38px', color: '#fff2da' }).setOrigin(.5);
      ui.status('小島地點｜' + location.title);
    }

    interact() {
      if (this.mode === 'base' && this.active) this.travel(this.active.id);
    }

    ride() {
      this.road = this.add.tileSprite(0, 0, 960, 540, '環島').setOrigin(0);
      const far = this.add.tileSprite(0, 0, 960, 540, '環島').setOrigin(0).setDepth(-1);
      const near = this.add.tileSprite(0, 0, 960, 540, '環島').setOrigin(0).setDepth(4);
      this.rideLayers = [{sprite:far,name:'far',rate:.25},{sprite:this.road,name:'road',rate:1},{sprite:near,name:'near',rate:1.65}];
      const backdrop = index => {
        for (const {sprite,name} of this.rideLayers) {
          const key = `ride-${index}-${name}`;
          const exists = this.textures.exists(key);
          sprite.setVisible(name==='road' || exists);
          const texture = exists ? key : '環島';
          sprite.setTexture(texture);
          sprite.setTileScale(540 / this.textures.get(texture).getSourceImage().height);
          sprite.tilePositionX = 0;
        }
      };
      const rider = assets.ride;
      const pair = rider
        ? this.add.sprite(473, 507, 'approved-ride', rider.frames[0])
          .setOrigin(rider.originX ?? .5, rider.originY ?? 1).setDisplaySize(280, 280)
        : this.add.sprite(473, 507, '1-scooter-0').setOrigin(.5, 308 / 320).setScale(1.22);
      pair.setDepth(2).play(rider ? 'approved-ride-loop' : '1-scooter');
      let index = 0;
      const caption = () => ui.status(`小金門環島｜${index + 1} / ${stops.length}・${stops[index]}`);
      backdrop(0);
      caption();
      let paused = false;
      const pause = this.actionButton('停留欣賞風景', () => {
        if (paused || index === stops.length) return;
        paused = true;
        this.rideSpeed = 0;
        pair.anims.pause();
        pause.disabled = true;
        resume.disabled = false;
        next.disabled = true;
        ui.status(`小金門環島｜${index + 1} / ${stops.length}・停留欣賞風景`);
      });
      const resume = this.actionButton('繼續旅程', () => {
        if (!paused) return;
        paused = false;
        this.rideSpeed = index % 2 ? .045 : .09;
        pair.anims.resume();
        pause.disabled = false;
        resume.disabled = true;
        next.disabled = false;
        caption();
      });
      resume.disabled = true;
      const next = this.actionButton('騎往下一站', () => {
        if (paused || index >= stops.length) return;
        index++;
        if (index === stops.length) {
          this.rideLayers = null;
          pair.anims.stop();
          pause.disabled = true;
          next.disabled = true;
          ui.status('環島完成！一起完成八段旅程。');
        } else {
          this.rideSpeed = index % 2 ? .045 : .09;
          backdrop(index);
          caption();
          if (index === stops.length - 1) next.textContent = '完成環島';
        }
      });
      this.rideSpeed = .09;
    }

    run(id) {
      const lake = id === 'lake';
      this.background(lake ? '百日' : '古都');
      const runners = [this.makeActor(0, 130, 415), this.makeActor(1, 115, 475)];
      const goal = lake ? 10 : 1;
      let completed = 0;
      const finish = this.add.rectangle(793, 436, 6, 112, 0xffefd6).setAngle(12);
      finish.setVisible(!lake);
      const go = this.actionButton(lake ? '開始今天的跑步' : '開始共同衝線', () => {
        if (go.disabled) return;
        go.disabled = true;
        for (const [index, runner] of runners.entries()) {
          runner.image.x = 115 + 15 * (1 - index);
          runner.play('run');
          this.tweens.add({
            targets: runner.image, x: 858 - 17 * index, duration: 4300 + 180 * index,
            onComplete: () => { runner.play('idle'); }
          });
        }
        this.time.delayedCall(4480, () => {
          completed++;
          if (completed === goal) {
            ui.status(lake ? '完成十個代表性跑步日程。' : '古都半馬｜兩位搭檔一起跑過終點線。');
          } else {
            go.disabled = false;
            ui.status(`湖畔百日跑步｜已完成 ${completed} / ${goal} 天`);
          }
        });
      });
      ui.status(lake ? '湖畔百日跑步｜十個代表性日程' : '古都半馬｜共同衝線試玩');
    }

    referee() {
      this.background('基地').setTint(0x66577c);
      const question = this.add.text(480, 205, '', {
        fontSize: 26, color: '#fff0ca', align: 'center', wordWrap: { width: 720 },
        padding: { x: 20, y: 16 }, backgroundColor: '#261c36'
      }).setOrigin(.5);
      let round = 0, score = 0;
      const render = () => {
        ui.reset();
        ui.button('回基地', () => this.travel('base'));
        if (round === refereeQuestions.length) {
          question.setText('裁判挑戰完成');
          ui.status(`答對 ${score} / ${refereeQuestions.length} 題`);
          ui.button('再試一次', () => this.enter('referee'));
          return;
        }
        const [prompt, correct, other, third, explanation] = refereeQuestions[round];
        const options = [correct, other, third];
        options.push(...options.splice(0, round % 3));
        question.setText(prompt);
        ui.status(`裁判之路｜${round + 1} / ${refereeQuestions.length}`);
        const buttons = options.map(answer => ui.button(answer, () => {
          for (const button of buttons) button.disabled = true;
          if (answer === correct) score++;
          ui.status((answer === correct ? '答對了。' : '正確判決：' + correct + '。') + explanation);
          ui.button('下一題', () => { round++; render(); });
        }));
      };
      render();
    }

    cook() {
      this.background('廚房');
      const soup = this.makeActor(0, 350, 452);
      const coach = this.makeActor(1, 660, 447);
      if (assets.approved) soup.play('sit');
      const bowl = this.add.ellipse(640, 398, 87, 30, 0xceb296);
      const ladle = this.add.rectangle(640, 375, 7, 51, 0x79442d).setOrigin(.5, 1);
      if (assets.approved) { bowl.setVisible(false); ladle.setVisible(false); }
      const chosen = new Set();
      ui.status('廚房｜選擇食材，請教練攪拌料理。');
      const food = ingredients.map(item => this.actionButton(item, () => {
        if (food.every(button => button.disabled)) return;
        chosen.add(item);
        ui.status('已選食材：' + [...chosen].join('、'));
        stir.disabled = false;
      }));
      const eat = this.actionButton('一起吃飯', () => {
        if (eat.disabled) return;
        eat.disabled = true;
        soup.image.setPosition(386, 478);
        coach.image.setPosition(578, 478);
        soup.play('sit');
        coach.play('sit');
        const table = this.add.ellipse(482, 488, 315, 66, 0xad7950).setStrokeStyle(3, 0x633e2c);
        table.setDepth(2);
        this.add.ellipse(482, 477, 67, 22, 0xffe5b5).setDepth(3);
        ui.status('黃雞湯坐下，準備一起吃飯。');
        const serve = () => {
          soup.play('eat');
          coach.play('sit');
          ui.status('一起吃飯｜' + [...chosen].join('、'));
          ui.button('吃飽了，去客廳', () => this.travel('living'));
        };
        if (assets.approved) this.time.delayedCall(350, serve);
        else soup.image.once('animationcomplete-0-sit', serve);
      });
      eat.disabled = true;
      const stir = this.actionButton('教練攪拌料理', () => {
        if (stir.disabled) return;
        stir.disabled = true;
        food.forEach(button => { button.disabled = true; });
        if (assets.approved) coach.play('cook');
        else coach.image.setFlipX(true);
        ui.status('教練正在攪拌料理。');
        if (!assets.approved) this.tweens.add({ targets: coach.image, angle: { from: -3, to: 3 }, duration: 280, yoyo: true, repeat: 3 });
        this.tweens.add({
          targets: ladle, angle: { from: -29, to: 29 }, x: { from: 627, to: 650 },
          duration: 280, yoyo: true, repeat: 3,
          onComplete: () => { if (assets.approved) coach.play('idle'); coach.image.setAngle(0); eat.disabled = false; bowl.setFillStyle(0xffc47c); ui.status('開飯了！'); }
        });
      });
      stir.disabled = true;
    }

    seat(art, caption) {
      this.background(art);
      this.makeActor(0, 355, 475).play('sit');
      this.makeActor(1, 585, 475).play('sit');
      ui.status(caption);
    }

    living() {
      this.seat('吃飽', '吃飽了，在客廳坐坐。');
      this.actionButton('滑手機', () => ui.status('兩人在客廳滑手機。'));
      this.actionButton('一起看電視', () => ui.status('兩人在客廳一起看電視。'));
    }

    moveMember(member, dx, dy, speed) {
      const { body, controller } = member;
      const { image } = controller;
      const length = Math.hypot(dx, dy);
      const factor = length ? speed / length : 0;
      body.body.setVelocity(dx * factor, dy * factor);
      image.setPosition(body.x, body.y).setDepth(body.y);
      controller.face(dx * factor);
      controller.play(speed && length ? (assets.approved && dx <= 0 ? 'idle' : speed > 170 ? 'run' : 'walk') : 'idle');
    }

    update(_, delta) {
      const direction = assets.ride?.faces === 'right' ? 1 : -1;
      for (const {sprite, rate} of this.rideLayers ?? []) {
        sprite.tilePositionX += direction * delta * this.rideSpeed * rate;
      }
      if (!this.party) return;
      const k = this.keys, p = ui.held;
      const dx = Number(k.D.isDown || k.RIGHT.isDown || p.has('right'))
        - Number(k.A.isDown || k.LEFT.isDown || p.has('left'));
      const dy = Number(k.S.isDown || k.DOWN.isDown || p.has('down'))
        - Number(k.W.isDown || k.UP.isDown || p.has('up'));
      const player = this.party[this.controlled];
      const partner = this.party[1 - this.controlled];
      const { x, y } = player.body;
      const followX = x - partner.body.x;
      const followY = y - partner.body.y;
      const distance = Math.hypot(followX, followY);
      const followSpeed = Math.min(170, Math.max(0, (distance - 54) * 7));
      this.moveMember(player, dx, dy, (k.SHIFT.isDown || p.has('run')) ? 240 : 170);
      if (network.room) {
        const { controller } = player;
        network.room.position(x, y, controller.action, controller.image.flipX);
        const remote = network.partner;
        partner.body.body.setVelocity(0);
        partner.controller.image.setVisible(Boolean(remote));
        if (remote) {
          const image = partner.controller.image;
          const factor = Math.min(1, delta / 95);
          image.setPosition(image.x + (remote.x - image.x) * factor, image.y + (remote.y - image.y) * factor)
            .setDepth(remote.y);
          if (!assets.approved) image.setFlipX(remote.flip);
          partner.controller.play(['walk','run'].includes(remote.action) ? remote.action : 'idle');
        }
      } else {
        this.moveMember(partner, followX, followY, followSpeed);
      }
      this.active = entrances.find(door => Phaser.Math.Distance.Between(x, y, door.x, door.y) < 61);
      ui.interact.disabled = !this.active;
      if (Phaser.Input.Keyboard.JustDown(k.E)) this.interact();
    }
  };
}