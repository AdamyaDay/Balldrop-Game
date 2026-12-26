/* Game state and rules: placing objects, undo, running a simulation. */
(function (BD) {
  const { Physics, LEVELS } = BD;
  const STEP = 1 / 60;
  const COLORS = ['#ff6b4a', '#35b5a2', '#ffd24a', '#7a6fd0', '#ff5c9d'];

  function createGame(onChange) {
    const g = {
      index: 0, level: LEVELS[0], items: [], history: [],
      selected: null, ghost: null, invalid: false,
      sim: null, result: null, trail: [], confetti: [], flashes: new Map(),
      time: 0
    };
    let acc = 0;
    const copy = () => g.items.map(i => ({ ...i, placedAt: undefined }));

    g.load = index => {
      g.index = index;
      g.level = LEVELS[index];
      g.items = []; g.history = [];
      g.stop();
    };
    g.stop = () => {
      g.sim = null; g.result = null; g.selected = null; g.ghost = null; g.invalid = false;
      g.trail = []; g.confetti = []; g.flashes.clear();
      onChange();
    };
    g.start = () => {
      if (g.sim) return;
      g.selected = null; g.ghost = null;
      g.sim = Physics.createSim(g.level, g.items);
      acc = 0;
      onChange();
    };
    g.remaining = type => g.level.inventory[type] - g.items.filter(i => i.type === type).length;
    g.snapshot = () => copy();
    g.commit = before => {
      g.history.push(before);
      if (g.history.length > 100) g.history.shift();
      onChange();
    };
    g.valid = item => Physics.isPlacementValid(g.level, item);

    g.place = item => {
      if (g.sim || g.remaining(item.type) <= 0 || !g.valid(item)) return false;
      const before = copy();
      const placed = { ...item, placedAt: g.time };
      g.items.push(placed);
      g.selected = placed;
      g.commit(before);
      return true;
    };
    /* Apply a change to the selected object, unless it would become illegal. */
    g.modify = change => {
      if (g.sim || !g.selected) return;
      const next = { ...g.selected, ...change };
      if (!g.valid(next)) return;
      const before = copy();
      Object.assign(g.selected, change);
      g.commit(before);
    };
    g.rotate = deg => g.selected && g.modify({ angle: g.selected.angle + deg });
    g.flip = () => g.selected && g.modify({ flip: !g.selected.flip });
    g.remove = (item = g.selected) => {
      if (g.sim || !item) return;
      const before = copy();
      g.items = g.items.filter(i => i !== item);
      g.selected = null;
      g.commit(before);
    };
    g.reset = () => {
      if (g.items.length) { g.history.push(copy()); g.items = []; }
      g.stop();
    };
    g.undo = () => {
      if (g.sim || !g.history.length) return;
      g.items = g.history.pop();
      g.selected = null;
      onChange();
    };

    function celebrate() {
      const { x, y } = g.level.goal;
      for (let i = 0; i < 70; i++) {
        g.confetti.push({
          x, y, a: Math.random() * 6, color: COLORS[i % COLORS.length], life: 2 + Math.random(),
          vx: (Math.random() - .5) * 420, vy: -150 - Math.random() * 380
        });
      }
    }

    g.update = dt => {
      g.time += dt;
      for (const f of g.confetti) {
        f.vy += 600 * dt; f.x += f.vx * dt; f.y += f.vy * dt; f.a += 6 * dt; f.life -= dt;
      }
      g.confetti = g.confetti.filter(f => f.life > 0);
      if (!g.sim || g.result) return;

      // fixed time step, so the outcome does not depend on the display's refresh rate
      acc += Math.min(dt, 0.1);
      while (acc >= STEP && g.sim.status === 'running') {
        acc -= STEP;
        g.sim.step();
        g.sim.hits.forEach(item => g.flashes.set(item, g.time));
        g.trail.push({ ...g.sim.ball.position });
        if (g.trail.length > 24) g.trail.shift();
      }
      if (g.sim.status !== 'running') {
        g.result = g.sim.status;
        if (g.result === 'won') { g.trail = []; celebrate(); }
        onChange();
      }
    };
    return g;
  }

  BD.createGame = createGame;
})(window.BD);
