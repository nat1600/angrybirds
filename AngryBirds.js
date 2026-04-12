const { Engine, World, Mouse, MouseConstraint, Events } = Matter;

let engine, world, bird, ground, redImg, boxImg, pigImg;
let boxes = [], pigs = [];
let mouseConstraint, slingshot;
let bg;
let score = 0;
let birdsLeft = 5;
let gameState = 'playing';
let collisionHandler;

function preload() {
  redImg = loadImage('birdred.jpg');
  boxImg = loadImage('box.png');
  pigImg = loadImage('pig-removebg-preview.png');
}

function setup() {
  const canvas = createCanvas(680, 480);

  engine = Engine.create();
  world = engine.world;

  bg = new Background(width, height);

  const mouse = Mouse.create(canvas.elt);
  mouse.pixelRatio = pixelDensity();

  mouseConstraint = MouseConstraint.create(engine, {
    mouse: mouse,
    collisionFilter: { mask: 2 }
  });
  World.add(world, mouseConstraint);

  bird = new Bird(150, 375, 20, 5, redImg);
  slingshot = new SlingShot(bird);

  Events.on(engine, 'afterUpdate', () => slingshot.fly(mouseConstraint));

  // Collision: bird damages pigs and boxes
  collisionHandler = Events.on(engine, 'collisionStart', (event) => {
    const pairs = event.pairs;
    for (const pair of pairs) {
      const { bodyA, bodyB } = pair;
      const vel = Math.sqrt(
        Math.pow(bodyA.velocity.x - bodyB.velocity.x, 2) +
        Math.pow(bodyA.velocity.y - bodyB.velocity.y, 2)
      );
      const dmg = vel * 6;

      for (const pig of pigs) {
        if (pig.dead) continue;
        if (bodyA === pig.body || bodyB === pig.body) {
          pig.takeDamage(dmg);
          if (pig.dead) score += 500;
        }
      }

      for (const box of boxes) {
        if (box.dead) continue;
        if (bodyA === box.body || bodyB === box.body) {
          box.takeDamage(dmg * 0.4);
          if (box.dead) score += 100;
        }
      }
    }
  });

  buildLevel();
  ground = new Ground(width / 2, height - 10, width, 20);
}

function buildLevel() {
  boxes = [];
  pigs = [];

  // ── Tower 1 (left cluster) ─────────────────────────────────────────
  // Base row
  for (let i = 0; i < 3; i++) {
    boxes.push(new Box(430 + i * 55, height - 75, 50, 50, boxImg));
  }
  // Second row
  for (let i = 0; i < 2; i++) {
    boxes.push(new Box(457 + i * 55, height - 125, 50, 50, boxImg));
  }
  // Top
  boxes.push(new Box(484, height - 175, 50, 50, boxImg));

  // Pig on top of tower 1
  pigs.push(new Pig(484, height - 215, 22, pigImg));

  // ── Tower 2 (right cluster) ────────────────────────────────────────
  for (let i = 0; i < 3; i++) {
    boxes.push(new Box(590 + i * 30, height - 75, 28, 50, boxImg));
  }
  for (let i = 0; i < 2; i++) {
    boxes.push(new Box(605 + i * 30, height - 125, 28, 50, boxImg));
  }
  boxes.push(new Box(620, height - 170, 28, 40, boxImg));

  // Pig on top of tower 2
  pigs.push(new Pig(620, height - 205, 22, pigImg));

  // ── Ground pigs ───────────────────────────────────────────────────
  pigs.push(new Pig(510, height - 45, 22, pigImg));

  // ── Scattered boxes ───────────────────────────────────────────────
  boxes.push(new Box(650, height - 75, 40, 40, boxImg));
  boxes.push(new Box(390, height - 55, 35, 35, boxImg));
}

function draw() {
  Engine.update(engine);

  // Background
  bg.show();

  // Update & show objects
  slingshot.show();

  if (!bird.dead) bird.show();
  bird.update();

  // Mark bird as launched once it leaves sling zone
  if (!slingshot.hasBird() && !bird.launched && !bird.dead) {
    bird.launched = true;
  }

  ground.show();

  for (const box of boxes) {
    box.update();
    box.show();
  }

  for (const pig of pigs) {
    pig.update();
    pig.show();
  }

  // HUD
  drawHUD();

  // Win/lose check
  checkGameState();
  if (gameState !== 'playing') drawEndScreen();
}

function drawHUD() {
  // Score panel
  noStroke();
  fill(0, 0, 0, 120);
  rect(8, 8, 160, 50, 8);

  fill(255, 220, 0);
  textSize(13);
  textAlign(LEFT, TOP);
  textStyle(BOLD);
  text('SCORE', 18, 14);
  textSize(22);
  text(score, 18, 28);

  // Birds remaining
  fill(0, 0, 0, 120);
  rect(8, 66, 160, 38, 8);
  fill(255);
  textSize(13);
  text('BIRDS LEFT: ' + birdsLeft, 18, 76);

  // Pigs remaining
  const pigsAlive = pigs.filter(p => !p.dead).length;
  fill(0, 0, 0, 120);
  rect(8, 112, 160, 38, 8);
  fill(120, 255, 80);
  textSize(13);
  text('PIGS LEFT: ' + pigsAlive, 18, 122);

  // Controls hint
  fill(255, 255, 255, 180);
  textSize(11);
  textStyle(NORMAL);
  textAlign(CENTER, BOTTOM);
  text('Drag bird to aim • SPACE to reload', width / 2, height - 6);
}

function checkGameState() {
  if (gameState !== 'playing') return;

  const pigsAlive = pigs.filter(p => !p.dead).length;
  if (pigsAlive === 0) {
    gameState = 'win';
  } else if (birdsLeft <= 0 && bird.dead) {
    gameState = 'lose';
  }
}

function drawEndScreen() {
  // Overlay
  fill(0, 0, 0, 160);
  rect(0, 0, width, height);

  textAlign(CENTER, CENTER);
  if (gameState === 'win') {
    fill(255, 220, 0);
    textSize(52);
    textStyle(BOLD);
    text('🎉 VICTORY!', width / 2, height / 2 - 40);
    fill(255);
    textSize(26);
    text('Score: ' + score, width / 2, height / 2 + 20);
  } else {
    fill(255, 80, 80);
    textSize(52);
    textStyle(BOLD);
    text('💀 GAME OVER', width / 2, height / 2 - 40);
    fill(255);
    textSize(26);
    text('Score: ' + score, width / 2, height / 2 + 20);
  }

  fill(255, 255, 255, 200);
  textSize(16);
  textStyle(NORMAL);
  text('Press R to restart', width / 2, height / 2 + 65);
}

function keyPressed() {
  if (key === 'r' || key === 'R') {
    restartGame();
    return;
  }

  if (key === ' ' && gameState === 'playing') {
    if (!slingshot.hasBird() && bird.dead) {
      if (birdsLeft > 0) {
        birdsLeft--;
        World.remove(world, bird.body);
        bird = new Bird(150, 375, 20, 5, redImg);
        slingshot.attach(bird);
      }
    }
  }
}

function restartGame() {
  // Remove all bodies
  World.clear(world);
  Engine.clear(engine);

  // Rebuild world
  engine = Engine.create();
  world = engine.world;

  const canvas = document.querySelector('canvas');
  const mouse = Mouse.create(canvas);
  mouse.pixelRatio = pixelDensity();

  mouseConstraint = MouseConstraint.create(engine, {
    mouse: mouse,
    collisionFilter: { mask: 2 }
  });
  World.add(world, mouseConstraint);

  score = 0;
  birdsLeft = 5;
  gameState = 'playing';

  bird = new Bird(150, 375, 20, 5, redImg);
  slingshot = new SlingShot(bird);

  Events.on(engine, 'afterUpdate', () => slingshot.fly(mouseConstraint));
  Events.on(engine, 'collisionStart', (event) => {
    const pairs = event.pairs;
    for (const pair of pairs) {
      const { bodyA, bodyB } = pair;
      const vel = Math.sqrt(
        Math.pow(bodyA.velocity.x - bodyB.velocity.x, 2) +
        Math.pow(bodyA.velocity.y - bodyB.velocity.y, 2)
      );
      const dmg = vel * 6;
      for (const pig of pigs) {
        if (pig.dead) continue;
        if (bodyA === pig.body || bodyB === pig.body) {
          pig.takeDamage(dmg);
          if (pig.dead) score += 500;
        }
      }
      for (const box of boxes) {
        if (box.dead) continue;
        if (bodyA === box.body || bodyB === box.body) {
          box.takeDamage(dmg * 0.4);
          if (box.dead) score += 100;
        }
      }
    }
  });

  buildLevel();
  ground = new Ground(width / 2, height - 10, width, 20);
}