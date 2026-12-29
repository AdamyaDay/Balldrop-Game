/* Level data. World is 1200 x 720, origin top-left.
 * ball: spawn point. goal: x = centre of the cup, y = its rim.
 * obstacles: fixed rectangles (x, y = centre; angle in degrees).
 * inventory: how many of each object the player gets. */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else root.BD = Object.assign(root.BD || {}, { LEVELS: factory() });
})(this, function () {
  return [
    {
      name: 'First Drop',
      hint: 'Tilt the plank under the ball so it rolls toward the cup.',
      ball: { x: 260, y: 100 },
      goal: { x: 640, y: 600 },
      obstacles: [{ x: 640, y: 665, w: 130, h: 30 }],
      inventory: { plank: 1 }
    },
    {
      name: 'Over the Tower',
      hint: 'Build up speed, then carry it over the top of the tower.',
      ball: { x: 180, y: 90 },
      goal: { x: 930, y: 610 },
      obstacles: [{ x: 590, y: 550, w: 44, h: 340 }],
      inventory: { plank: 2, ramp: 1 }
    },
    {
      name: 'Switchback',
      hint: 'The fixed shelves block the straight route. Zig-zag between them.',
      ball: { x: 140, y: 70 },
      goal: { x: 1040, y: 640 },
      obstacles: [
        { x: 470, y: 150, w: 30, h: 300 },
        { x: 800, y: 600, w: 30, h: 240 }
      ],
      inventory: { plank: 3, wall: 1 }
    },
    {
      name: 'Spring Loaded',
      hint: 'The cup is across a high barrier. A bouncy platform can launch the ball.',
      ball: { x: 150, y: 90 },
      goal: { x: 960, y: 470 },
      obstacles: [
        { x: 600, y: 590, w: 40, h: 260 },
        { x: 960, y: 620, w: 160, h: 200 }
      ],
      inventory: { bouncy: 1, plank: 1 }
    },
    {
      name: 'The Factory',
      hint: 'Head left. The conveyor adds speed; press F to reverse its direction.',
      ball: { x: 1060, y: 80 },
      goal: { x: 150, y: 620 },
      obstacles: [
        { x: 760, y: 180, w: 36, h: 360 },
        { x: 420, y: 560, w: 36, h: 320 },
        { x: 960, y: 520, w: 220, h: 22, angle: -12 }
      ],
      inventory: { conveyor: 1, plank: 2, ramp: 1, bouncy: 1 }
    },
    {
      name: 'Through the Gap',
      hint: 'Bounce the ball through the gap in the wall, then guide it into the cup.',
      ball: { x: 216, y: 99 },
      goal: { x: 982, y: 460 },
      obstacles: [
  { x: 546, y: 139, w: 36, h: 278 },
  { x: 545, y: 545, w: 36, h: 350 }
],
inventory: { plank: 1, bouncy: 1, wall: 1 }
    }
  ];
});
