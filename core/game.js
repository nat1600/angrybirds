import Bird      from '../entities/bird.js';
import Pig       from '../entities/pig.js';
import Box       from '../entities/box.js';
import SlingShot from './slingShot.js';
import config    from '../config/config.js';

const { Engine, World, Mouse, Events, Vector } = Matter;

// ─────────────────────────────────────────────────────────────────────────────
//  Game — physics world, entities, parallax background, game state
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
    this.birds     = [];
    this.boxes     = [];
    this.pigs      = [];
    this.walls     = [];
    this.slingshot = null;

    // ── State ──
    this.currentBirdIndex   = 0;
    this.birdsData          = [];
    this.flyingBird         = null;
    this.levelInitialized   = false;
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

    // ── Physics ──
    this.engine = Engine.create();
    this.world  = this.engine.world;

    // More realistic gravity (Matter.js 0.14.x: gravity is on the world)
    this.engine.world.gravity.y = 1.2;

    // ── Canvas ──
    this.canvas       = canvas;
    this.pixelDensity = sk.pixelDensity();

    // ── Parallax cloud state ──
    this._clouds = this._generateClouds(width, height);

    // ── Registered engine listeners ──
    this._engineListeners = [];

    // ── Screen shake ──
    this._shakeTimer     = 0;
    this._shakeIntensity = 0;
  }

  // ── Cloud generation ──────────────────────────────────────────────────────
  _generateClouds(w, h) {
    const clouds = [];
    for (let i = 0; i < 7; i++) {
      clouds.push({
        x:     Math.random() * w,
        y:     20 + Math.random() * h * 0.35,
        speed: 0.08 + Math.random() * 0.12,
        size:  0.6 + Math.random() * 0.9,
        layer: Math.floor(Math.random() * 3),  // 0=far,1=mid,2=near
      });
    }
    return clouds;
  }

  // ── Screen shake trigger ──────────────────────────────────────────────────
  triggerShake(intensity = 6, duration = 12) {
    this._shakeIntensity = intensity;
    this._shakeTimer     = duration;
  }

  // ─────────────────────────────────────────────────────────────────────────
  //  Level initialization
  // ─────────────────────────────────────────────────────────────────────────
  initializeLevel(level) {
    this.levelInitialized   = true;
    this.status             = 0;
    this.birdsMovingTrigger = false;
    this.flyingBird         = null;

    World.clear(this.world);

    // Remove previous engine listeners
    for (const { event, fn } of this._engineListeners) {
      Events.off(this.engine, event, fn);
    }
    this._engineListeners = [];

    // ── Boxes ──
    this.boxes = level.boxes.map(b => new Box({
      x: b.x, y: b.y, w: b.w, h: b.h,
      img:   b.type === 'wood'  ? this.boxImg  :
             b.type === 'glass' ? this.glassImg : this.rockImg,
      world: this.world,
      life:  b.life,
      mass:  b.life / 100,
    }));

    // ── Pigs ──
    this.pigs = level.pigs.map(p => new Pig({
      x: p.x, y: p.y, r: p.r, m: p.m,
      img:   this.pigImg,
      world: this.world,
      life:  p.life,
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
      max_distance: 130,
      onBirdSelection: () => {
        this.flyingBird = this.slingshot.currentBird;
      },
    });

    // ── Bird queue ──
    this.currentBirdIndex = 0;
    this.birds    = [];
    this.birdsData = [];

    const imgMap = {
      red:    this.redImg,
      blue:   this.blueImg,
      yellow: this.yellowImg,
      bomb:   this.bombImg,
      bigred: this.bigredImg,
    };

    for (let i = 0; i < level.birds.length; i++) {
      const b  = { ...level.birds[i] };
      b.radius = b.radius || 25;
      b.mass   = b.mass   || 5;
      b.x      = this.slingshot.x + i * 65;
      b.y      = this.slingshot.y + this.slingshot.h / 2 - b.radius;
      b.r      = 0;
      b.img    = imgMap[b.type] || this.redImg;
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

  // ─────────────────────────────────────────────────────────────────────────
  //  Main draw — called every frame
  // ─────────────────────────────────────────────────────────────────────────
  draw(sk) {
    if (!this.levelInitialized) return;

    Engine.update(this.engine);

    sk.push();

    // ── Screen shake ──
    let shakeX = 0, shakeY = 0;
    if (this._shakeTimer > 0) {
      shakeX = (Math.random() - 0.5) * this._shakeIntensity;
      shakeY = (Math.random() - 0.5) * this._shakeIntensity;
      this._shakeTimer--;
      this._shakeIntensity *= 0.85;
    }
    sk.translate(this.offsetX + shakeX, shakeY);

    // ── Background ──
    this._drawBackground(sk);

    // ── Entities ──
    this.slingshot.show(sk, this.boundaries);
    for (const box  of this.boxes)  box.show(sk, this.boundaries);
    for (const pig  of this.pigs)   pig.show(sk, this.boundaries);
    for (const bird of this.birds)  bird.show(sk, this.boundaries);
    // Walls are invisible (static bounds)

    // ── Bird queue ──
    this._drawBirdQueue(sk);

    // ── Ground overlay ──
    this._drawGround(sk);

    sk.pop();
  }

  // ── Layered background ────────────────────────────────────────────────────
  _drawBackground(sk) {
    // Sky image base
    sk.image(this.backgroundImg, 0, 0, this.width, this.height);

    // Soft sky gradient on top for depth
    sk.noStroke();
    for (let i = 0; i < 80; i++) {
      const t = i / 80;
      sk.fill(100, 160, 230, sk.lerp(35, 0, t));
      sk.rect(0, i * (this.height * 0.4 / 80), this.width, this.height * 0.4 / 80 + 1);
    }

    // ── Clouds ──
    for (const c of this._clouds) {
      c.x += c.speed;
      if (c.x - 80 * c.size > this.width) c.x = -80 * c.size;

      const alpha = c.layer === 0 ? 55 : c.layer === 1 ? 80 : 110;
      sk.noStroke();
      sk.fill(255, 255, 255, alpha);
      this._drawCloud(sk, c.x, c.y, c.size);
    }

    // ── Far hills (parallax layer 1) ──
    sk.fill(120, 175, 100, 110);
    this._drawHills(sk, this.width, this.height, 0.72, 5, 180, 80);

    // ── Near hills (parallax layer 2) ──
    sk.fill(90, 145, 75, 150);
    this._drawHills(sk, this.width, this.height, 0.82, 7, 120, 60);
  }

  _drawCloud(sk, x, y, scale) {
    sk.push();
    sk.translate(x, y);
    sk.scale(scale);
    sk.ellipse(0,   0,  70, 45);
    sk.ellipse(-28, 6,  50, 35);
    sk.ellipse( 28, 6,  50, 35);
    sk.ellipse(-12, -12, 45, 35);
    sk.ellipse( 14, -10, 40, 30);
    sk.pop();
  }

  _drawHills(sk, w, h, yFrac, count, amplitude, wavelength) {
    const baseY = h * yFrac;
    sk.beginShape();
    sk.vertex(0, h);
    for (let x = 0; x <= w; x += 8) {
      let y = baseY;
      for (let k = 0; k < count; k++) {
        y += Math.sin((x + k * 137) / wavelength + k) * amplitude / (k + 1);
      }
      sk.vertex(x, y);
    }
    sk.vertex(w, h);
    sk.endShape(sk.CLOSE);
  }

  // ── Ground overlay (dirt strip at bottom) ─────────────────────────────────
  _drawGround(sk) {
    const gH = 22;
    const y  = this.height - gH;

    // Dirt
    sk.noStroke();
    sk.fill(120, 85, 45);
    sk.rect(0, y, this.width, gH);

    // Grass stripe
    sk.fill(75, 155, 55);
    sk.rect(0, y, this.width, 8);

    // Grass tufts
    sk.fill(55, 135, 40);
    for (let x = 10; x < this.width; x += 28) {
      const jitter = Math.sin(x * 0.3) * 4;
      sk.triangle(x, y + 2, x + 6, y - 6 + jitter, x + 12, y + 2);
      sk.triangle(x + 5, y + 1, x + 11, y - 4 + jitter, x + 17, y + 1);
    }
  }

  // ─────────────────────────────────────────────────────────────────────────
  //  Bird queue animation
  // ─────────────────────────────────────────────────────────────────────────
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

  // ─────────────────────────────────────────────────────────────────────────
  //  Load next bird into slingshot
  // ─────────────────────────────────────────────────────────────────────────
  _setNextBird() {
    const b    = this.birdsData[this.currentBirdIndex++];
    const bird = new Bird({
      x: this.slingshot.xa, y: this.slingshot.ya,
      r: b.radius, m: b.mass,
      img:  b.img,
      life: b.mass * 100,
      world: this.world,
      collision: config.BIRD_CATEGORY,
      type: b.type,
    });
    this.birds.push(bird);
    this.slingshot.attach(bird);
  }

  // ─────────────────────────────────────────────────────────────────────────
  //  Power-up — called on [Space]
  // ─────────────────────────────────────────────────────────────────────────
  onPowerup() {
    if (!this.flyingBird) return;
    if (this.flyingBird.life !== this.flyingBird.initial_life) return;

    const bird = this.flyingBird;

    switch (bird.type) {

      case 'yellow':
        Matter.Body.setVelocity(bird.body, Vector.mult(bird.body.velocity, 1.8));
        this.triggerShake(3, 8);
        break;

      case 'blue': {
        const angles = [-Math.PI / 20, Math.PI / 20];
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
        const explosionRadius = 200;
        const allEntities = [...this.boxes, ...this.pigs, ...this.birds];
        for (const item of allEntities) {
          if (item === bird) continue;
          const diff = Matter.Vector.sub(item.body.position, bird.body.position);
          const dist = Matter.Vector.magnitude(diff);
          if (dist < explosionRadius) {
            // Radial impulse
            const force = (explosionRadius - dist) / explosionRadius;
            const dir   = Matter.Vector.normalise(diff);
            Matter.Body.applyForce(item.body, item.body.position,
              Matter.Vector.mult(dir, force * 0.09 * item.body.mass)
            );
            item.life -= force * 90;
          }
        }
        this.triggerShake(10, 20);
        break;
      }
    }

    this.flyingBird = null;
  }

  // ─────────────────────────────────────────────────────────────────────────
  //  Engine callbacks
  // ─────────────────────────────────────────────────────────────────────────
  _onEnginePreUpdate() {
    this.slingshot.update();
  }

  _onEngineUpdate() {
    const prevPigCount = this.pigs.length;

    this._processEntities(this.pigs,  this.pigs);
    this._processEntities(this.boxes, this.boxes);
    this._processEntities(this.birds, this.birds);

    // Shake on pig death
    if (this.pigs.length < prevPigCount) {
      this.triggerShake(7, 14);
    }

    this._checkGameOver();
    this._advanceBirdQueue();
  }

  _processEntities(list) {
    const clone = [...list];
    for (const entity of clone) {
      entity.update(this.birds, this.walls, this.boxes);
      if (entity.life <= 0) {
        World.remove(this.world, entity.body);
        const idx = list.indexOf(entity);
        if (idx !== -1) list.splice(idx, 1);
      }
    }
  }

  _checkGameOver() {
    if (this.pigs.length === 0) {
      this.status = 1;
      return;
    }
    if (this.currentBirdIndex >= this.birdsData.length) {
      const stillMoving = this.birds.some(b => b.body.speed > 0.3)
                       || !!this.slingshot.currentBird;
      if (!stillMoving) this.status = 2;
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