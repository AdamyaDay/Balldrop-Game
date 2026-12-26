
/* BALLDROP Physics Engine
   Matter.js + enhanced arcade-style rolling physics.
   No DOM or rendering dependencies.
*/

(function (root, factory) {
  if (typeof module === 'object' && module.exports) {
    module.exports = factory(require('./vendor/matter.min.js'));
  } else {
    root.BD = Object.assign(root.BD || {}, {
      Physics: factory(root.Matter)
    });
  }
})(this, function (Matter) {

  const { Engine, Bodies, Body, Composite, Events, Query } = Matter;

  const W = 1200;
  const H = 720;

  const BALL_R = 14;

  const SUBSTEPS = 4;
  const DT = 1000 / 60 / SUBSTEPS;

  const MAX_SPEED = 35;
  const BELT_SPEED = 7;

  // Arcade-style downhill acceleration multiplier.
  const ROLLING_BOOST = 0.15;

  const CUP = {
    w: 76,
    depth: 48,
    t: 10
  };

  const TYPES = {
    plank: {
      label: 'Plank',
      w: 220,
      h: 18,
      friction: 0.001,
      restitution: 0.1
    },

    ramp: {
      label: 'Ramp',
      w: 150,
      h: 70,
      friction: 0.005,
      restitution: 0.1
    },

    wall: {
      label: 'Wall',
      w: 20,
      h: 180,
      friction: 0.02,
      restitution: 0.25
    },

    bouncy: {
      label: 'Bouncy',
      w: 140,
      h: 20,
      friction: 0.01,
      restitution: 0.92
    },

    conveyor: {
      label: 'Conveyor',
      w: 210,
      h: 24,
      friction: 0.6,
      restitution: 0
    }
  };

  const rad = d => d * Math.PI / 180;

  /* Apply material properties to static bodies. */
  function fixed(body, friction, restitution) {
    body.friction = friction;
    body.frictionStatic = friction;
    body.restitution = restitution;
    return body;
  }

  /* Ramp geometry. */
  function rampPoints(flip) {
    const { w, h } = TYPES.ramp;
    const s = flip ? -1 : 1;

    return [
      { x: -s * w / 2, y: -h / 2 },
      { x: s * w / 2, y: h / 2 },
      { x: -s * w / 2, y: h / 2 }
    ];
  }

  /* Create construction objects. */
  function makeItemBody(item) {
    const t = TYPES[item.type];
    const a = rad(item.angle || 0);

    let body;

    if (item.type === 'ramp') {
      const pts = rampPoints(item.flip).map(p => ({
        x: item.x + p.x * Math.cos(a) - p.y * Math.sin(a),
        y: item.y + p.x * Math.sin(a) + p.y * Math.cos(a)
      }));

      const c = Matter.Vertices.centre(
        Matter.Vertices.create(pts.map(p => ({ ...p })), {})
      );

      body = Bodies.fromVertices(c.x, c.y, [pts], {
        isStatic: true
      });

    } else {
      body = Bodies.rectangle(
        item.x,
        item.y,
        t.w,
        t.h,
        {
          isStatic: true,
          angle: a
        }
      );
    }

    fixed(body, t.friction, t.restitution);
    body.plugin.item = item;

    return body;
  }

  /* Target cup collision bodies. */
  function cupBodies(goal) {
    const { w, depth, t } = CUP;

    return [
      Bodies.rectangle(
        goal.x - w / 2 - t / 2,
        goal.y + depth / 2,
        t,
        depth,
        { isStatic: true }
      ),

      Bodies.rectangle(
        goal.x + w / 2 + t / 2,
        goal.y + depth / 2,
        t,
        depth,
        { isStatic: true }
      ),

      Bodies.rectangle(
        goal.x,
        goal.y + depth + t / 2,
        w + 2 * t,
        t,
        { isStatic: true }
      )
    ].map(b => fixed(b, 0.5, 0));
  }

  /* Level obstacles and world boundaries. */
  function levelBodies(level) {
    const obstacles = level.obstacles.map(o =>
      fixed(
        Bodies.rectangle(
          o.x,
          o.y,
          o.w,
          o.h,
          {
            isStatic: true,
            angle: rad(o.angle || 0)
          }
        ),
        0.02,
        0.15
      )
    );

    const bounds = [
      Bodies.rectangle(-30, H / 2 - 200, 60, H + 400, {
        isStatic: true
      }),

      Bodies.rectangle(W + 30, H / 2 - 200, 60, H + 400, {
        isStatic: true
      }),

      Bodies.rectangle(W / 2, -30, W, 60, {
        isStatic: true
      })
    ].map(b => fixed(b, 0.02, 0.2));

    return [
      ...obstacles,
      ...bounds,
      ...cupBodies(level.goal)
    ];
  }

  /* Check valid placement. */
  function isPlacementValid(level, item) {
    if (
      item.x < 0 ||
      item.x > W ||
      item.y < 0 ||
      item.y > H
    ) {
      return false;
    }

    const body = makeItemBody(item);
    const { x, y } = level.goal;

    const keepOut = [
      Bodies.circle(
        level.ball.x,
        level.ball.y,
        BALL_R + 12
      ),

      Bodies.rectangle(
        x,
        y + CUP.depth / 2 - 8,
        CUP.w + 2 * CUP.t,
        CUP.depth + 36
      )
    ];

    return Query.collides(body, keepOut).length === 0;
  }

  /* Create simulation. */
  function createSim(level, items) {

    const engine = Engine.create({
      positionIterations: 10,
      velocityIterations: 10,
      constraintIterations: 2
    });

    engine.gravity.x = 0;
    engine.gravity.y = 0.9;
    engine.gravity.scale = 0.001;

    const ball = Bodies.circle(
      level.ball.x,
      level.ball.y,
      BALL_R,
      {
        restitution: 0.3,
        friction: 0.001,
        frictionStatic: 0.005,
        frictionAir: 0.00002,
        density: 0.002,
        slop: 0.02
      },
      32
    );

    const itemBodies = items.map(makeItemBody);

    Composite.add(engine.world, [
      ...levelBodies(level),
      ...itemBodies,
      ball
    ]);

    const sim = {
      engine,
      ball,
      items: itemBodies,
      status: 'running',
      reason: '',
      time: 0,
      hits: [],
      step
    };

    let still = 0;

    let anchor = {
      ...ball.position,
      t: 0
    };

    /* Collision detection. */
    Events.on(engine, 'collisionStart', e => {
      for (const p of e.pairs) {

        const other =
          p.bodyA === ball
            ? p.bodyB
            : p.bodyB === ball
              ? p.bodyA
              : null;

        const item = other && other.parent.plugin.item;

        if (item) sim.hits.push(item);
      }
    });

    /*
     * Calculate gravity along the plank.
     * The downhill direction is determined by
     * projecting gravity onto the plank's tangent.
     */
    function assistRolling() {

      for (const b of itemBodies) {

        const item = b.plugin.item;

        if (item.type !== 'plank') continue;

        if (!Query.collides(ball, [b]).length) continue;

        const a = b.angle;

        const dx = ball.position.x - b.position.x;
        const dy = ball.position.y - b.position.y;

        // Ball must be on the upper side.
        const localY =
          -dx * Math.sin(a) +
          dy * Math.cos(a);

        if (localY > 0) continue;

        // Unit tangent along the plank.
        const tx = Math.cos(a);
        const ty = Math.sin(a);

        // Gravity projected onto tangent.
        const gravityAlong =
          engine.gravity.x * tx +
          engine.gravity.y * ty;

        if (Math.abs(gravityAlong) < 0.001) continue;

        const direction = Math.sign(gravityAlong);

        const v = Body.getVelocity(ball);

        const boost =
          Math.abs(gravityAlong) *
          ROLLING_BOOST;

        Body.setVelocity(ball, {
          x: v.x + tx * direction * boost,
          y: v.y + ty * direction * boost
        });
      }
    }

    /* Conveyor belt movement. */
    function driveBelts() {

      for (const b of itemBodies) {

        const item = b.plugin.item;

        if (
          item.type !== 'conveyor' ||
          !Query.collides(ball, [b]).length
        ) continue;

        const a = rad(item.angle || 0);
        const dir = item.flip ? -1 : 1;

        const tx = Math.cos(a) * dir;
        const ty = Math.sin(a) * dir;

        const above =
          -(ball.position.x - b.position.x) * Math.sin(a) +
          (ball.position.y - b.position.y) * Math.cos(a) < 0;

        const s = above ? 1 : -1;

        const v = Body.getVelocity(ball);

        const along = v.x * tx * s + v.y * ty * s;

        if (along < BELT_SPEED) {

          const dv = Math.min(
            0.12,
            BELT_SPEED - along
          );

          Body.setVelocity(ball, {
            x: v.x + tx * s * dv,
            y: v.y + ty * s * dv
          });
        }
      }
    }

    function finish(status, reason) {
      sim.status = status;
      sim.reason = reason || '';
    }

    /* Main simulation update. */
    function step() {

      sim.hits.length = 0;

      for (
        let i = 0;
        i < SUBSTEPS && sim.status === 'running';
        i++
      ) {

        assistRolling();
        driveBelts();

        const v = Body.getVelocity(ball);
        const speed = Math.hypot(v.x, v.y);

        if (speed > MAX_SPEED) {
          Body.setVelocity(ball, {
            x: v.x * MAX_SPEED / speed,
            y: v.y * MAX_SPEED / speed
          });
        }

        Engine.update(engine, DT);

        sim.time += DT / 1000;

        const { x, y } = ball.position;
        const g = level.goal;

        if (
          Math.abs(x - g.x) < CUP.w / 2 &&
          y > g.y + 12 &&
          y < g.y + CUP.depth
        ) {
          finish('won');
        }

        else if (
          y > H + 60 ||
          x < -60 ||
          x > W + 60
        ) {
          finish('lost', 'The ball fell off the board.');
        }
      }

      if (sim.status !== 'running') return;

      const v = Body.getVelocity(ball);

      still =
        Math.hypot(v.x, v.y) < 0.15
          ? still + 1
          : 0;

      if (
        Math.hypot(
          ball.position.x - anchor.x,
          ball.position.y - anchor.y
        ) > 40
      ) {
        anchor = {
          ...ball.position,
          t: sim.time
        };
      }

      if (still > 90 || sim.time - anchor.t > 5) {
        finish('lost', 'The ball got stuck.');
      }

      else if (sim.time > 30) {
        finish('lost', 'Time ran out.');
      }
    }

    return sim;
  }

  return {
    W,
    H,
    BALL_R,
    CUP,
    TYPES,
    rampPoints,
    makeItemBody,
    isPlacementValid,
    createSim
  };

});
