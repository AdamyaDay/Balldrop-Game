# BALLDROP

**BALLDROP** is a 2D physics-based puzzle game where the objective is to guide a falling ball into a target hole by placing different objects in its path.

The game combines simple puzzle-solving with physics simulation. Players use ramps, platforms, walls and other objects to control how the ball moves.

## How to Play

1. Start a level with a ball and a target hole.
2. Place the available objects on the game area.
3. Adjust their positions and angles to create a path.
4. Start the simulation and watch how the ball moves.
5. Get the ball into the target hole to complete the level.

There is no single way to solve a puzzle. Experiment with different object placements to find a working solution.

## Features

- 5 playable puzzle levels.
- Physics-based ball movement.
- Object placement and rotation.
- Different construction objects, including ramps, walls and bouncy platforms.
- Object flipping.
- Undo and reset functionality.
- Level progression.
- Custom Canvas-based rendering.

## Technologies Used

| Technology | Purpose |
|---|---|
| HTML5 | Game structure |
| CSS3 | Styling and layout |
| JavaScript | Game logic and interactions |
| Matter.js | Physics simulation |
| HTML Canvas | Game rendering |

## Running Locally

**Requirements:** Python 3 and a modern web browser.

1. Clone the repository:

```bash
git clone https://github.com/AdamyaDay/Balldrop-Game.git
```

2. Open the project folder:

```bash
cd Balldrop-Game
```

3. Start a local server:

```bash
python -m http.server 8000
```

4. Open the following address in your browser:

```text
http://localhost:8000
```

## Project Structure

```text
balldrop/
├── index.html
├── README.md
├── assets/
├── css/
│   └── style.css
├── js/
│   ├── main.js
│   ├── game.js
│   ├── physics.js
│   ├── renderer.js
│   ├── controls.js
│   ├── levels.js
│   └── vendor/
└── tests/
```

## About the Project

BALLDROP was created as a browser-based game development project to explore JavaScript, 2D physics simulation, collision detection, object interaction and game design.

## Credits

**Designed & Developed by Adamya Srivastava**

