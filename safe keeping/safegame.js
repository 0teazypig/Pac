let backgroundMusic = new Audio("C00k.wav");
backgroundMusic.loop = true;
backgroundMusic.volume = 0.5;

const world = document.getElementById("world");
const player = document.getElementById("player");
const exitDoor = document.createElement("div");
exitDoor.id = "exitDoor";
exitDoor.style.position = "absolute";
exitDoor.style.width = "20px";
exitDoor.style.height = "20px";
exitDoor.style.background = "cyan";
exitDoor.style.borderRadius = "4px";
world.appendChild(exitDoor);

const tileSize = 20;
let obstacles = [];
let collectibles = [];
let monsters = [];
let fruits = [];

let currentDir = null;
let nextDir = null;
let animationId = null;

// Player power-ups
player.speed = 2;
player.canEat = false;
player.invisible = false;
player.phaseWalls = false;
let activePower = null;
let powerTimeout = null;

// Fruit types
const fruitTypes = [
    { type: "speed", color: "red" },
    { type: "eatMonsters", color: "blue" },
    { type: "invisible", color: "green" },
    { type: "phaseWalls", color: "orange" }
];

// Level definition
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

// Exit door position
let exitPos = { x: 13 * tileSize, y: 29 * tileSize };

// ---------------- Load Level ----------------
function loadLevel(layout) {
    world.innerHTML = "";
    world.appendChild(player);
    world.appendChild(exitDoor);

    obstacles = [];
    collectibles = [];
    monsters = [];
    fruits = [];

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
                monsters.push({ x: posX, y: posY, startX: posX, startY: posY, el: monster, dir: null });
            }
        });
    });

    // Hide exit initially
    exitDoor.style.display = "none";
    exitDoor.style.left = exitPos.x + "px";
    exitDoor.style.top = exitPos.y + "px";

    world.style.width = layout[0].length * tileSize + "px";
    world.style.height = layout.length * tileSize + "px";
}

// ---------------- Movement ----------------
document.addEventListener("keydown", e => {
    if (["ArrowUp", "ArrowDown", "ArrowLeft", "ArrowRight"].includes(e.key)) {
        nextDir = e.key.replace("Arrow", "").toLowerCase();
    }
});

function dirToDelta(dir) {
    switch (dir) {
        case "up": return [0, -player.speed];
        case "down": return [0, player.speed];
        case "left": return [-player.speed, 0];
        case "right": return [player.speed, 0];
    }
}

function collides(x, y) {
    if (player.phaseWalls) return false;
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

// ---------------- Player Movement & Dots ----------------
function movePlayer() {
    const tileCenterX = snapToGrid(player.offsetLeft);
    const tileCenterY = snapToGrid(player.offsetTop);

    if (Math.abs(player.offsetLeft - tileCenterX) < player.speed) player.style.left = tileCenterX + "px";
    if (Math.abs(player.offsetTop - tileCenterY) < player.speed) player.style.top = tileCenterY + "px";

    if (player.offsetLeft === tileCenterX && player.offsetTop === tileCenterY && nextDir) {
        const [dx, dy] = dirToDelta(nextDir);
        if (!collides(player.offsetLeft + dx, player.offsetTop + dy)) currentDir = nextDir;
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
            checkDotsCleared();
        }
    }

    // Eat fruits
    checkFruitCollision(player.offsetLeft, player.offsetTop);

    // Exit check
    if (exitDoor.style.display === "block") {
        if (Math.abs(player.offsetLeft - exitPos.x) < tileSize / 2 &&
            Math.abs(player.offsetTop - exitPos.y) < tileSize / 2) {
            roundComplete();
        }
    }
}

// ---------------- Dots & Exit ----------------
function checkDotsCleared() {
    if (collectibles.length === 0) exitDoor.style.display = "block";
}

// ---------------- Monster AI ----------------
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
                return !collides(mon.x + dx, mon.y + dy);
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
            } else mon.dir = null;
        }

        if (mon.dir) {
            const [dx, dy] = dirToDelta(mon.dir);
            mon.x += dx;
            mon.y += dy;
            mon.el.style.left = mon.x + "px";
            mon.el.style.top = mon.y + "px";
        }

        // Interaction with player
        const distX = Math.abs(mon.x - player.offsetLeft);
        const distY = Math.abs(mon.y - player.offsetTop);

        if (distX < tileSize / 2 && distY < tileSize / 2) {
            if (player.invisible) return;
            if (player.canEat) {
                mon.x = mon.startX;
                mon.y = mon.startY;
                mon.el.style.left = mon.x + "px";
                mon.el.style.top = mon.y + "px";
                mon.dir = null;
            } else gameOver();
        }
    });
}

// ---------------- Game Loop ----------------
function gameLoop() {
    animationId = requestAnimationFrame(gameLoop);
    movePlayer();
    moveMonsters();
}

// ---------------- Game Over ----------------
function gameOver() {
    if (animationId) cancelAnimationFrame(animationId);
    animationId = null;
    backgroundMusic.pause();
    backgroundMusic.currentTime = 0;
    document.getElementById("gameOverScreen").style.display = "flex";
    const laugh = new Audio("laugh.mp3");
    laugh.play();
}

// ---------------- Round Complete ----------------
function roundComplete() {
    if (animationId) cancelAnimationFrame(animationId);
    animationId = null;
    backgroundMusic.pause();
    backgroundMusic.currentTime = 0;
    alert("🎉 You escaped! Round Complete! 🎉");

    // Reset
    loadLevel(level1);
    exitDoor.style.display = "none";
    currentDir = null;
    nextDir = null;
    backgroundMusic.play();
    gameLoop();
}

// ---------------- Start & Restart ----------------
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

// ---------------- Fruit Mechanics ----------------
function spawnFruit() {
    fruits.forEach(f => f.el.remove());
    fruits = [];
    const fruitType = fruitTypes[Math.floor(Math.random() * fruitTypes.length)];

    let x, y;
    do {
        x = Math.floor(Math.random() * 28) * tileSize;
        y = Math.floor(Math.random() * 30) * tileSize;
    } while (obstacles.some(o => o.x === x && o.y === y));

    const fruitEl = document.createElement("div");
    fruitEl.classList.add("fruit");
    fruitEl.style.width = tileSize + "px";
    fruitEl.style.height = tileSize + "px";
    fruitEl.style.left = x + "px";
    fruitEl.style.top = y + "px";
    fruitEl.style.background = fruitType.color;
    fruitEl.style.borderRadius = "50%";
    world.appendChild(fruitEl);

    fruits.push({ el: fruitEl, x, y, type: fruitType.type });

    setTimeout(() => {
        if (fruits[0]) {
            fruits[0].el.remove();
            fruits = [];
        }
    }, 10000);
}

function checkFruitCollision(px, py) {
    for (let i = 0; i < fruits.length; i++) {
        const fruit = fruits[i];
        if (px === fruit.x && py === fruit.y) {
            applyPower(fruit.type);
            fruit.el.remove();
            fruits.splice(i, 1);
        }
    }
}

function applyPower(type) {
    clearTimeout(powerTimeout);
    activePower = type;
    switch(type) {
        case "speed": player.speed = 4; break;
        case "eatMonsters": player.canEat = true; break;
        case "invisible": player.invisible = true; break;
        case "phaseWalls": player.phaseWalls = true; break;
    }
    powerTimeout = setTimeout(() => {
        player.speed = 2;
        player.canEat = false;
        player.invisible = false;
        player.phaseWalls = false;
        activePower = null;
    }, 10000);
}

// Spawn a fruit every 25s
setInterval(spawnFruit, 25000);
