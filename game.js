let backgroundMusic = new Audio("sounds/carti.mp3");
backgroundMusic.loop = true;
backgroundMusic.volume = 0.5;

const world = document.getElementById("world");
const player = document.getElementById("player");

const exitDoor = document.getElementById("exitDoor"); // ✅ use the one from HTML

const tileSize = 20;
let obstacles = [];
let collectibles = [];
let monsters = [];
let fruits = [];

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

// Exit Door position
let exitPos = { x: 13 * tileSize, y: 29 * tileSize };

// Player state
let playerSpeedBase = 2;
let playerSpeedCurrent = 2;
let playerCanEatMonsters = false;
let playerInvisible = false;
let playerPhaseWalls = false;

// Power-up state
let activePowerUp = null;
let powerUpTimer = null;
let powerUpTimeLeft = 0;

// Power-up types
const powerUps = [
  { type: "speed" },
  { type: "eatMonsters" },
  { type: "invisible" },
  { type: "phaseWalls" }
];

// Timer display element
const powerUpTimerEl = document.createElement("div");
powerUpTimerEl.id = "powerUpTimer";
powerUpTimerEl.style.position = "absolute";
powerUpTimerEl.style.top = "10px";
powerUpTimerEl.style.right = "10px";
powerUpTimerEl.style.fontSize = "20px";
powerUpTimerEl.style.color = "yellow";
document.body.appendChild(powerUpTimerEl);

function updatePowerUpTimerDisplay() {
  if (powerUpTimeLeft > 0) {
    powerUpTimerEl.innerText = "Power-up: " + powerUpTimeLeft + "s";
  } else {
    powerUpTimerEl.innerText = "";
  }
}

function loadLevel(layout) {
  world.innerHTML = "";
  world.appendChild(player);
  world.appendChild(exitDoor);
  obstacles = [];
  collectibles = [];
  monsters = [];
  fruits = [];
  exitDoor.style.display = "none";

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
        monsters.push({
          x: posX,
          y: posY,
          el: monster,
          dir: null,
          spawnX: posX,
          spawnY: posY
        });
      }
    });
  });

  exitDoor.style.display = "none";
  world.style.width = layout[0].length * tileSize + "px";
  world.style.height = layout.length * tileSize + "px";
}

// Movement
let currentDir = null;
let nextDir = null;
document.addEventListener("keydown", e => {
  if (["ArrowUp", "ArrowDown", "ArrowLeft", "ArrowRight"].includes(e.key)) {
    nextDir = e.key.replace("Arrow", "").toLowerCase();
  }
});

function dirToDelta(dir) {
  switch (dir) {
    case "up": return [0, -playerSpeedCurrent];
    case "down": return [0, playerSpeedCurrent];
    case "left": return [-playerSpeedCurrent, 0];
    case "right": return [playerSpeedCurrent, 0];
  }
}

function collides(x, y) {
  if (playerPhaseWalls) return false;
  return obstacles.some(o =>
    x < o.x + tileSize &&
    x + player.offsetWidth > o.x &&
    y < o.y + tileSize &&
    y + player.offsetHeight > o.y
  );
}

function snapToGrid(val) { return Math.round(val / tileSize) * tileSize; }

function movePlayer() {
  const tileCenterX = snapToGrid(player.offsetLeft);
  const tileCenterY = snapToGrid(player.offsetTop);

  if (Math.abs(player.offsetLeft - tileCenterX) < playerSpeedCurrent) player.style.left = tileCenterX + "px";
  if (Math.abs(player.offsetTop - tileCenterY) < playerSpeedCurrent) player.style.top = tileCenterY + "px";

  if (player.offsetLeft === tileCenterX && player.offsetTop === tileCenterY && nextDir) {
    const [dx, dy] = dirToDelta(nextDir);
    if (!collides(player.offsetLeft + dx, player.offsetTop + dy)) currentDir = nextDir;
    nextDir = null;
  }

  if (currentDir) {
    const [dx, dy] = dirToDelta(currentDir);
    let newX = player.offsetLeft + dx;
    const newY = player.offsetTop + dy;

    // Wrap-around horizontally
    if (newX < -player.offsetWidth) newX = world.offsetWidth;
    if (newX > world.offsetWidth) newX = -player.offsetWidth;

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
      checkDotsCleared();
    }
  }

  // Eat fruit
  for (let i = fruits.length - 1; i >= 0; i--) {
    const fruit = fruits[i];
    const dx = player.offsetLeft - fruit.x;
    const dy = player.offsetTop - fruit.y;
    if (Math.abs(dx) < tileSize / 2 && Math.abs(dy) < tileSize / 2) {
      applyPowerUp(fruit.type);
      fruit.el.remove();
      fruits.splice(i, 1);
    }
  }

  // Escape check
  if (exitDoor.style.display === "block") {
    if (Math.abs(player.offsetLeft - exitPos.x) < tileSize / 2 &&
      Math.abs(player.offsetTop - exitPos.y) < tileSize / 2) {
      roundComplete();
    }
  }
}

// Check if all dots are cleared
function checkDotsCleared() {
  if (collectibles.length === 0) {
    exitDoor.style.display = "block";
    exitDoor.style.left = exitPos.x + "px";
    exitDoor.style.top = exitPos.y + "px";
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
        } else mon.dir = directions[Math.floor(Math.random() * directions.length)];
      } else mon.dir = null;
    }

    if (mon.dir) {
      const [dx, dy] = dirToDelta(mon.dir);
      let newX = mon.x + dx * monsterSpeed;
      const newY = mon.y + dy * monsterSpeed;

      // Wrap-around horizontally
      if (newX < -mon.el.offsetWidth) newX = world.offsetWidth;
      if (newX > world.offsetWidth) newX = -mon.el.offsetWidth;

      if (!collides(newX, newY)) {
        mon.x = newX;
        mon.y = newY;
        mon.el.style.left = mon.x + "px";
        mon.el.style.top = mon.y + "px";
      } else mon.dir = null;
    }

    // Collision with player
    if (Math.abs(mon.x - player.offsetLeft) < tileSize / 2 &&
      Math.abs(mon.y - player.offsetTop) < tileSize / 2) {
      if (playerCanEatMonsters) {
        respawnMonster(mon);
      } else if (!playerInvisible) {
        gameOver();
      }
    }
  });
}

// Respawn monster
function respawnMonster(mon) {
  mon.x = mon.spawnX;
  mon.y = mon.spawnY;
  mon.el.style.left = mon.x + "px";
  mon.el.style.top = mon.y + "px";
  mon.dir = null;
}

// Apply Power-Up
function applyPowerUp(type) {
  clearInterval(powerUpTimer);
  activePowerUp = type;
  powerUpTimeLeft = 10;
  updatePowerUpTimerDisplay();

  switch (type) {
    case "speed":
      playerSpeedCurrent = 4;
      break;
    case "eatMonsters":
      playerCanEatMonsters = true;
      break;
    case "invisible":
      playerInvisible = true;
      player.style.opacity = 0.5;
      break;
    case "phaseWalls":
      playerPhaseWalls = true;
      break;
  }

  powerUpTimer = setInterval(() => {
    powerUpTimeLeft--;
    updatePowerUpTimerDisplay();
    if (powerUpTimeLeft <= 0) {
      clearInterval(powerUpTimer);
      resetPowerUps();
    }
  }, 1000);
}

function resetPowerUps() {
  playerSpeedCurrent = playerSpeedBase;
  playerCanEatMonsters = false;
  playerInvisible = false;
  playerPhaseWalls = false;
  player.style.opacity = 1;
  activePowerUp = null;
  powerUpTimeLeft = 0;
  updatePowerUpTimerDisplay();
}

// Spawn fruits every 20s
function spawnFruit() {
  if (activePowerUp) return;
  const emptySpaces = [];
  for (let y = 0; y < level1.length; y++) {
    for (let x = 0; x < level1[y].length; x++) {
      const char = level1[y][x];
      if (char === ".") {
        emptySpaces.push({ x: x * tileSize, y: y * tileSize });
      }
    }
  }
  if (emptySpaces.length === 0) return;
  const pos = emptySpaces[Math.floor(Math.random() * emptySpaces.length)];
  const fruitType = powerUps[Math.floor(Math.random() * powerUps.length)];
  const fruitEl = document.createElement("div");
  fruitEl.classList.add("fruit", fruitType.type);
  fruitEl.style.left = pos.x + "px";
  fruitEl.style.top = pos.y + "px";
  world.appendChild(fruitEl);
  fruits.push({ x: pos.x, y: pos.y, el: fruitEl, type: fruitType.type });
}
setInterval(spawnFruit, 20000);

// Game Loop
let animationId = null;
function gameLoop() {
  animationId = requestAnimationFrame(gameLoop);
  movePlayer();
  moveMonsters();
}

// Game Over
function gameOver() {
  if (animationId) { cancelAnimationFrame(animationId); animationId = null; }
  backgroundMusic.pause();
  backgroundMusic.currentTime = 0;
  document.getElementById("gameOverScreen").style.display = "flex";
  const laugh = new Audio("sounds/you-suck.mp3");
  laugh.volume = 0.8;
  laugh.play();
}

// Round Complete
function roundComplete() {
  if (animationId) { cancelAnimationFrame(animationId); animationId = null; }
  backgroundMusic.pause();
  backgroundMusic.currentTime = 0;
  alert("🎉 You escaped! Round Complete! 🎉");
  loadLevel(level1);
  exitDoor.style.display = "none";
  currentDir = null;
  nextDir = null;
  backgroundMusic.play();
  gameLoop();
}

// Start + Restart
document.getElementById("startBtn").addEventListener("click", () => {
  document.getElementById("startScreen").style.display = "none";
  loadLevel(level1);
  backgroundMusic.currentTime = 0;
  backgroundMusic.play();
  gameLoop();
});

document.getElementById("restartBtn").addEventListener("click", () => {
  document.getElementById("gameOverScreen").style.display = "none";
  loadLevel(level1);
  currentDir = null;
  nextDir = null;
  backgroundMusic.currentTime = 0;
  backgroundMusic.play();
  if (!animationId) gameLoop();
});
