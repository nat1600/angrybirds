import Bird   from '../entities/bird.js';
import Pig    from '../entities/pig.js';
import Box    from '../entities/box.js';
import SlingShot from './slingShot.js';
import config from '../config/config.js';

const { Engine, World, Mouse, Events, Vector } = Matter;

// ─────────────────────────────────────────────────────────────────────────────
//  Game — manages physics world, entities, and game state
// ─────────────────────────────────────────────────────────────────────────────
class Game {

  constructor({
    sk, canvas,
    width = 500, height = 500,
    offsetX = 0, offsetY = 0,
    backgroundImg,
    boxImg, glassImg, rockImg,
    pigImg, catapultImg,
    redImg, blueImg, yellowImg, bombImg, bigredImg,
  } = {}) {

    // ── Entity lists ──
    this.birds    = [];
    this.boxes    = [];
    this.pigs     = [];
    this.walls    = [];
    this.slingshot = null;

    // ── State ──
    this.currentBirdIndex  = 0;
    this.birdsData         = [];
    this.flyingBird        = null;
    this.levelInitialized  = false;
    this.birdsMovingTrigger = false;
    this.status = 0;  // 0: playing  1: win  2: lose

    // ── Dimensions ──
    this.width   = width;
    this.height  = height;
    this.offsetX = offsetX;
    this.offsetY = offsetY;

    this.boundaries = { left: 0, right: width, top: 0, bottom: height };

    // ── Assets ──
    this.backgroundImg = backgroundImg;
    this.boxImg        = boxImg;
    this.glassImg      = glassImg;
    this.rockImg       = rockImg;
    this.pigImg        = pigImg;
    this.catapultImg   = catapultImg;
    this.redImg        = redImg;
    this.blueImg       = blueImg;
    this.yellowImg     = yellowImg;
    this.bombImg       = bombImg;
    this.bigredImg     = bigredImg;

    // ── Physics engine ──
    this.engine = Engine.create();
    this.world  = this.engine.world;

    // ── Canvas / mouse ──
    this.canvas       = canvas;
    this.pixelDensity = sk.pixelDensity();

    // ── Private: registered engine listeners (to remove on reload) ──
    this._engineListeners = [];
  }

  // ───────────────────────────────────────────
  //  Level initialization
  // ───────────────────────────────────────────
  initializeLevel(level) {
    this.levelInitialized   = true;
    this.status             = 0;
    this.birdsMovingTrigger = false;
    this.flyingBird         = null;

    // Clear physics world
    World.clear(this.world);

    // Remove previous engine event listeners
    for (const { event, fn } of this._engineListeners) {
      Events.off(this.engine, event, fn);
    }
    this._engineListeners = [];

    // ── Boxes ──
    this.boxes = level.boxes.map(b => new Box({
      x: b.x, y: b.y, w: b.w, h: b.h,
      img: b.type === 'wood'  ? this.boxImg  :
           b.type === 'glass' ? this.glassImg : this.rockImg,
      world: this.world,
      life: b.life,
      mass: b.life / 100,
    }));

    // ── Pigs ──
    this.pigs = level.pigs.map(p => new Pig({
      x: p.x, y: p.y, r: p.r, m: p.m,
      img: this.pigImg,
      world: this.world,
      life: p.life,
    }));

    // ── Static walls ──
    this.walls = level.walls.map(w => new Box({
      x: w.x, y: w.y, w: w.w, h: w.h,
      world: this.world,
      options: { isStatic: true },
    }));

    // ── Mouse + slingshot ──
    const mouse = Mouse.create(this.canvas.elt);
    mouse.pixelRatio = this.pixelDensity;
    Mouse.setOffset(mouse, Matter.Vector.create(-this.offsetX, 0));

    const sd = level.slingshot;
    this.slingshot = new SlingShot({
      x: sd.x, y: sd.y,
      w: sd.w, h: sd.h,
      xa: sd.xa, ya: sd.ya,
      img: this.catapultImg,
      world: this.world,
      mouse,
      max_distance: 150,
      onBirdSelection: () => {
        this.flyingBird = this.slingshot.currentBird;
      },
    });

    // ── Bird queue ──
    this.currentBirdIndex = 0;
    this.birds            = [];
    this.birdsData        = [];

    const imgMap = {
      red:    this.redImg,
      blue:   this.blueImg,
      yellow: this.yellowImg,
      bomb:   this.bombImg,
      bigred: this.bigredImg,
    };

    for (let i = 0; i < level.birds.length; i++) {
      const b     = { ...level.birds[i] };
      b.radius    = b.radius || 25;
      b.mass      = b.mass   || 5;
      b.x         = this.slingshot.x + i * 70;
      b.y         = this.slingshot.y + this.slingshot.h / 2 - b.radius;
      b.r         = 0;
      b.img       = imgMap[b.type] || this.redImg;
      this.birdsData.push(b);
    }

    // ── Engine events ──
    const preUpdate  = () => this._onEnginePreUpdate();
    const postUpdate = () => this._onEngineUpdate();
    Events.on(this.engine, 'afterUpdate', preUpdate);
    Events.on(this.engine, 'afterUpdate', postUpdate);
    this._engineListeners.push(
      { event: 'afterUpdate', fn: preUpdate  },
      { event: 'afterUpdate', fn: postUpdate },
    );
  }

  // ───────────────────────────────────────────
  //  Main draw call (called every frame)
  // ───────────────────────────────────────────
  draw(sk) {
    if (!this.levelInitialized) return;

    sk.push();
    Engine.update(this.engine);

    sk.translate(this.offsetX, 0);
    sk.image(this.backgroundImg, 0, 0, this.width, this.height);

    this.slingshot.show(sk, this.boundaries);

    for (const box  of this.boxes)  box.show(sk, this.boundaries);
    for (const pig  of this.pigs)   pig.show(sk, this.boundaries);
    for (const bird of this.birds)  bird.show(sk, this.boundaries);
    for (const wall of this.walls)  wall.show(sk, this.boundaries);

    this._drawBirdQueue(sk);

    sk.pop();
  }

  // ───────────────────────────────────────────
  //  Draw queued birds walking toward slingshot
  // ───────────────────────────────────────────
  _drawBirdQueue(sk) {
    for (let i = this.currentBirdIndex; i < this.birdsData.length; i++) {
      const b = this.birdsData[i];

      Bird.drawBird(sk, b.x, b.y, b.radius, b.r, b.img, null, null, this.boundaries);

      if (this.birdsMovingTrigger) {
        if (i === this.currentBirdIndex && Math.abs(b.x - this.slingshot.x) < 5) {
          this._setNextBird();
          this.birdsMovingTrigger = false;
        }
        b.x -= 0.5;
        b.r -= 0.1;
      }
    }
  }

  // ───────────────────────────────────────────
  //  Load next bird into slingshot
  // ───────────────────────────────────────────
  _setNextBird() {
    const b    = this.birdsData[this.currentBirdIndex++];
    const bird = new Bird({
      x: this.slingshot.xa, y: this.slingshot.ya,
      r: b.radius, m: b.mass,
      img: b.img,
      life: b.mass * 100,
      world: this.world,
      collision: config.BIRD_CATEGORY,
      type: b.type,
    });
    this.birds.push(bird);
    this.slingshot.attach(bird);
  }

  // ───────────────────────────────────────────
  //  Power-up (called on [Space])
  // ───────────────────────────────────────────
  onPowerup() {
    if (!this.flyingBird) return;
    if (this.flyingBird.life !== this.flyingBird.initial_life) return;

    const bird = this.flyingBird;

    switch (bird.type) {

      case 'yellow':
        Matter.Body.setVelocity(bird.body, Vector.mult(bird.body.velocity, 1.5));
        break;

      case 'blue': {
        const angles = [-Math.PI / 32, Math.PI / 32];
        for (const angle of angles) {
          const clone = new Bird({
            x: bird.body.position.x,
            y: bird.body.position.y,
            r: bird.body.circleRadius,
            m: bird.body.mass,
            img: bird.img,
            life: bird.life,
            world: this.world,
            collision: config.BIRD_CATEGORY,
            type: bird.type,
          });
          Matter.Body.setVelocity(clone.body, Vector.rotate(bird.body.velocity, angle));
          this.birds.push(clone);
        }
        break;
      }

      case 'bomb': {
        const allEntities = [...this.boxes, ...this.pigs, ...this.birds];
        for (const item of allEntities) {
          if (item === bird) continue;
          const dist = Matter.Vector.magnitude(
            Matter.Vector.sub(bird.body.position, item.body.position)
          );
          item.life -= 0.2 * dist;
        }
        break;
      }
    }

    this.flyingBird = null;
  }

  // ───────────────────────────────────────────
  //  Engine pre-update: update slingshot
  // ───────────────────────────────────────────
  _onEnginePreUpdate() {
    this.slingshot.update();
  }

  // ───────────────────────────────────────────
  //  Engine post-update: collisions, death, game-over
  // ───────────────────────────────────────────
  _onEngineUpdate() {
    this._processEntities(this.pigs,  'pigs');
    this._processEntities(this.boxes, 'boxes');
    this._processEntities(this.birds, 'birds');

    this._checkGameOver();
    this._advanceBirdQueue();
  }

  /** Update and remove dead entities from a list */
  _processEntities(list, key) {
    const clone = [...list];
    for (let i = 0; i < clone.length; i++) {
      const entity = clone[i];
      entity.update(this.birds, this.walls, this.boxes);
      if (entity.life <= 0) {
        World.remove(this.world, entity.body);
        list.splice(list.indexOf(entity), 1);
      }
    }
  }

  _checkGameOver() {
    if (this.pigs.length === 0) {
      this.status = 1;  // win
      return;
    }
    if (this.currentBirdIndex >= this.birdsData.length) {
      const stillMoving = this.birds.some(b => b.body.speed > 0.3)
                       || !!this.slingshot.currentBird;
      if (!stillMoving) this.status = 2;  // lose
    }
  }

  _advanceBirdQueue() {
    if (
      this.currentBirdIndex < this.birdsData.length &&
      !this.slingshot.currentBird &&
      !this.birdsMovingTrigger
    ) {
      this.birdsMovingTrigger = true;
    }
  }
}

export default Game;