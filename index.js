import Game   from './core/game.js';
import level1 from './levels/levels1.js';
import level2 from './levels/levels2.js';
import level3 from './levels/levels3.js';

// ─────────────────────────────────────────────
//  Particle system
// ─────────────────────────────────────────────
class Particle {
  constructor(x, y, color) {
    this.x  = x;
    this.y  = y;
    this.vx = (Math.random() - 0.5) * 9;
    this.vy = (Math.random() - 0.5) * 9 - 4;
    this.alpha = 255;
    this.size  = Math.random() * 14 + 5;
    this.color = color;
  }
  update() {
    this.x  += this.vx;
    this.y  += this.vy;
    this.vy += 0.35;
    this.alpha -= 6;
    this.size  *= 0.95;
    this.vx    *= 0.97;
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
//  Constants
// ─────────────────────────────────────────────
const BIRD_COLORS = {
  red:    [220,  60,  60],
  blue:   [ 60, 120, 220],
  yellow: [240, 200,  40],
  bomb:   [ 60,  60,  60],
  bigred: [180,  20,  20],
};

const LEVELS = [level1, level2, level3];
const LEVEL_LABELS = ['Nivel 1', 'Nivel 2', 'Nivel 3'];
const LEVEL_SUBTITLES = ['Las Torres', 'La Pirámide', 'El Castillo'];

const MEMBERS = [
  { initials: 'JS', first: 'Juan Steban',   last: 'Acevedo Salinas',  color: [255, 110, 110], bg: [220,  60,  60] },
  { initials: 'JP', first: 'Juan Pablo',    last: 'Ovalle Gomez',     color: [ 90, 160, 255], bg: [ 60, 120, 220] },
  { initials: 'KN', first: 'Karem Nataly',  last: 'Sierra Molina',    color: [255, 215,  80], bg: [220, 180,  40] },
  { initials: 'FE', first: 'Fabio Esteban', last: 'Murcia Martínez',  color: [ 90, 215, 140], bg: [ 60, 180, 100] },
];

let panelW;

// ─────────────────────────────────────────────
//  Sketch
// ─────────────────────────────────────────────
let s = (sk) => {
  let game         = null;
  let particles    = [];
  let prevPigs     = 0;
  let prevBoxes    = 0;
  let statusTimer  = 0;
  let currentLevel = 0;

  function spawnBurst(x, y, color, n = 16) {
    for (let i = 0; i < n; i++) particles.push(new Particle(x, y, color));
  }

  function changeLevel(idx) {
    currentLevel = idx;
    const levelData = LEVELS[idx](sk.width - panelW, sk.height);
    game.initializeLevel(levelData);
    particles    = [];
    prevPigs     = levelData.pigs.length;
    prevBoxes    = levelData.boxes.length;
    statusTimer  = 0;
  }

  // ── Assets ───────────────────────────────
  let background, redImg, blueImg, yellowImg, bombImg,
      boxImg, catapultImg, pigImg, glassImg, rockImg, bigredImg;

  sk.preload = () => {
    background  = sk.loadImage('assets/sky.png');
    redImg      = sk.loadImage('assets/red.jpg');
    blueImg     = sk.loadImage('assets/samantha.png');
    yellowImg   = sk.loadImage('assets/yellow.png');
    bombImg     = sk.loadImage('assets/bomb.png');
    boxImg      = sk.loadImage('assets/box.png');
    catapultImg = sk.loadImage('assets/catapult.png');
    pigImg      = sk.loadImage('assets/pig.png');
    glassImg    = sk.loadImage('assets/glass.jpg');
    rockImg     = sk.loadImage('assets/rock.jpeg');
    bigredImg   = sk.loadImage('assets/red.jpg');
  };

  // ── Helpers de panel ─────────────────────
  function _divider(sk, W, y) {
    sk.stroke(65, 65, 90);
    sk.strokeWeight(1);
    sk.line(15, y, W - 15, y);
    sk.noStroke();
  }

  function _sectionLabel(sk, W, y, label) {
    sk.noStroke();
    sk.fill(155, 155, 180);
    sk.textSize(9);
    sk.textStyle(sk.NORMAL);
    sk.textAlign(sk.CENTER, sk.TOP);
    sk.text(label, W / 2, y);
  }

  // ── Side panel ───────────────────────────
  function drawPanel() {
    const W = panelW;
    const H = sk.height;

    // Background gradient
    sk.noStroke();
    for (let i = 0; i < H; i++) {
      const t = i / H;
      sk.stroke(
        sk.lerp(22, 12, t),
        sk.lerp(22, 12, t),
        sk.lerp(42, 26, t)
      );
      sk.line(0, i, W, i);
    }
    sk.noStroke();

    // Accent bars top/bottom
    sk.fill(220, 60, 40);
    sk.rect(0, 0, W, 5);
    sk.rect(0, H - 5, W, 5);

    // ── Title ──
    sk.textAlign(sk.CENTER, sk.TOP);
    sk.textStyle(sk.BOLD);
    sk.fill(255, 220, 50);
    sk.textSize(28);
    sk.text('ANGRY', W / 2, 14);
    sk.fill(255);
    sk.textSize(22);
    sk.text('BIRDS', W / 2, 44);

    _divider(sk, W, 80);
    _sectionLabel(sk, W, 88, 'SELECCIONAR NIVEL');

    // ── Level buttons ──
    for (let i = 0; i < LEVELS.length; i++) {
      const btnY     = 106 + i * 52;
      const btnW     = W - 20;
      const isActive = i === currentLevel;

      sk.noStroke();
      sk.fill(isActive ? sk.color(200, 80, 30) : sk.color(45, 45, 68));
      sk.rect(10, btnY, btnW, 44, 7);

      sk.fill(255, 255, 255, isActive ? 45 : 15);
      sk.rect(10, btnY, btnW, 11, 7);

      if (isActive) {
        sk.fill(255, 220, 50);
        sk.ellipse(20, btnY + 22, 8);
      }

      sk.textAlign(sk.CENTER, sk.CENTER);
      sk.fill(isActive ? 255 : 180, isActive ? 255 : 180, isActive ? 255 : 210);
      sk.textStyle(sk.BOLD);
      sk.textSize(13);
      sk.text(LEVEL_LABELS[i], W / 2, btnY + 14);
      sk.textStyle(sk.NORMAL);
      sk.textSize(10);
      sk.fill(isActive ? sk.color(255, 200, 120) : sk.color(120, 120, 150));
      sk.text(LEVEL_SUBTITLES[i], W / 2, btnY + 30);
    }

    _divider(sk, W, 270);
    _sectionLabel(sk, W, 278, 'PÁJAROS');

    // ── Bird queue ──
    if (game) {
      const birds = game.birdsData;
      const idx   = game.currentBirdIndex;
      const dotR  = 9;
      const cols  = Math.floor((W - 20) / (dotR * 2 + 7));

      for (let i = 0; i < birds.length; i++) {
        const col = i % cols;
        const row = Math.floor(i / cols);
        const bx  = 16 + col * (dotR * 2 + 7) + dotR;
        const by  = 294 + row * (dotR * 2 + 8) + dotR;
        const c   = BIRD_COLORS[birds[i].type] || [200, 200, 200];

        if (i < idx) {
          sk.stroke(65, 65, 75);
          sk.strokeWeight(2);
          sk.line(bx - 5, by - 5, bx + 5, by + 5);
          sk.line(bx + 5, by - 5, bx - 5, by + 5);
          sk.noStroke();
        } else {
          const curr = i === idx;
          sk.fill(c[0], c[1], c[2], curr ? 255 : 165);
          sk.stroke(255, 255, 255, curr ? 220 : 65);
          sk.strokeWeight(curr ? 2.5 : 1);
          sk.ellipse(bx, by, dotR * 2);
          sk.noStroke();
          if (curr) {
            sk.fill(255, 255, 255, 65);
            sk.ellipse(bx - 2, by - 3, dotR * 0.7);
          }
        }
      }
    }

    // ── Pig counter ──
    _divider(sk, W, H - 238);
    _sectionLabel(sk, W, H - 230, 'CERDOS');

    if (game) {
      sk.fill(80, 210, 80);
      sk.textSize(42);
      sk.textStyle(sk.BOLD);
      sk.textAlign(sk.CENTER, sk.TOP);
      sk.text(game.pigs.length, W / 2, H - 216);
      sk.textStyle(sk.NORMAL);
    }

    // ── Integrantes ──
    _divider(sk, W, H - 170);
    _sectionLabel(sk, W, H - 162, 'INTEGRANTES');

    const cardH   = 36;
    const cardGap = 4;
    const cardX   = 10;
    const cardW   = W - 20;
    const avatarR = 26;

    for (let i = 0; i < MEMBERS.length; i++) {
      const m   = MEMBERS[i];
      const cy  = H - 148 + i * (cardH + cardGap);
      const bg  = m.bg;
      const col = m.color;
      const ax  = cardX + 19;
      const ay  = cy + cardH / 2;

      // Card bg
      sk.noStroke();
      sk.fill(30, 30, 52);
      sk.rect(cardX, cy, cardW, cardH, 5);

      // Left color strip
      sk.fill(bg[0], bg[1], bg[2]);
      sk.rect(cardX, cy, 3, cardH, 5);
      sk.rect(cardX + 2, cy, 2, cardH);

      // Avatar halo
      sk.fill(bg[0], bg[1], bg[2], 40);
      sk.ellipse(ax, ay, avatarR + 6);

      // Avatar circle
      sk.fill(bg[0], bg[1], bg[2], 85);
      sk.ellipse(ax, ay, avatarR);

      // Initials
      sk.fill(col[0], col[1], col[2]);
      sk.textAlign(sk.CENTER, sk.CENTER);
      sk.textStyle(sk.BOLD);
      sk.textSize(9);
      sk.text(m.initials, ax, ay);

      // First name
      sk.fill(220, 220, 248);
      sk.textAlign(sk.LEFT, sk.TOP);
      sk.textStyle(sk.BOLD);
      sk.textSize(11);
      sk.text(m.first, cardX + 34, cy + 6);

      // Last name
      sk.fill(130, 130, 165);
      sk.textStyle(sk.NORMAL);
      sk.textSize(10);
      sk.text(m.last, cardX + 34, cy + 19);
    }
  }

  // ── Win/Lose overlay ─────────────────────
  function drawStatusOverlay() {
    if (!game || game.status === 0) return;
    statusTimer++;

    const isWin = game.status === 1;
    const alpha = Math.min(statusTimer * 7, 165);
    const scale = 0.6 + 0.4 * (1 - Math.exp(-statusTimer * 0.04));
    const cx    = panelW + (sk.width - panelW) / 2;
    const cy    = sk.height / 2;
    const aura  = isWin ? [255, 200, 0] : [200, 40, 20];

    sk.push();
    sk.noStroke();
    sk.fill(0, 0, 0, alpha);
    sk.rect(panelW, 0, sk.width - panelW, sk.height);

    sk.translate(cx, cy);
    sk.scale(scale);

    sk.fill(aura[0], aura[1], aura[2], 28);
    sk.ellipse(0, 0, 460, 460);

    sk.fill(12, 12, 28, 215);
    sk.stroke(aura[0], aura[1], aura[2], 175);
    sk.strokeWeight(2);
    sk.rect(-230, -110, 460, 220, 18);

    sk.noStroke();
    sk.textAlign(sk.CENTER, sk.CENTER);
    sk.textStyle(sk.BOLD);
    sk.fill(isWin ? sk.color(255, 220, 40) : sk.color(255, 80, 60));
    sk.textSize(54);
    sk.text(isWin ? 'YOU WIN!' : 'YOU LOSE', 0, -30);

    sk.fill(200, 200, 230);
    sk.textStyle(sk.NORMAL);
    sk.textSize(16);
    sk.text(isWin ? '¡Todos los cerdos eliminados!' : 'Sin pájaros...', 0, 18);

    if (isWin && currentLevel < LEVELS.length - 1) {
      sk.fill(255, 210, 60);
      sk.textSize(13);
      sk.text(`Selecciona "${LEVEL_LABELS[currentLevel + 1]}" para continuar`, 0, 52);
    } else {
      sk.fill(135, 135, 160);
      sk.textSize(12);
      sk.text('Selecciona un nivel para reiniciar', 0, 52);
    }

    sk.pop();
  }

  // ── Hit test for level buttons ────────────
  function checkLevelButtons() {
    for (let i = 0; i < LEVELS.length; i++) {
      const btnY = 106 + i * 52;
      if (
        sk.mouseX >= 10 && sk.mouseX <= panelW - 10 &&
        sk.mouseY >= btnY && sk.mouseY <= btnY + 44
      ) {
        changeLevel(i);
        return;
      }
    }
  }

  // ── Setup ────────────────────────────────
  sk.setup = () => {
    panelW = Math.max(160, sk.windowWidth * 0.18);

    const canvas = sk.createCanvas(sk.windowWidth, sk.windowHeight);
    canvas.parent('main-container');
    canvas.position(0, 0);
    sk.textFont('monospace');

    game = new Game({
      sk, canvas,
      width:   sk.width - panelW,
      height:  sk.height,
      offsetX: panelW,
      backgroundImg: background,
      boxImg, pigImg, catapultImg, redImg,
      blueImg, yellowImg, bombImg,
      glassImg,
      rockImg, bigredImg,
    });

    changeLevel(0);
  };

  // ── Draw loop ────────────────────────────
  sk.draw = () => {
    sk.background(15, 15, 25);

    if (game && game.levelInitialized) {
      if (game.pigs.length < prevPigs) {
        spawnBurst(
          panelW + (sk.width - panelW) * 0.55,
          sk.height * 0.55,
          [80, 220, 80], 22
        );
        prevPigs = game.pigs.length;
      }
      if (game.boxes.length < prevBoxes) {
        spawnBurst(
          panelW + (sk.width - panelW) * 0.60,
          sk.height * 0.60,
          [200, 140, 60], 12
        );
        prevBoxes = game.boxes.length;
      }
    }

    game.draw(sk);

    particles = particles.filter(p => !p.isDead());
    for (const p of particles) { p.update(); p.draw(sk); }

    sk.push();
    drawPanel();
    sk.pop();

    drawStatusOverlay();
  };

  // ── Input ────────────────────────────────
  sk.keyPressed = () => {
    if (sk.key === ' ') game.onPowerup();
    if (sk.key === '1') changeLevel(0);
    if (sk.key === '2') changeLevel(1);
    if (sk.key === '3') changeLevel(2);
  };

  sk.mouseClicked = () => {
    checkLevelButtons();
  };

  sk.windowResized = () => {
    sk.resizeCanvas(sk.windowWidth, sk.windowHeight);
  };
};

const P5 = new p5(s, "main-container");