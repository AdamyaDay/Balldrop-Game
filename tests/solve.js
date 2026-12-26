// Developer tool: search for a winning layout.  node tests/solve.js <level> [seed]
const P = require('../js/physics.js');
const LEVELS = require('../js/levels.js');
const n = +process.argv[2] - 1, level = LEVELS[n];
let seed = +(process.argv[3] || 1) * 7919 + n;
const rnd = () => (seed = (seed * 48271) % 2147483647) / 2147483647;
const between = (a, b) => Math.round(a + rnd() * (b - a));

const types = Object.entries(level.inventory).flatMap(([t, c]) => Array(c).fill(t));
function randomItem(type) {
  for (;;) {
    const item = {
      type, x: between(60, 1140), y: between(130, 690), flip: rnd() < 0.5,
      angle: type === 'wall' ? between(-60, 60) : between(-50, 50)
    };
    if (P.isPlacementValid(level, item)) return item;
  }
}
function score(items) {
  const sim = P.createSim(level, items);
  let best = 1e9;
  while (sim.status === 'running') {
    sim.step();
    const b = sim.ball.position;
    best = Math.min(best, Math.hypot(b.x - level.goal.x, b.y - (level.goal.y + 24)));
  }
  return sim.status === 'won' ? -1 : best;
}
function mutate(items) {
  const out = items.map(i => ({ ...i }));
  const k = Math.floor(rnd() * out.length);
  if (rnd() < 0.15) out[k] = randomItem(out[k].type);
  else {
    const i = { ...out[k], x: out[k].x + between(-60, 60), y: out[k].y + between(-60, 60), angle: out[k].angle + between(-10, 10) };
    if (P.isPlacementValid(level, i)) out[k] = i;
  }
  return out;
}
const start = Date.now();
while (Date.now() - start < 500000) {
  let cur = types.map(randomItem), s = score(cur);
  for (let i = 0; i < 1500 && s >= 0; i++) {
    const next = mutate(cur), ns = score(next);
    if (ns <= s) { cur = next; s = ns; }
  }
  if (s < 0) {
    // how forgiving is it? fraction of small nudges that still win
    let ok = 0;
    for (let t = 0; t < 100; t++) {
      ok += score(cur.map(i => ({ ...i, x: i.x + between(-6, 6), y: i.y + between(-6, 6), angle: i.angle + between(-2, 2) }))) < 0;
    }
    console.log(JSON.stringify({ level: n + 1, ok, items: cur }));
    if (ok >= 40) process.exit(0);
  }
}
