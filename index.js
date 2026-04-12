import Game from './core/game.js';
import level1 from './levels/levels1.js';
import level2 from './levels/levels2.js'

// ─────────────────────────────────────────────
//  Particle system for destruction effects
// ─────────────────────────────────────────────
class Particle {
  constructor(x, y, color) {
    this.x = x;
    this.y = y;
    this.vx = (Math.random() - 0.5) * 8;
    this.vy = (Math.random() - 0.5) * 8 - 3;
    this.alpha = 255;
    this.size = Math.random() * 12 + 4;
    this.color = color;
    this.gravity = 0.3;
  }
  update() {
    this.x  += this.vx;
    this.y  += this.vy;
    this.vy += this.gravity;
    this.alpha -= 6;
    this.size  *= 0.96;
  }
  isDead() { return this.alpha <= 0; }
  draw(sk) {
    sk.push();
    sk.noStroke();
    sk.fill(this.color[0], this.color[1], this.color[2], this.alpha);
    sk.ellipse(this.x, this.y, this.size);
    sk.pop();
  }
}

// ─────────────────────────────────────────────
//  Bird color palette (for HUD dots)
// ─────────────────────────────────────────────
const BIRD_COLORS = {
  red:    [220,  60,  60],
  blue:   [ 60, 120, 220],
  yellow: [240, 200,  40],
  bomb:   [ 60,  60,  60],
  bigred: [180,  20,  20],
};

// ─────────────────────────────────────────────
//  p5 sketch
// ─────────────────────────────────────────────
let buttonsColumnWidth;

let s = (sk) => {
  let game       = null;
  let particles  = [];
  let prevPigCount = 0;
  let prevBoxCount = 0;
  let statusTimer  = 0;

  // ── Particles helper ─────────────────────
  function spawnParticles(x, y, color, count = 14) {
    for (let i = 0; i < count; i++) {
      particles.push(new Particle(x, y, color));
    }
  }

  // ── Level loader ─────────────────────────
  function changeLevel(levelData) {
    game.initializeLevel(levelData);
    particles    = [];
    prevPigCount = levelData.pigs.length;
    prevBoxCount = levelData.boxes.length;
    statusTimer  = 0;
  }

  // ── Assets ───────────────────────────────
  let background, redImg, blueImg, yellowImg, bombImg,
      boxImg, catapultImg, pigImg, glassImg, rockImg, bigredImg;

  sk.preload = () => {
    background  = sk.loadImage('assets/sky.png');
    redImg      = sk.loadImage('assets/red.jpg');
    blueImg     = sk.loadImage('assets/blue.webp');
    yellowImg   = sk.loadImage('assets/yellow.png');
    bombImg     = sk.loadImage('assets/bomb.png');
    boxImg      = sk.loadImage('assets/box.png');
    catapultImg = sk.loadImage('assets/catapult.png');
    pigImg      = sk.loadImage('assets/pig.png');
    glassImg    = sk.loadImage('assets/box.png');   // fallback: no glass asset
    rockImg     = sk.loadImage('assets/rock.jpeg');
    bigredImg   = sk.loadImage('assets/red.jpg');   // fallback: no bigred asset
  };

  // ── Side panel ───────────────────────────
  function drawPanel() {
    const W = buttonsColumnWidth;
    const H = sk.height;

    // Dark gradient background
    sk.noStroke();
    for (let i = 0; i < H; i++) {
      const t = i / H;
      sk.stroke(
        sk.lerp(22, 12, t),
        sk.lerp(22, 12, t),
        sk.lerp(38, 22, t)
      );
      sk.line(0, i, W, i);
    }
    sk.noStroke();

    // Top accent
    sk.fill(220, 60, 40);
    sk.rect(0, 0, W, 5);

    // ── Title ──
    sk.textAlign(sk.CENTER, sk.TOP);
    sk.textStyle(sk.BOLD);
    sk.fill(255, 220, 50);
    sk.textSize(28);
    sk.text('ANGRY', W / 2, 16);
    sk.fill(255);
    sk.textSize(22);
    sk.text('BIRDS', W / 2, 46);

    // ── Divider ──
    sk.stroke(70, 70, 95);
    sk.strokeWeight(1);
    sk.line(15, 82, W - 15, 82);
    sk.noStroke();

    // ── Bird queue ──
    sk.fill(160, 160, 185);
    sk.textSize(10);
    sk.textStyle(sk.NORMAL);
    sk.textAlign(sk.LEFT, sk.TOP);
    sk.text('BIRDS REMAINING', 15, 90);

    if (game) {
      const birds = game.birdsData;
      const idx   = game.currentBirdIndex;
      const dotR  = 10;
      const cols  = Math.floor((W - 20) / (dotR * 2 + 8));

      for (let i = 0; i < birds.length; i++) {
        const col = i % cols;
        const row = Math.floor(i / cols);
        const bx  = 18 + col * (dotR * 2 + 8) + dotR;
        const by  = 108 + row * (dotR * 2 + 10) + dotR;
        const c   = BIRD_COLORS[birds[i].type] || [200, 200, 200];

        if (i < idx) {
          // Used — grey X
          sk.stroke(70, 70, 80);
          sk.strokeWeight(2);
          sk.line(bx - 5, by - 5, bx + 5, by + 5);
          sk.line(bx + 5, by - 5, bx - 5, by + 5);
          sk.noStroke();
        } else {
          // Available
          const isCurrent = i === idx;
          sk.fill(c[0], c[1], c[2], isCurrent ? 255 : 170);
          sk.stroke(255, 255, 255, isCurrent ? 220 : 70);
          sk.strokeWeight(isCurrent ? 2.5 : 1);
          sk.ellipse(bx, by, dotR * 2);
          sk.noStroke();
          if (isCurrent) {
            // Glint
            sk.fill(255, 255, 255, 70);
            sk.ellipse(bx - 2, by - 3, dotR * 0.7);
          }
        }
      }
    }

    // ── Divider ──
    sk.stroke(70, 70, 95);
    sk.strokeWeight(1);
    sk.line(15, 196, W - 15, 196);
    sk.noStroke();

    // ── Pigs counter ──
    sk.fill(160, 160, 185);
    sk.textSize(10);
    sk.textAlign(sk.LEFT, sk.TOP);
    sk.text('PIGS LEFT', 15, 204);

    if (game) {
      sk.fill(80, 210, 80);
      sk.textSize(42);
      sk.textStyle(sk.BOLD);
      sk.textAlign(sk.CENTER, sk.TOP);
      sk.text(game.pigs.length, W / 2, 216);
      sk.textStyle(sk.NORMAL);
    }

    // ── Divider ──
    sk.stroke(70, 70, 95);
    sk.strokeWeight(1);
    sk.line(15, 272, W - 15, 272);
    sk.noStroke();

    // ── Controls ──
    sk.fill(130, 130, 155);
    sk.textSize(10);
    sk.textAlign(sk.CENTER, sk.TOP);
    sk.text('Arrastra el pájaro y suelta', W / 2, 280);
    sk.fill(255, 210, 60);
    sk.text('[SPACE] activa el poder', W / 2, 296);

    // ── Power legend ──
    const powers = [
      { type: 'yellow', label: '⚡ Turbo boost'  },
      { type: 'blue',   label: '✦  Split ×3'     },
      { type: 'bomb',   label: '💥 Explosión'     },
    ];
    for (let i = 0; i < powers.length; i++) {
      const c  = BIRD_COLORS[powers[i].type];
      const py = 320 + i * 24;
      sk.noStroke();
      sk.fill(c[0], c[1], c[2]);
      sk.ellipse(24, py + 7, 11);
      sk.fill(190, 190, 215);
      sk.textAlign(sk.LEFT, sk.TOP);
      sk.textSize(10);
      sk.text(powers[i].label, 34, py);
    }

    // ── Restart button ──
    const btnY = H - 68;
    const btnW = W - 20;
    sk.noStroke();
    sk.fill(200, 50, 30);
    sk.rect(10, btnY, btnW, 42, 8);
    // Highlight top
    sk.fill(255, 100, 80, 80);
    sk.rect(10, btnY, btnW, 12, 8);
    // Label
    sk.fill(255);
    sk.textSize(15);
    sk.textStyle(sk.BOLD);
    sk.textAlign(sk.CENTER, sk.CENTER);
    sk.text('▶  NIVEL 1', W / 2, btnY + 21);
    sk.textStyle(sk.NORMAL);

    // Bottom accent
    sk.fill(220, 60, 40);
    sk.rect(0, H - 5, W, 5);
  }

  // ── Win / Lose overlay ───────────────────
  function drawStatusOverlay() {
    if (!game || game.status === 0) return;

    statusTimer++;
    const isWin  = game.status === 1;
    const alpha  = Math.min(statusTimer * 7, 170);
    const scale  = 0.6 + 0.4 * (1 - Math.exp(-statusTimer * 0.04));
    const cx     = buttonsColumnWidth + (sk.width - buttonsColumnWidth) / 2;
    const cy     = sk.height / 2;

    // Dim overlay
    sk.push();
    sk.noStroke();
    sk.fill(0, 0, 0, alpha);
    sk.rect(buttonsColumnWidth, 0, sk.width - buttonsColumnWidth, sk.height);

    sk.translate(cx, cy);
    sk.scale(scale);

    // Glow aura
    const auraColor = isWin ? [255, 200, 0] : [200, 40, 20];
    sk.fill(auraColor[0], auraColor[1], auraColor[2], 35);
    sk.ellipse(0, 0, 400, 400);
    sk.fill(auraColor[0], auraColor[1], auraColor[2], 20);
    sk.ellipse(0, 0, 500, 500);

    // Card
    sk.fill(15, 15, 30, 220);
    sk.stroke(auraColor[0], auraColor[1], auraColor[2], 180);
    sk.strokeWeight(2);
    sk.rect(-200, -90, 400, 180, 16);

    // Text
    sk.noStroke();
    sk.textAlign(sk.CENTER, sk.CENTER);
    sk.textStyle(sk.BOLD);
    sk.fill(isWin ? sk.color(255, 220, 40) : sk.color(255, 80, 60));
    sk.textSize(52);
    sk.text(isWin ? 'YOU WIN!' : 'YOU LOSE', 0, -20);

    sk.fill(200, 200, 230);
    sk.textSize(16);
    sk.textStyle(sk.NORMAL);
    sk.text(isWin ? '¡Todos los cerdos eliminados!' : 'Sin pájaros...', 0, 30);

    sk.fill(140, 140, 165);
    sk.textSize(12);
    sk.text('Presiona "NIVEL 1" para reiniciar', 0, 60);

    sk.pop();
  }

  // ── Setup ────────────────────────────────
  sk.setup = () => {
    buttonsColumnWidth = Math.max(155, sk.windowWidth * 0.18);

    const canvas = sk.createCanvas(sk.windowWidth, sk.windowHeight);
    canvas.parent('main-container');
    canvas.position(0, 0);
    sk.textFont('monospace');

    game = new Game({
      sk, canvas,
      width: sk.width - buttonsColumnWidth,
      height: sk.height,
      offsetX: buttonsColumnWidth,
      backgroundImg: background,
      boxImg, pigImg, catapultImg, redImg,
      blueImg, yellowImg, bombImg, glassImg,
      rockImg, bigredImg,
    });

    changeLevel(level1(sk.width - buttonsColumnWidth, sk.height));
    changeLevel(level2(sk.width - buttonsColumnWidth, sk.height));

  };

  // ── Draw loop ────────────────────────────
  sk.draw = () => {
    sk.background(15, 15, 25);

    // Detect destroyed entities → burst particles
    if (game && game.levelInitialized) {
      if (game.pigs.length < prevPigCount) {
        // Spawn at each surviving pig (approximation; last destroyed has no ref)
        spawnParticles(
          buttonsColumnWidth + (sk.width - buttonsColumnWidth) * 0.55,
          sk.height * 0.55,
          [80, 220, 80], 20
        );
        prevPigCount = game.pigs.length;
      }
      if (game.boxes.length < prevBoxCount) {
        spawnParticles(
          buttonsColumnWidth + (sk.width - buttonsColumnWidth) * 0.6,
          sk.height * 0.6,
          [190, 130, 60], 10
        );
        prevBoxCount = game.boxes.length;
      }
    }

    // Game world
    game.draw(sk);

    // Particles on top of game
    particles = particles.filter(p => !p.isDead());
    for (const p of particles) {
      p.update();
      p.draw(sk);
    }

    // Side panel
    sk.push();
    drawPanel();
    sk.pop();

    // Win/Lose overlay
    drawStatusOverlay();
  };

  // ── Input ────────────────────────────────
  sk.keyPressed = () => {
    if (sk.key === ' ') game.onPowerup();
  };

  sk.mouseClicked = () => {
    const btnY = sk.height - 68;
    if (
      sk.mouseX >= 10 && sk.mouseX <= buttonsColumnWidth - 10 &&
      sk.mouseY >= btnY && sk.mouseY <= btnY + 42
    ) {
      changeLevel(level1(sk.width - buttonsColumnWidth, sk.height));
      changeLevel(level2(sk.width - buttonsColumnWidth, sk.height));

    }
  };

  sk.windowResized = () => {
    sk.resizeCanvas(sk.windowWidth, sk.windowHeight);
  };
};

const P5 = new p5(s, "main-container");