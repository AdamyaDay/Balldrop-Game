/* Canvas drawing only. Reads game state; never changes it. */
(function (BD) {
  const { W, H, BALL_R, CUP, TYPES, rampPoints } = BD.Physics;
  const rad = d => d * Math.PI / 180;
  const HANDLE_GAP = 34;

  function box(c, w, h, r, fill) {
    c.beginPath();
    c.roundRect(-w / 2, -h / 2, w, h, r);
    c.fillStyle = fill;
    c.fill();
  }
  function shadow(c, on) {
    c.shadowColor = on ? 'rgba(43,48,69,.22)' : 'transparent';
    c.shadowBlur = on ? 12 : 0;
    c.shadowOffsetY = on ? 6 : 0;
  }

  const ART = {
    plank(c) {
      const { w, h } = TYPES.plank;
      box(c, w, h, 5, '#d89b55');
      shadow(c, false);
      c.strokeStyle = '#b4773a'; c.lineWidth = 1.5;
      for (const y of [-3, 3]) {
        c.beginPath(); c.moveTo(-w / 2 + 14, y);
        c.bezierCurveTo(-w / 6, y - 3, w / 6, y + 3, w / 2 - 14, y);
        c.stroke();
      }
      c.fillStyle = '#7d5226';
      for (const x of [-w / 2 + 7, w / 2 - 7]) { c.beginPath(); c.arc(x, 0, 2.5, 0, 7); c.fill(); }
    },
    ramp(c, item) {
      const p = rampPoints(item.flip);
      c.beginPath();
      p.forEach((q, i) => i ? c.lineTo(q.x, q.y) : c.moveTo(q.x, q.y));
      c.closePath();
      c.fillStyle = '#35b5a2'; c.fill();
      shadow(c, false);
      c.strokeStyle = '#1f8576'; c.lineWidth = 4; c.lineJoin = 'round';
      c.beginPath(); c.moveTo(p[0].x, p[0].y); c.lineTo(p[1].x, p[1].y); c.stroke();
    },
    wall(c) {
      const { w, h } = TYPES.wall;
      box(c, w, h, 4, '#7a6fd0');
      shadow(c, false);
      c.strokeStyle = '#b9b2ee'; c.lineWidth = 1.5;
      for (let y = -h / 2 + 22; y < h / 2; y += 22) {
        c.beginPath(); c.moveTo(-w / 2, y); c.lineTo(w / 2, y); c.stroke();
      }
    },
    bouncy(c, item, time, flash) {
      const { w, h } = TYPES.bouncy;
      box(c, w, h, 10, '#3f4463');
      shadow(c, false);
      c.save(); c.translate(0, -h / 2 + 4 + flash * 4);
      box(c, w - 8, 8, 4, flash > 0 ? '#ffd1e6' : '#ff5c9d');
      c.restore();
      c.strokeStyle = '#ff9cc4'; c.lineWidth = 2; c.beginPath();
      for (let x = -w / 2 + 14, i = 0; x <= w / 2 - 14; x += 8, i++) c.lineTo(x, i % 2 ? 7 : 1);
      c.stroke();
    },
    conveyor(c, item, time) {
      const { w, h } = TYPES.conveyor;
      const dir = item.flip ? -1 : 1;
      box(c, w, h, 12, '#4a5070');
      shadow(c, false);
      c.save(); c.beginPath(); c.rect(-w / 2 + 10, -h / 2, w - 20, h); c.clip();
      c.strokeStyle = '#ffd24a'; c.lineWidth = 3;
      const off = (time * 60 * dir) % 28;
      for (let x = -w / 2 - 28 + off; x < w / 2 + 28; x += 28) {
        c.beginPath(); c.moveTo(x - 4 * dir, -6); c.lineTo(x + 4 * dir, 0); c.lineTo(x - 4 * dir, 6); c.stroke();
      }
      c.restore();
    }
  };

  function drawItem(c, item, time, flash = 0) {
    c.save();
    c.translate(item.x, item.y);
    c.rotate(rad(item.angle));
    shadow(c, true);
    ART[item.type](c, item, time, flash);
    c.restore();
  }

  function handlePos(item) {
    const d = TYPES[item.type].h / 2 + HANDLE_GAP;
    return { x: item.x + Math.sin(rad(item.angle)) * d, y: item.y - Math.cos(rad(item.angle)) * d };
  }

  function outline(c, item, color) {
    const t = TYPES[item.type];
    c.save(); c.translate(item.x, item.y); c.rotate(rad(item.angle));
    c.strokeStyle = color; c.lineWidth = 2.5; c.setLineDash([7, 5]);
    c.strokeRect(-t.w / 2 - 7, -t.h / 2 - 7, t.w + 14, t.h + 14);
    c.restore();
  }

  function drawCup(c, goal) {
    const { w, depth, t } = CUP;
    const { x, y } = goal;
    c.fillStyle = '#2b3045'; c.fillRect(x - w / 2, y, w, depth);
    c.save(); shadow(c, true); c.fillStyle = '#2fae68';
    c.beginPath(); c.roundRect(x - w / 2 - t, y, t, depth + t, 3); c.fill();
    c.beginPath(); c.roundRect(x + w / 2, y, t, depth + t, 3); c.fill();
    c.beginPath(); c.roundRect(x - w / 2 - t, y + depth, w + 2 * t, t, 3); c.fill();
    c.restore();
    c.fillStyle = '#2fae68'; c.font = '600 14px system-ui'; c.textAlign = 'center';
    c.fillText('GOAL', x, y + depth + t + 18);
  }

  function drawBall(c, x, y, angle) {
    c.save(); c.translate(x, y); shadow(c, true);
    const g = c.createRadialGradient(-5, -6, 2, 0, 0, BALL_R);
    g.addColorStop(0, '#ffc0ae'); g.addColorStop(.55, '#ff6b4a'); g.addColorStop(1, '#d9472a');
    c.fillStyle = g; c.beginPath(); c.arc(0, 0, BALL_R, 0, 7); c.fill();
    shadow(c, false); c.rotate(angle);
    c.strokeStyle = 'rgba(255,255,255,.75)'; c.lineWidth = 2;
    c.beginPath(); c.arc(0, 0, BALL_R - 5, -.6, .9); c.stroke();
    c.restore();
  }

  function createRenderer(canvas) {
    const c = canvas.getContext('2d');
    const view = { scale: 1, ox: 0, oy: 0 };

    function resize() {
      const r = canvas.getBoundingClientRect();
      const dpr = window.devicePixelRatio || 1;
      canvas.width = Math.round(r.width * dpr);
      canvas.height = Math.round(r.height * dpr);
      const pad = 8;
      view.scale = Math.max(0.1, Math.min((r.width - 2 * pad) / W, (r.height - 2 * pad) / H));
      view.ox = (r.width - W * view.scale) / 2;
      view.oy = (r.height - H * view.scale) / 2;
    }

    function toWorld(clientX, clientY) {
      const r = canvas.getBoundingClientRect();
      return { x: (clientX - r.left - view.ox) / view.scale, y: (clientY - r.top - view.oy) / view.scale };
    }

    function draw(g, time) {
      const dpr = window.devicePixelRatio || 1;
      c.setTransform(1, 0, 0, 1, 0, 0);
      c.clearRect(0, 0, canvas.width, canvas.height);
      c.setTransform(dpr * view.scale, 0, 0, dpr * view.scale, dpr * view.ox, dpr * view.oy);

      const bg = c.createLinearGradient(0, 0, 0, H);
      bg.addColorStop(0, '#fbfcff'); bg.addColorStop(1, '#e3e8f7');
      c.save(); shadow(c, true); c.fillStyle = bg;
      c.beginPath(); c.roundRect(0, 0, W, H, 18); c.fill(); c.restore();
      c.save(); c.beginPath(); c.roundRect(0, 0, W, H, 18); c.clip();

      c.fillStyle = '#ccd2e8';
      for (let x = 40; x < W; x += 40) for (let y = 40; y < H; y += 40) c.fillRect(x, y, 2, 2);
      const fade = c.createLinearGradient(0, H - 30, 0, H);
      fade.addColorStop(0, 'rgba(255,107,74,0)'); fade.addColorStop(1, 'rgba(255,107,74,.25)');
      c.fillStyle = fade; c.fillRect(0, H - 30, W, 30);

      for (const o of g.level.obstacles) {
        c.save(); c.translate(o.x, o.y); c.rotate(rad(o.angle || 0));
        shadow(c, true); box(c, o.w, o.h, 6, '#9299b5'); shadow(c, false);
        c.beginPath(); c.rect(-o.w / 2, -o.h / 2, o.w, o.h); c.clip();
        c.strokeStyle = 'rgba(255,255,255,.18)'; c.lineWidth = 6;
        for (let s = -o.w - o.h; s < o.w + o.h; s += 22) {
          c.beginPath(); c.moveTo(s - o.h, o.h); c.lineTo(s + o.h, -o.h); c.stroke();
        }
        c.restore();
      }
      drawCup(c, g.level.goal);

      const { x: bx, y: by } = g.level.ball;
      c.save(); c.strokeStyle = '#ff6b4a'; c.setLineDash([4, 5]); c.lineWidth = 2;
      c.beginPath(); c.arc(bx, by, BALL_R + 10, 0, 7); c.stroke(); c.restore();

      for (const item of g.items) {
        const age = time - (g.flashes.get(item) ?? -9);
        drawItem(c, item, time, Math.max(0, 1 - age * 5));
        // short pulse when an object is placed
        const p = time - (item.placedAt ?? -9);
        if (p < .4) {
          c.save(); c.globalAlpha = 1 - p / .4; c.strokeStyle = '#5b6cff'; c.lineWidth = 3;
          c.beginPath(); c.arc(item.x, item.y, 20 + p * 160, 0, 7); c.stroke(); c.restore();
        }
      }

      if (g.selected && !g.sim) {
        outline(c, g.selected, g.invalid ? '#e5383b' : '#5b6cff');
        const h = handlePos(g.selected);
        c.strokeStyle = '#5b6cff'; c.lineWidth = 2;
        c.beginPath(); c.moveTo(g.selected.x, g.selected.y); c.lineTo(h.x, h.y); c.stroke();
        c.fillStyle = '#fff'; c.beginPath(); c.arc(h.x, h.y, 11, 0, 7); c.fill(); c.stroke();
      }
      if (g.ghost) {
        c.globalAlpha = .65; drawItem(c, g.ghost, time); c.globalAlpha = 1;
        outline(c, g.ghost, g.invalid ? '#e5383b' : '#5b6cff');
      }

      g.trail.forEach((p, i) => {
        c.fillStyle = `rgba(255,107,74,${(i / g.trail.length) * .35})`;
        c.beginPath(); c.arc(p.x, p.y, 3 + 5 * i / g.trail.length, 0, 7); c.fill();
      });
      if (g.sim) drawBall(c, g.sim.ball.position.x, g.sim.ball.position.y, g.sim.ball.angle);
      else drawBall(c, bx, by, 0);

      for (const f of g.confetti) {
        c.save(); c.translate(f.x, f.y); c.rotate(f.a);
        c.fillStyle = f.color; c.globalAlpha = Math.min(1, f.life); c.fillRect(-5, -3, 10, 6); c.restore();
      }
      c.restore();
    }

    /* Small preview used by the inventory buttons. */
    function icon(target, type) {
      const k = target.getContext('2d');
      const t = TYPES[type];
      const s = Math.min(160 / t.w, 64 / t.h);
      target.width = 180; target.height = 80;
      k.translate(90, 40); k.scale(s, s);
      drawItem(k, { type, x: 0, y: 0, angle: type === 'wall' ? 90 : 0 }, 0);
    }

    return { resize, draw, toWorld, icon, handlePos };
  }

  BD.createRenderer = createRenderer;
})(window.BD);
