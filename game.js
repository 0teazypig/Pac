let backgroundMusic = new Audio("C00k.wav");
backgroundMusic.loop = true;  // keep looping
backgroundMusic.volume = 0.5; // adjust loudness


const world = document.getElementById("world");
const player = document.getElementById("player");
const tileSize = 20;
let obstacles = [];
let collectibles = [];
let monsters = [];

const level1 = [
  "############################",
  "#............##............#",
  "#.####.#####.##.#####.####.#",
  "#M####.#####.##.#####.####M#",
  "#.####.#####.##.#####.####.#",
  "#..........................#",
  "#.####.##.########.##.####.#",
  "#.####.##.########.##.####.#",
  "#......##....##....##......#",
  "######.##### ## #####.######",
  "     #.##### ## #####.#     ",
  "     #.##          ##.#     ",
  "     #.## ### P ## ##.#     ",
  "######.## #      # ##.######",
  "      .   #      #   .      ",
  "######.## #      # ##.######",
  "     #.## ######## ##.#     ",
  "     #.##          ##.#     ",
  "     #.## ######## ##.#     ",
  "######.## ######## ##.######",
  "#............##............#",
  "#.####.#####.##.#####.####.#",
  "#.####.#####.##.#####.####.#",
  "#M..##................##..M#",
  "###.##.##.########.##.##.###",
  "#......##....##....##......#",
  "#.##########.##.##########.#",
  "#.##########.##.##########.#",
  "#..........................#",
  "############################"
];

// Load level
function loadLevel(layout) {
  world.innerHTML = "";
  world.appendChild(player);
  obstacles = [];
  collectibles = [];
  monsters = [];

  layout.forEach((row, y) => {
    [...row].forEach((char, x) => {
      const posX = x * tileSize;
      const posY = y * tileSize;

      if (char === "#") {
        obstacles.push({ x: posX, y: posY });
        const wall = document.createElement("div");
        wall.classList.add("wall");
        wall.style.left = posX + "px";
        wall.style.top = posY + "px";
        wall.style.width = tileSize + "px";
        wall.style.height = tileSize + "px";
        world.appendChild(wall);
      }

      if (char === ".") {
        collectibles.push({ x: posX, y: posY });
        const dot = document.createElement("div");
        dot.classList.add("dot");
        dot.style.left = posX + tileSize / 2 - 3 + "px";
        dot.style.top = posY + tileSize / 2 - 3 + "px";
        world.appendChild(dot);
      }

      if (char === "P") {
        player.style.left = posX + "px";
        player.style.top = posY + "px";
        player.style.width = tileSize - 2 + "px";
        player.style.height = tileSize - 2 + "px";
      }

      if (char === "M") {
        const monster = document.createElement("div");
        monster.classList.add("monster");
        monster.style.left = posX + "px";
        monster.style.top = posY + "px";
        monster.style.width = tileSize - 2 + "px";
        monster.style.height = tileSize - 2 + "px";
        world.appendChild(monster);
        monsters.push({ x: posX, y: posY, el: monster, dir: null });
      }
    });
  });

  world.style.width = layout[0].length * tileSize + "px";
  world.style.height = layout.length * tileSize + "px";
}

// Movement
let currentDir = null;
let nextDir = null;
const playerSpeed = 2;

document.addEventListener("keydown", e => {
  if (["ArrowUp", "ArrowDown", "ArrowLeft", "ArrowRight"].includes(e.key)) {
    nextDir = e.key.replace("Arrow", "").toLowerCase();
  }
});

function dirToDelta(dir) {
  switch (dir) {
    case "up": return [0, -playerSpeed];
    case "down": return [0, playerSpeed];
    case "left": return [-playerSpeed, 0];
    case "right": return [playerSpeed, 0];
  }
}

function collides(x, y) {
  return obstacles.some(o =>
    x < o.x + tileSize &&
    x + player.offsetWidth > o.x &&
    y < o.y + tileSize &&
    y + player.offsetHeight > o.y
  );
}

function snapToGrid(val) {
  return Math.round(val / tileSize) * tileSize;
}

function movePlayer() {
  const tileCenterX = snapToGrid(player.offsetLeft);
  const tileCenterY = snapToGrid(player.offsetTop);

  // Align to center
  if (Math.abs(player.offsetLeft - tileCenterX) < playerSpeed) player.style.left = tileCenterX + "px";
  if (Math.abs(player.offsetTop - tileCenterY) < playerSpeed) player.style.top = tileCenterY + "px";

  // Turn if possible
  if (player.offsetLeft === tileCenterX && player.offsetTop === tileCenterY && nextDir) {
    const [dx, dy] = dirToDelta(nextDir);
    if (!collides(player.offsetLeft + dx, player.offsetTop + dy)) {
      currentDir = nextDir;
    }
    nextDir = null;
  }

  if (currentDir) {
    const [dx, dy] = dirToDelta(currentDir);
    const newX = player.offsetLeft + dx;
    const newY = player.offsetTop + dy;
    if (!collides(newX, newY)) {
      player.style.left = newX + "px";
      player.style.top = newY + "px";
    } else {
      player.style.left = tileCenterX + "px";
      player.style.top = tileCenterY + "px";
      currentDir = null;
    }
  }

  // Eat dots
  for (let i = collectibles.length - 1; i >= 0; i--) {
    const dot = collectibles[i];
    const dx = player.offsetLeft - dot.x;
    const dy = player.offsetTop - dot.y;
    if (Math.abs(dx) < tileSize / 2 && Math.abs(dy) < tileSize / 2) {
      collectibles.splice(i, 1);
      world.querySelectorAll(".dot")[i].remove();
    }
  }
}

// Monster AI
const monsterSpeed = 1;

function moveMonsters() {
  const px = snapToGrid(player.offsetLeft);
  const py = snapToGrid(player.offsetTop);

  monsters.forEach(mon => {
    const mx = snapToGrid(mon.x);
    const my = snapToGrid(mon.y);

    const atCenter = Math.abs(mon.x - mx) < monsterSpeed && Math.abs(mon.y - my) < monsterSpeed;

    if (atCenter || !mon.dir) {
      const directions = ["up", "down", "left", "right"].filter(d => {
        const [dx, dy] = dirToDelta(d);
        const testX = mon.x + dx * monsterSpeed;
        const testY = mon.y + dy * monsterSpeed;
        return !collides(testX, testY);
      });

      if (directions.length > 0) {
        if (Math.random() < 0.8) {
          let bestDir = directions[0];
          let minDist = Infinity;
          directions.forEach(d => {
            const [dx, dy] = dirToDelta(d);
            const dist = Math.hypot((mon.x + dx * tileSize) - px, (mon.y + dy * tileSize) - py);
            if (dist < minDist) { minDist = dist; bestDir = d; }
          });
          mon.dir = bestDir;
        } else {
          mon.dir = directions[Math.floor(Math.random() * directions.length)];
        }
      } else {
        mon.dir = null;
      }
    }

    if (mon.dir) {
      const [dx, dy] = dirToDelta(mon.dir);
      const newX = mon.x + dx * monsterSpeed;
      const newY = mon.y + dy * monsterSpeed;
      if (!collides(newX, newY)) {
        mon.x = newX;
        mon.y = newY;
        mon.el.style.left = mon.x + "px";
        mon.el.style.top = mon.y + "px";
      } else {
        mon.dir = null;
      }
    }

    if (Math.abs(mon.x - player.offsetLeft) < tileSize / 2 && Math.abs(mon.y - player.offsetTop) < tileSize / 2) {
      gameOver();
    }
  });
}

// Game loop
let animationId = null;

function gameLoop() {
  animationId = requestAnimationFrame(gameLoop);
  movePlayer();
  moveMonsters();
}

// Game Over
function gameOver() {
  if (animationId) {
    cancelAnimationFrame(animationId);
    animationId = null;
  }
 // Stop background music
  backgroundMusic.pause();
  backgroundMusic.currentTime = 0;
  document.getElementById("gameOverScreen").style.display = "flex";

  const laugh = new Audio("laugh.mp3");
  laugh.play();
}

// Start + Restart
document.getElementById("startBtn").addEventListener("click", () => {
  document.getElementById("startScreen").style.display = "none";
  loadLevel(level1);
  // Reset and play music
  backgroundMusic.currentTime = 0;
  backgroundMusic.play();
  gameLoop();
});

document.getElementById("restartBtn").addEventListener("click", () => {
  document.getElementById("gameOverScreen").style.display = "none";
  loadLevel(level1);
  currentDir = null;
  nextDir = null;
  // Restart background music
  backgroundMusic.currentTime = 0;
  backgroundMusic.play();

  if (!animationId) gameLoop();
});
