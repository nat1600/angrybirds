import Base   from '../core/base.js';
import config from '../config/config.js';

class Bird extends Base {

  static BIRDS_COLLISION_DAMAGE  = 0.05;
  static BOX_COLLISION_DAMAGE    = 0.08;
  static WALLS_COLLISION_DAMAGE  = 0.08;

  constructor({ x, y, r, m, img, world, collision, life = 300, type = 'red' } = {}) {
    super({ life, canCollide: false });

    this.body = Matter.Bodies.circle(x, y, r, {
      restitution: 0.4,
      friction: 0.3,
      frictionAir: 0.005,
      collisionFilter: { category: collision },
    });

    Matter.Body.setMass(this.body, m);
    Matter.World.add(world, this.body);

    this.img          = img;
    this.initial_life = life;
    this.type         = type;
    this.world        = world;

    // Trail history
    this._trail = [];
    this._trailMax = 14;
  }

  update(birds, walls, boxes) {
    // Record trail position when moving fast enough
    const speed = this.body.speed;
    if (speed > 1.5 && this.canCollide) {
      this._trail.push({ x: this.body.position.x, y: this.body.position.y, speed });
      if (this._trail.length > this._trailMax) this._trail.shift();
    } else if (speed < 0.5) {
      // Fade trail when stopped
      if (this._trail.length > 0) this._trail.shift();
    }

    super.update(birds, walls, boxes);
  }

  show(sk, boundaries) {
    Bird.drawBird(
      sk,
      this.body.position.x, this.body.position.y,
      this.body.circleRadius, this.body.angle,
      this.img, this.life, this.initial_life,
      boundaries,
      this._trail,
      this.body.velocity,
    );
  }

  static drawBird(sk, x, y, r, a, img, l, fl, boundaries, trail = [], velocity = null) {
    const inBounds = !(
      x - r < boundaries.left  ||
      x + r > boundaries.right ||
      y - r < boundaries.top   ||
      y + r > boundaries.bottom
    );
    if (!inBounds) return;

    // ── Motion trail ──
    if (trail && trail.length > 1) {
      sk.push();
      sk.noStroke();
      for (let i = 0; i < trail.length; i++) {
        const t     = i / trail.length;
        const alpha = t * 120;
        const size  = r * 2 * t * 0.8;
        sk.fill(255, 200, 100, alpha);
        sk.ellipse(trail[i].x, trail[i].y, size);
      }
      sk.pop();
    }

    // ── Shadow ──
    sk.push();
    sk.noStroke();
    sk.fill(0, 0, 0, 35);
    sk.ellipse(x + 4, y + 4, r * 2.2, r * 1.4);
    sk.pop();

    // ── Bird sprite (with squish on fast movement) ──
    sk.push();
    sk.translate(x, y);
    sk.rotate(a);

    let scaleX = 1, scaleY = 1;
    if (velocity) {
      const speed = Math.sqrt(velocity.x ** 2 + velocity.y ** 2);
      const squish = Math.min(speed * 0.015, 0.25);
      scaleX = 1 + squish;
      scaleY = 1 - squish * 0.5;
    }
    sk.scale(scaleX, scaleY);

    sk.imageMode(sk.CENTER);
    sk.image(img, 0, 0, 2 * r, 2 * r);
    sk.pop();

    // ── Life bar ──
    if (l != null && fl != null && l < fl) {
      const barW  = 2 * r;
      const barH  = 5;
      const barY  = y - r - 12;
      const ratio = Math.max(l / fl, 0);

      sk.push();
      sk.noStroke();
      // Background
      sk.fill(60, 0, 0, 180);
      sk.rectMode(sk.CENTER);
      sk.rect(x, barY, barW + 2, barH + 2, 3);
      // Red bg
      sk.fill(200, 40, 40);
      sk.rect(x, barY, barW, barH, 2);
      // Green fill
      const g = Math.floor(ratio * 200);
      sk.fill(50, g, 50);
      sk.rectMode(sk.CORNER);
      sk.rect(x - barW / 2, barY - barH / 2, barW * ratio, barH, 2);
      sk.pop();
    }
  }
}

export default Bird;