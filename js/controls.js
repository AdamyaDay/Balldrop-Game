/* Mouse, touch, wheel and keyboard input. */
(function (BD) {
  const { TYPES } = BD.Physics;

  function inside(item, p, pad = 8) {
    const a = -item.angle * Math.PI / 180;
    const dx = p.x - item.x, dy = p.y - item.y;
    const t = TYPES[item.type];
    return Math.abs(dx * Math.cos(a) - dy * Math.sin(a)) <= t.w / 2 + pad &&
           Math.abs(dx * Math.sin(a) + dy * Math.cos(a)) <= t.h / 2 + pad;
  }

  function createControls(game, renderer, canvas, isActive) {
    let drag = null;   // { mode: 'move' | 'rotate' | 'new', ... }
    const at = e => renderer.toWorld(e.clientX, e.clientY);
    const pick = p => [...game.items].reverse().find(i => inside(i, p));
    const overCanvas = e => document.elementFromPoint(e.clientX, e.clientY) === canvas;

    function beginNew(type, e) {
      if (game.sim || game.remaining(type) <= 0) return;
      e.preventDefault();
      game.selected = null;
      drag = { mode: 'new', type };
    }

    canvas.addEventListener('pointerdown', e => {
      if (game.sim || e.button !== 0) return;
      const p = at(e);
      const s = game.selected;
      if (s) {
        const h = renderer.handlePos(s);
        if (Math.hypot(p.x - h.x, p.y - h.y) < 20) {
          drag = { mode: 'rotate', item: s, start: { ...s }, before: game.snapshot() };
          return;
        }
      }
      const item = pick(p);
      game.selected = item || null;
      if (item) drag = { mode: 'move', item, dx: item.x - p.x, dy: item.y - p.y, start: { ...item }, before: game.snapshot() };
    });

    window.addEventListener('pointermove', e => {
      if (!drag) {
        if (e.target === canvas) canvas.style.cursor = !game.sim && pick(at(e)) ? 'grab' : 'default';
        return;
      }
      const p = at(e);
      if (drag.mode === 'new') {
        game.ghost = overCanvas(e) ? { type: drag.type, x: p.x, y: p.y, angle: 0, flip: false } : null;
        game.invalid = !!game.ghost && !game.valid(game.ghost);
        return;
      }
      if (drag.mode === 'move') {
        drag.item.x = p.x + drag.dx;
        drag.item.y = p.y + drag.dy;
      } else {
        let deg = Math.atan2(p.x - drag.item.x, drag.item.y - p.y) * 180 / Math.PI;
        if (!e.shiftKey) deg = Math.round(deg / 5) * 5;
        drag.item.angle = deg;
      }
      game.invalid = !game.valid(drag.item);
    });

    function release(e) {
      if (!drag) return;
      const d = drag;
      drag = null;
      if (d.mode === 'new') {
        if (game.ghost) game.place(game.ghost);
        game.ghost = null;
      } else if (d.mode === 'move' && e.target && !overCanvas(e)) {
        // dragged off the board (e.g. back to the inventory): remove it
        Object.assign(d.item, d.start);
        game.remove(d.item);
      } else if (!game.valid(d.item)) {
        Object.assign(d.item, d.start);
      } else if (['x', 'y', 'angle'].some(k => d.item[k] !== d.start[k])) {
        game.commit(d.before);
      }
      game.invalid = false;
    }
    window.addEventListener('pointerup', release);
    window.addEventListener('pointercancel', () => {
      if (drag && drag.item) Object.assign(drag.item, drag.start);
      drag = null; game.ghost = null; game.invalid = false;
    });

    canvas.addEventListener('contextmenu', e => {
      e.preventDefault();
      const item = pick(at(e));
      if (item && !drag) game.remove(item);
    });
    canvas.addEventListener('wheel', e => {
      if (!game.selected || game.sim || drag) return;
      e.preventDefault();
      game.rotate(Math.sign(e.deltaY) * (e.shiftKey ? 1 : 5));
    }, { passive: false });

    window.addEventListener('keydown', e => {
      if (!isActive() || drag) return;
      const k = e.key.toLowerCase();
      const step = e.shiftKey ? 1 : 5;
      if (k === ' ') { e.preventDefault(); if (!e.repeat) game.sim ? game.stop() : game.start(); }
      else if (k === 'z' && (e.ctrlKey || e.metaKey)) { e.preventDefault(); game.undo(); }
      else if (e.ctrlKey || e.metaKey) return;
      else if (k === 'q') game.rotate(-step);
      else if (k === 'e' || k === 'r') game.rotate(step);
      else if (k === 'f') game.flip();
      else if (k === 'delete' || k === 'backspace') { e.preventDefault(); game.remove(); }
      else if (k === 'escape') game.sim ? game.stop() : (game.selected = null);
      else if (k.startsWith('arrow') && game.selected) {
        e.preventDefault();
        const move = { arrowleft: ['x', -step], arrowright: ['x', step], arrowup: ['y', -step], arrowdown: ['y', step] }[k];
        game.modify({ [move[0]]: game.selected[move[0]] + move[1] });
      }
    });

    return { beginNew };
  }

  BD.createControls = createControls;
})(window.BD);
