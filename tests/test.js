// node tests/test.js  — headless physics tests (no browser needed)
const P = require('../js/physics.js');
const LEVELS = require('../js/levels.js');
const SOLUTIONS = require('./solutions.json');
let failed = 0;
const check = (name, ok) => { console.log(`${ok ? 'PASS' : 'FAIL'}  ${name}`); if (!ok) failed++; };

function run(level, items) {
  const sim = P.createSim(level, items);
  const hit = new Set();
  let fastest = 0;
  while (sim.status === 'running') {
    sim.step();
    sim.hits.forEach(i => hit.add(i.type));
    fastest = Math.max(fastest, sim.ball.speed);
  }
  return { sim, hit, fastest };
}

LEVELS.forEach((level, i) => {
  const items = SOLUTIONS[i];
  const count = {};
  items.forEach(t => (count[t.type] = (count[t.type] || 0) + 1));
  check(`level ${i + 1}: empty board does not win`, run(level, []).sim.status === 'lost');
  check(`level ${i + 1}: solution fits inventory`, Object.keys(count).every(k => count[k] <= level.inventory[k]));
  check(`level ${i + 1}: solution placement is legal`, items.every(t => P.isPlacementValid(level, t)));
  check(`level ${i + 1}: solution wins`, run(level, items).sim.status === 'won');
  check(`level ${i + 1}: reset replays identically`, run(level, items).sim.time === run(level, items).sim.time);
});

// Each object type stops or deflects a falling ball without letting it through.
const lab = { ball: { x: 600, y: 60 }, goal: { x: 100, y: 650 }, obstacles: [] };
for (const type of Object.keys(P.TYPES)) {
  const item = { type, x: 600, y: 500, angle: type === 'wall' ? 80 : 0, flip: false };
  const sim = P.createSim(lab, [item]);
  let touched = false, lowest = 0;
  for (let i = 0; i < 40 || (!touched && i < 200); i++) {
    sim.step();
    if (sim.hits.length) touched = true;
    if (Math.abs(sim.ball.position.x - 600) < 60) lowest = Math.max(lowest, sim.ball.position.y);
  }
  check(`${type}: collides, no pass-through`, touched && lowest < 540);
}

const bounce = type => {
  const sim = P.createSim(lab, [{ type, x: 600, y: 500, angle: 0 }]);
  let hit = false, top = 999;
  for (let i = 0; i < 160; i++) {
    sim.step();
    if (sim.hits.length) hit = true;
    if (hit) top = Math.min(top, sim.ball.position.y);
  }
  return top;
};
check('bouncy platform rebounds much higher than a plank', bounce('bouncy') < bounce('plank') - 150);

const belt = flip => {
  const sim = P.createSim(lab, [{ type: 'conveyor', x: 600, y: 500, angle: 0, flip }]);
  for (let i = 0; i < 130; i++) sim.step();
  return sim.ball.position.x - 600;
};
check('conveyor pushes right, and left when flipped', belt(false) > 40 && belt(true) < -40);
check('ball in the cup counts as a win', run({ ...lab, goal: { x: 600, y: 500 } }, []).sim.status === 'won');
check('spawn and cup cannot be covered',
  !P.isPlacementValid(lab, { type: 'plank', x: 600, y: 60, angle: 0 }) &&
  !P.isPlacementValid(lab, { type: 'plank', x: 100, y: 670, angle: 0 }));

process.exit(failed ? 1 : 0);
