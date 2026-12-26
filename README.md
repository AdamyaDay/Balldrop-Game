# BALLDROP

A 2D physics puzzle game for the browser. Place planks, ramps, walls, bouncy pads and conveyors, press **Start**, and let gravity carry the ball into the cup.

Vanilla HTML, CSS and JavaScript, Canvas rendering, and [Matter.js](https://brm.io/matter-js/) 0.20.0 (bundled in `js/vendor/`, MIT licence). No build step, nothing to install.

## Run it

Double-click `index.html`, or serve the folder:

```bash
python3 -m http.server 8000     # on Windows: py -m http.server 8000
```

Then open http://localhost:8000.

## Controls

| Action | Input |
|---|---|
| Place an object | Drag from the bottom bar onto the board |
| Move | Drag the object, or arrow keys (Shift for fine steps) |
| Rotate | Drag the round handle, mouse wheel, `Q` / `E`, or the rotate buttons |
| Flip a ramp / reverse a conveyor | `F` or **Flip** |
| Remove | Right-click, `Delete`, **Remove**, or drag off the board |
| Start / stop | `Space` or **Start** |
| Undo | `Ctrl/Cmd + Z` |

**Stop** and **Try again** keep your layout. **Reset** clears the level to its original state (Undo brings the layout back).

Objects cannot cover the spawn point or the cup. A run fails if the ball leaves the board, gets stuck, or takes more than 30 seconds. Solved levels are remembered in the browser.

## Project layout

```
index.html
css/style.css
js/levels.js      level data
js/physics.js     Matter.js world and rules (no DOM)
js/renderer.js    canvas drawing
js/game.js        state, placement, undo, simulation loop
js/controls.js    mouse, touch and keyboard
js/main.js        screens and buttons
tests/            physics tests, browser test, solver
```

## Adding or editing a level

Add an entry to `js/levels.js`. The board is 1200 x 720. To check that it can be solved, run `node tests/solve.js <level number>`; it searches randomly for a winning layout and can take several minutes. `ok` in its output is how many of 100 slightly nudged copies of that layout still win, so higher means a more forgiving level.

## Tests

```bash
node tests/test.js                 # physics, all five levels (needs Node.js)

pip install playwright             # optional browser test
playwright install chromium
python3 tests/browser_test.py
```

`tests/solutions.json` holds one winning layout per level (**spoilers**). If you change a level or the physics, those layouts may need regenerating.

## Deploy with GitHub Pages

1. Create an empty repository on GitHub, for example `balldrop`.
2. From this folder:
   ```bash
   git init
   git add .
   git commit -m "BALLDROP"
   git branch -M main
   git remote add origin https://github.com/YOUR-USERNAME/balldrop.git
   git push -u origin main
   ```
3. In the repository: **Settings → Pages → Build and deployment → Deploy from a branch**, choose `main` and `/ (root)`, then **Save**.
4. After a minute or two the game is at `https://YOUR-USERNAME.github.io/balldrop/`.

All paths are relative, so no configuration is needed. A free GitHub account needs the repository to be public for Pages.
