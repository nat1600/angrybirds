import config from '../config/config.js';

const { Bounds, Constraint, World } = Matter;

const DROP_ON_DISTANCE = true;

class SlingShot {

  constructor({
    x, y, w, h, xa, ya,
    mouse, world, img,
    max_distance = 120,
    onBirdSelection = null,
  } = {}) {
    this.x = x;
    this.y = y;
    this.w = w;
    this.h = h;
    this.xa = xa;
    this.ya = ya;
    this.world = world;
    this.img = img;

    this.currentBird = null;
    this.constraint  = null;
    this.dragging    = false;
    this.mouse       = mouse;
    this.max_distance = max_distance;
    this.onBirdSelection = onBirdSelection;

    // For trajectory prediction
    this._trajectoryPoints = [];
  }

  // ── Visual ──────────────────────────────────────────────────────────────
  show(sk, boundaries) {
    sk.push();

    const inBounds = !(
      this.x - this.w / 2 < boundaries.left  ||
      this.x + this.w / 2 > boundaries.right ||
      this.y - this.h / 2 < boundaries.top   ||
      this.y + this.h / 2 > boundaries.bottom
    );
    if (!inBounds) { sk.pop(); return; }

    if (this.currentBird) {
      const bx = this.currentBird.body.position.x;
      const by = this.currentBird.body.position.y;
      const dist = this.getDistance();

      // ── Trajectory arc ──
      if (this.dragging && dist > 20) {
        this._drawTrajectory(sk, bx, by);
      }

      // ── Tension color (green → yellow → red) ──
      const t = Math.min(dist / this.max_distance, 1);
      const bandR = sk.lerp(80,  220, t);
      const bandG = sk.lerp(160, 60,  t);
      const bandB = sk.lerp(40,  20,  t);

      // Left fork attachment point
      const forkL = { x: this.xa,                  y: this.ya };
      const forkR = { x: this.xa + this.w / 10,    y: this.ya };
      const bird  = { x: bx, y: by };

      // Draw each band as a bezier curve (slight sag toward ground center)
      const sagX = (forkL.x + bird.x) / 2;
      const sagY = (forkL.y + bird.y) / 2 + dist * 0.08;

      sk.noFill();

      // Shadow
      sk.stroke(0, 0, 0, 60);
      sk.strokeWeight(6);
      sk.beginShape();
      sk.vertex(forkL.x + 2, forkL.y + 2);
      sk.quadraticVertex(sagX + 2, sagY + 2, bird.x + 2, bird.y + 2);
      sk.endShape();
      sk.beginShape();
      sk.vertex(forkR.x + 2, forkR.y + 2);
      sk.quadraticVertex(sagX + 2, sagY + 2, bird.x + 2, bird.y + 2);
      sk.endShape();

      // Band
      sk.stroke(bandR, bandG, bandB);
      sk.strokeWeight(4);
      sk.beginShape();
      sk.vertex(forkL.x, forkL.y);
      sk.quadraticVertex(sagX, sagY, bird.x, bird.y);
      sk.endShape();

      sk.strokeWeight(3);
      sk.beginShape();
      sk.vertex(forkR.x, forkR.y);
      sk.quadraticVertex(sagX, sagY, bird.x, bird.y);
      sk.endShape();

      // Highlight (lighter stripe on band)
      sk.stroke(Math.min(bandR + 60, 255), Math.min(bandG + 40, 255), Math.min(bandB + 40, 255), 120);
      sk.strokeWeight(1.5);
      sk.beginShape();
      sk.vertex(forkL.x, forkL.y);
      sk.quadraticVertex(sagX - 1, sagY - 2, bird.x, bird.y);
      sk.endShape();
    }

    // ── Catapult image ──
    if (this.img) {
      sk.imageMode(sk.CENTER);
      sk.image(this.img, this.x, this.y, this.w, this.h);
    }

    sk.pop();
  }

  // ── Trajectory prediction (simple Euler integration) ────────────────────
  _drawTrajectory(sk, bx, by) {
    const dist  = this.getDistance();
    if (dist < 15) return;

    // Estimate launch velocity (mirrors constraint physics roughly)
    const stiffness = 0.5;
    const vx = (this.xa - bx) * stiffness;
    const vy = (this.ya - by) * stiffness;
    const gravity = 0.001 * 9.8 * 60; // matter.js default gravity scaled

    let px = bx, py = by;
    let pvx = vx, pvy = vy;

    sk.noStroke();
    for (let i = 0; i < 28; i++) {
      pvx *= 0.99;
      pvy *= 0.99;
      pvy += gravity;
      px  += pvx;
      py  += pvy;

      // Fade dots out
      const alpha = sk.map(i, 0, 28, 200, 0);
      const size  = sk.map(i, 0, 28, 7, 2);
      sk.fill(255, 255, 255, alpha);
      sk.ellipse(px, py, size);
    }
  }

  // ── Update ──────────────────────────────────────────────────────────────
  update() {
    if (!this.currentBird) return;

    if (this.mouse.button === 0) {
      if (this.dragging) {
        Matter.Body.setPosition(this.currentBird.body, this.mouse.position);
      }

      if (Bounds.contains(this.currentBird.body.bounds, this.mouse.position)) {
        if (this.onBirdSelection) this.onBirdSelection();

        if (this.getDistance() > this.max_distance) {
          DROP_ON_DISTANCE ? this.detach()
            : Matter.Body.setPosition(this.currentBird.body, { x: this.xa, y: this.ya });
          this.dragging = false;
        } else {
          this.dragging = true;
        }
      } else {
        this.dragging = false;
      }

    } else if (this.dragging) {
      if (this.getDistance() <= 30) {
        Matter.Body.setPosition(this.currentBird.body, { x: this.xa, y: this.ya });
      } else {
        this.detach();
      }
    }
  }

  // ── Attach / Detach ─────────────────────────────────────────────────────
  attach(bird) {
    if (this.constraint) World.remove(this.world, this.constraint);

    this.currentBird = bird;
    this.constraint  = Constraint.create({
      pointA:    { x: this.xa, y: this.ya },
      bodyB:     bird.body,
      length:    5,
      stiffness: 0.005,
      damping:   0.01,
    });

    bird.body.collisionFilter = { ...bird.body.collisionFilter, mask: 0x0000 };
    World.add(this.world, this.constraint);
  }

  detach() {
    if (!this.currentBird || !this.constraint) return;

    this.currentBird.body.collisionFilter = {
      ...this.currentBird.body.collisionFilter,
      mask: 0xFFFF,
    };
    this.currentBird.canCollide = true;
    this.currentBird = null;
    World.remove(this.world, this.constraint);
    this.constraint = null;
    this.dragging   = false;
  }

  hasBird() { return this.currentBird != null; }

  getDistance() {
    if (!this.currentBird) return 0;
    const dx = this.xa - this.currentBird.body.position.x;
    const dy = this.ya - this.currentBird.body.position.y;
    return Math.sqrt(dx * dx + dy * dy);
  }
}

export default SlingShot;