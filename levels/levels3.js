
export default (width, height) => {
    const groundY = height - 20;
  
    const stack = (x, bottomY, cols, rows, w, h, type, life) => {
      const out = [];
      for (let col = 0; col < cols; col++)
        for (let row = 0; row < rows; row++)
          out.push({ x: x + col * w, y: bottomY - row * h - h / 2, w, h, type, life });
      return out;
    };
  
    // Tower anchors
    const towerL = width * 0.42;
    const towerR = width * 0.75;
  
    const boxes = [
      // ── Left tower: rock base, wood mid, glass top ──
      ...stack(towerL,      groundY,       2, 2, 50, 50, 'rock',  700),
      ...stack(towerL,      groundY - 100, 2, 3, 50, 50, 'wood',  280),
      ...stack(towerL,      groundY - 250, 2, 2, 50, 50, 'glass',  60),
  
      // ── Right tower: same but mirrored, tougher ──
      ...stack(towerR,      groundY,       2, 2, 50, 50, 'rock',  700),
      ...stack(towerR,      groundY - 100, 2, 4, 50, 50, 'rock',  500),
      ...stack(towerR,      groundY - 300, 2, 2, 50, 50, 'wood',  200),
  
      // ── Bridge plank level 1 (low) ──
      { x: towerL + 50,  y: groundY - 115, w: towerR - towerL - 50, h: 18, type: 'wood',  life: 200 },
  
      // ── Bridge plank level 2 (high) ──
      { x: towerL + 50,  y: groundY - 260, w: towerR - towerL - 50, h: 18, type: 'glass', life:  50 },
  
      // ── Pillars supporting high bridge ──
      { x: (towerL + towerR) / 2 - 10, y: groundY - 200, w: 20, h: 100, type: 'wood', life: 220 },
  
      // ── Isolated platform far right ──
      ...stack(towerR + 110, groundY, 1, 1, 50, 50, 'rock', 600),
      { x: towerR + 135, y: groundY - 75, w: 50, h: 50, type: 'glass', life: 45 },
  
      // ── Small debris pile left side ──
      ...stack(towerL - 80,  groundY, 2, 1, 40, 40, 'wood', 180),
    ];
  
    const pigs = [
      // Ground level, left tower gap
      { x: towerL + 25,                  y: groundY - 55,  r: 22, m: 5, life: 110 },
      // On low bridge
      { x: (towerL + towerR) / 2,        y: groundY - 140, r: 20, m: 4, life: 90  },
      // On high bridge
      { x: (towerL + towerR) / 2 + 30,   y: groundY - 285, r: 20, m: 4, life: 80  },
      // Top of right tower
      { x: towerR + 25,                  y: groundY - 355, r: 18, m: 3, life: 70  },
      // Isolated far right
      { x: towerR + 135,                 y: groundY - 105, r: 20, m: 4, life: 100 },
      // Behind debris left
      { x: towerL - 60,                  y: groundY - 55,  r: 18, m: 3, life: 60  },
    ];
  
    return {
      slingshot: {
        x:  width / 9,
        y:  height - 95,
        w:  150, h: 150,
        xa: width / 9,
        ya: height - 148,
      },
  
      birds: [
        { type: 'yellow', mass: 5,  radius: 25 },
        { type: 'bomb',   mass: 6,  radius: 27 },
        { type: 'blue',   mass: 4,  radius: 22 },
        { type: 'red',    mass: 5,  radius: 25 },
        { type: 'bomb',   mass: 6,  radius: 27 },
        { type: 'bigred', mass: 20, radius: 36 },
        { type: 'yellow', mass: 5,  radius: 25 },
      ],
  
      boxes,
      pigs,
  
      walls: [
        { x: width / 2, y: height - 10, w: width,  h: 20     },
        { x: 5,         y: height / 2,  w: 10,     h: height },
        { x: width - 5, y: height / 2,  w: 10,     h: height },
        { x: width / 2, y: 5,           w: width,  h: 10     },
      ],
    };
  };