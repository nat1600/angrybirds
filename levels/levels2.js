// ─────────────────────────────────────────────
//  Level 2 — Pirámide Fortaleza
//  Una gran pirámide de cajas de roca con cerdos
//  protegidos dentro de cápsulas de vidrio.
// ─────────────────────────────────────────────
export default (width, height) => {
    const groundY = height - 20;
    const cx      = width * 0.65;   // center of pyramid
  
    const stack = (x, bottomY, cols, rows, w, h, type, life) => {
      const out = [];
      for (let col = 0; col < cols; col++)
        for (let row = 0; row < rows; row++)
          out.push({ x: x + col * w, y: bottomY - row * h - h / 2, w, h, type, life });
      return out;
    };
  
    const boxes = [
      // ── Pyramid base (wide rock row) ──
      ...stack(cx - 120, groundY, 5, 1, 48, 48, 'rock',  700),
  
      // ── Second row ──
      ...stack(cx - 96,  groundY - 48,  4, 1, 48, 48, 'rock',  600),
  
      // ── Third row ──
      ...stack(cx - 72,  groundY - 96,  3, 1, 48, 48, 'wood',  300),
  
      // ── Fourth row ──
      ...stack(cx - 48,  groundY - 144, 2, 1, 48, 48, 'wood',  250),
  
      // ── Tip ──
      { x: cx - 12, y: groundY - 192 - 24, w: 48, h: 48, type: 'glass', life: 80 },
  
      // ── Glass cages flanking pyramid ──
      ...stack(cx - 190, groundY, 1, 3, 36, 36, 'glass', 55),
      ...stack(cx + 148,  groundY, 1, 3, 36, 36, 'glass', 55),
  
      // ── Small wooden platform far right ──
      ...stack(cx + 210,  groundY, 2, 1, 44, 44, 'wood',  200),
      ...stack(cx + 210,  groundY - 44, 2, 1, 44, 44, 'glass', 50),
    ];
  
    const pigs = [
      // Behind glass cage left
      { x: cx - 190 + 18, y: groundY - 100, r: 20, m: 4, life: 90 },
      // Inside pyramid (second row gap)
      { x: cx,            y: groundY - 75,  r: 22, m: 5, life: 130 },
      // On tip of pyramid
      { x: cx + 12,       y: groundY - 240, r: 18, m: 3, life: 70  },
      // Behind glass cage right
      { x: cx + 148 + 18, y: groundY - 100, r: 20, m: 4, life: 90  },
      // Far right platform
      { x: cx + 232,      y: groundY - 95,  r: 20, m: 4, life: 80  },
    ];
  
    return {
      slingshot: {
        x:  width / 8,
        y:  height - 95,
        w:  150, h: 150,
        xa: width / 8,
        ya: height - 148,
      },
  
      birds: [
        { type: 'yellow', mass: 5,  radius: 25 },
        { type: 'red',    mass: 5,  radius: 25 },
        { type: 'blue',   mass: 4,  radius: 22 },
        { type: 'bomb',   mass: 6,  radius: 27 },
        { type: 'yellow', mass: 5,  radius: 25 },
        { type: 'bigred', mass: 20, radius: 36 },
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