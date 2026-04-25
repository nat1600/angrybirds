import Base   from '../core/base.js';
import config from '../config/config.js';

class Pig extends Base {

  static BIRDS_COLLISION_DAMAGE = 12;    
  static BOX_COLLISION_DAMAGE   = 1.2;   
  static WALLS_COLLISION_DAMAGE = 1.0; 

  constructor({ x, y, r, m, img, world, life = 100 } = {}) {
    super({ life });

    this.body = Matter.Bodies.circle(x, y, r, {
      restitution: 0.4,
      friction: 0.5,
      collisionFilter: { category: config.BOX_CATEGORY },
    });

    Matter.Body.setMass(this.body, m);
    Matter.World.add(world, this.body);

    this.img          = img;
    this.initial_life = life;

    this._hurtTimer = 0;   // frames of hurt flash remaining
    this._prevLife  = life;
  }

  update(birds, walls, boxes) {
    const lifeBefore = this.life;
    super.update(birds, walls, boxes);
    if (this.life < lifeBefore) {
      this._hurtTimer = 12;  // flash for 12 frames
    }
    this._prevLife = this.life;
    if (this._hurtTimer > 0) this._hurtTimer--;
  }

  show(sk, boundaries) {
    const r  = this.body.circleRadius;
    const px = this.body.position.x;
    const py = this.body.position.y;

    const inBounds = !(
      px - r < boundaries.left  ||
      px + r > boundaries.right ||
      py - r < boundaries.top   ||
      py + r > boundaries.bottom
    );
    if (!inBounds) return;

    const healthRatio = Math.max(this.life / this.initial_life, 0);

    // ── Shadow ──
    sk.push();
    sk.noStroke();
    sk.fill(0, 0, 0, 35);
    sk.ellipse(px + 4, py + 5, r * 2.3, r * 1.4);
    sk.pop();

    // ── Hurt red tint overlay ──
    if (this._hurtTimer > 0) {
      sk.push();
      sk.noStroke();
      const a = sk.map(this._hurtTimer, 0, 12, 0, 160);
      sk.fill(255, 30, 30, a);
      sk.ellipse(px, py, r * 2.2, r * 2.2);
      sk.pop();
    }

    // ── Damage tint (pig gets darker / more injured as health drops) ──
    sk.push();
    sk.translate(px, py);
    sk.rotate(this.body.angle);
    sk.imageMode(sk.CENTER);

    // Tint towards dark/damaged green
    const tintR = sk.lerp(255, 80,  1 - healthRatio);
    const tintG = sk.lerp(255, 120, 1 - healthRatio);
    const tintB = sk.lerp(255, 60,  1 - healthRatio);
    sk.tint(tintR, tintG, tintB);

    sk.image(this.img, 0, 0, 2 * r, 2 * r);
    sk.noTint();
    sk.pop();

    // ── Life bar ──
    const barW  = 2 * r;
    const barH  = 5;
    const barY  = py - r - 12;

    sk.push();
    sk.noStroke();
    sk.fill(60, 0, 0, 180);
    sk.rectMode(sk.CENTER);
    sk.rect(px, barY, barW + 2, barH + 2, 3);
    sk.fill(180, 40, 40);
    sk.rect(px, barY, barW, barH, 2);

    const g = Math.floor(healthRatio * 200);
    sk.fill(30, g, 30);
    sk.rectMode(sk.CORNER);
    sk.rect(px - barW / 2, barY - barH / 2, barW * healthRatio, barH, 2);
    sk.pop();
  }
}

export default Pig;