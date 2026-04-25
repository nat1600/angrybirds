export default (width, height) => {
    const groundY = height - 20;  // top of ground
  
    // ── Helper: column of boxes stacked vertically ──
    const stack = (x, bottomY, cols, rows, w, h, type, life) => {
      const boxes = [];
      for (let col = 0; col < cols; col++) {
        for (let row = 0; row < rows; row++) {
          boxes.push({
            x:    x + col * w,
            y:    bottomY - row * h - h / 2,
            w, h,
            type,
            life,
          });
        }
      }
      return boxes;
    };
  
    // ── Level layout ──
    const boxes = [
      // Left tower: wood base + glass top
      ...stack(width * 0.46, groundY, 2, 3, 48, 48, 'wood',  300),
      ...stack(width * 0.46, groundY - 144, 2, 2, 48, 48, 'glass', 60),
  
      // Center tower: rock fortress (tough)
      ...stack(width * 0.58, groundY, 3, 2, 48, 48, 'rock',  600),
      ...stack(width * 0.58, groundY - 96,  1, 3, 48, 48, 'wood',  200),
  
      // Right tower: tall glass spire (fragile)
      ...stack(width * 0.74, groundY, 1, 5, 40, 40, 'glass', 50),
      ...stack(width * 0.73, groundY, 3, 1, 40, 40, 'wood',  280),
  
      // Scattered obstacles
      {
        x: width * 0.52,
        y: groundY - 200,
        w: 90, h: 18,
        type: 'wood', life: 180,
      },
      {
        x: width * 0.65,
        y: groundY - 220,
        w: 18, h: 80,
        type: 'glass', life: 40,
      },
    ];
  
    // ── Pig positions: inside / on top of structures ──
    const pigs = [
      // Inside left tower
      { x: width * 0.47 + 24, y: groundY - 175, r: 22, m: 5, life: 100 },
      // On top of center fortress
      { x: width * 0.605,     y: groundY - 175, r: 22, m: 5, life: 120 },
      // Behind glass spire
      { x: width * 0.745,     y: groundY - 55,  r: 22, m: 5, life: 80  },
      // Sneaky pig on the bridge plank
      { x: width * 0.52,      y: groundY - 225, r: 18, m: 3, life: 60  },
    ];
  
    return {
      slingshot: {
        x:  width / 8,
        y:  height - 95,
        w:  150,
        h:  150,
        xa: width / 8,
        ya: height - 148,
      },
  
      birds: [
        { type: 'yellow', mass: 5,  radius: 25 },
        { type: 'blue',   mass: 4,  radius: 22 },
        { type: 'bomb',   mass: 6,  radius: 27 },
        { type: 'red',    mass: 5,  radius: 25 },
        { type: 'bigred', mass: 20, radius: 36 },
      ],
  
      boxes,
      pigs,
  
      walls: [
        // Ground
        { x: width / 2,  y: height - 10, w: width,  h: 20  },
        // Left wall
        { x: 5,          y: height / 2,  w: 10,     h: height },
        // Right wall
        { x: width - 5,  y: height / 2,  w: 10,     h: height },
        // Ceiling
        { x: width / 2,  y: 5,           w: width,  h: 10  },
      ],
    };
  };