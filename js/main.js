/* Screens, buttons and the animation loop. */
(function (BD) {
  const { LEVELS, Physics } = BD;
  const $ = id => document.getElementById(id);
  const KEY = 'balldrop.solved';

  let solved = [];
  try { solved = JSON.parse(localStorage.getItem(KEY)) || []; } catch (_) { /* storage unavailable */ }

  const canvas = $('canvas');
  const renderer = BD.createRenderer(canvas);
  let overlayTimer = null;
  const game = BD.createGame(refresh);
  const controls = BD.createControls(game, renderer, canvas, () => !$('game').hidden);

  function show(screen) {
    for (const id of ['menu', 'levels', 'game']) $(id).hidden = id !== screen;
    if (screen === 'levels') buildLevelGrid();
    if (screen === 'game') renderer.resize();
  }

  function buildLevelGrid() {
    $('level-grid').replaceChildren(...LEVELS.map((level, i) => {
      const b = document.createElement('button');
      b.className = 'level';
      b.innerHTML = `<b>${i + 1}</b><span>${level.name}</span><small>${solved.includes(i) ? '✓ Solved' : 'Not solved yet'}</small>`;
      b.onclick = () => play(i);
      return b;
    }));
  }

  function play(index) {
    show('game');
    game.load(index);
    $('level-title').textContent = `Level ${index + 1} · ${game.level.name}`;
    $('level-hint').textContent = game.level.hint;
    $('inventory').replaceChildren(...Object.keys(game.level.inventory).map(type => {
      const b = document.createElement('button');
      b.className = 'chip';
      b.dataset.type = type;
      const preview = document.createElement('canvas');
      renderer.icon(preview, type);
      const label = document.createElement('span');
      b.append(preview, label);
      b.addEventListener('pointerdown', e => {
        if (e.button !== 0) return;
        if (b.hasPointerCapture(e.pointerId)) b.releasePointerCapture(e.pointerId);
        controls.beginNew(type, e);
      });
      return b;
    }));
    refresh();
    renderer.resize();
  }

  /* Keep buttons and overlay in step with the game state. */
  function refresh() {
    if (!game) return;
    const running = !!game.sim;
    $('btn-start').textContent = running ? '■ Stop' : '▶ Start';
    $('btn-undo').disabled = running || !game.history.length;
    $('btn-reset').disabled = !running && !game.items.length;
    for (const b of $('inventory').children) {
      const type = b.dataset.type;
      const left = game.remaining(type);
      if (left === undefined || Number.isNaN(left)) continue;
      b.disabled = running || left <= 0;
      b.querySelector('span').textContent = `${Physics.TYPES[type].label} × ${left}`;
    }
    updateTools();

    clearTimeout(overlayTimer);
    if (!game.result) { $('overlay').hidden = true; return; }
    const won = game.result === 'won';
    const last = game.index === LEVELS.length - 1;
    if (won && !solved.includes(game.index)) {
      solved.push(game.index);
      try { localStorage.setItem(KEY, JSON.stringify(solved)); } catch (_) { /* ignore */ }
    }
    overlayTimer = setTimeout(() => {
      $('overlay').hidden = false;
      $('overlay-title').textContent = won ? (last ? 'Final level complete!' : 'Level complete!') : 'Not quite';
      $('overlay-text').textContent = won
        ? `You used ${game.items.length} object${game.items.length === 1 ? '' : 's'} · ${game.sim.time.toFixed(1)} s`
        : game.sim.reason;
      $('ov-next').hidden = !won || last;
    }, won ? 700 : 250);
  }

  function updateTools() {
    const s = !game.sim && game.selected;
    for (const b of $('tools').children) {
      const flips = s && (s.type === 'ramp' || s.type === 'conveyor');
      b.disabled = !s || (b.dataset.act === 'flip' && !flips);
    }
  }

  $('play').onclick = () => {
    const next = LEVELS.findIndex((_, i) => !solved.includes(i));
    play(next < 0 ? 0 : next);
  };
  $('to-levels').onclick = () => show('levels');
  $('levels-back').onclick = () => show('menu');
  const toLevels = () => { game.stop(); show('levels'); };
  $('btn-levels').onclick = toLevels;
  $('ov-levels').onclick = toLevels;
  $('ov-retry').onclick = () => game.stop();
  $('ov-next').onclick = () => play(game.index + 1);
  $('btn-start').onclick = () => (game.sim ? game.stop() : game.start());
  $('btn-reset').onclick = () => game.reset();
  $('btn-undo').onclick = () => game.undo();
  $('tools').onclick = e => {
    const act = e.target.dataset.act;
    if (act === 'left') game.rotate(-5);
    if (act === 'right') game.rotate(5);
    if (act === 'flip') game.flip();
    if (act === 'remove') game.remove();
  };
  // Space is the start/stop shortcut, so don't leave focus on the last button clicked.
  document.addEventListener('click', e => { if (e.detail) e.target.closest('button')?.blur(); });

  new ResizeObserver(() => renderer.resize()).observe($('stage'));

  let previous = performance.now();
  function frame(now) {
    const dt = Math.min(0.1, (now - previous) / 1000);
    previous = now;
    if (!$('game').hidden) {
      game.update(dt);
      updateTools();
      renderer.draw(game, game.time);
    }
    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);
  show('menu');

  BD.debug = { game, renderer };   // handy in the console and used by the browser test
})(window.BD);
