const canvas = document.getElementById("game");
const ctx = canvas.getContext("2d");

const scoreElement = document.getElementById("score");
const highscoreElement = document.getElementById("highscore");
const levelElement = document.getElementById("level");

const startScreen = document.getElementById("start-screen");
const gameOverScreen = document.getElementById("game-over");

const startButton = document.getElementById("start-btn");
const restartButton = document.getElementById("restart-btn");

const finalScore = document.getElementById("final-score");
const finalHighscore = document.getElementById("final-highscore");

const leftButton = document.getElementById("left-btn");
const rightButton = document.getElementById("right-btn");


// ==========================================
// CANVAS
// ==========================================

const WIDTH = 700;
const HEIGHT = 1000;

canvas.width = WIDTH;
canvas.height = HEIGHT;


// ==========================================
// GAME VARIABLES
// ==========================================

let gameRunning = false;
let score = 0;
let highscore = Number(localStorage.getItem("dodgeCollectHighScore")) || 0;
let level = 1;

let lastTime = 0;
let spawnTimer = 0;
let starTimer = 0;

let enemies = [];
let stars = [];
let particles = [];
let backgroundStars = [];

let keys = {
    left: false,
    right: false
};


// ==========================================
// PLAYER
// ==========================================

const player = {
    x: WIDTH / 2 - 30,
    y: HEIGHT - 120,
    width: 60,
    height: 60,
    speed: 430
};


// ==========================================
// BACKGROUND STARS
// ==========================================

for (let i = 0; i < 100; i++) {
    backgroundStars.push({
        x: Math.random() * WIDTH,
        y: Math.random() * HEIGHT,
        size: Math.random() * 2.5 + 0.5,
        speed: Math.random() * 30 + 10,
        alpha: Math.random() * 0.7 + 0.2
    });
}


// ==========================================
// HIGH SCORE
// ==========================================

highscoreElement.textContent = highscore;


// ==========================================
// UTILITY FUNCTIONS
// ==========================================

function random(min, max) {
    return Math.random() * (max - min) + min;
}

function clamp(value, min, max) {
    return Math.max(min, Math.min(max, value));
}

function distance(x1, y1, x2, y2) {
    return Math.hypot(x2 - x1, y2 - y1);
}


// ==========================================
// AUDIO
// ==========================================

let audioContext = null;

function initAudio() {
    if (!audioContext) {
        audioContext = new (
            window.AudioContext ||
            window.webkitAudioContext
        )();
    }

    if (audioContext.state === "suspended") {
        audioContext.resume();
    }
}

function playSound(type) {
    if (!audioContext) return;

    const oscillator = audioContext.createOscillator();
    const gain = audioContext.createGain();

    oscillator.connect(gain);
    gain.connect(audioContext.destination);

    if (type === "collect") {
        oscillator.frequency.value = 700;
        oscillator.type = "sine";

        gain.gain.setValueAtTime(0.12, audioContext.currentTime);
        gain.gain.exponentialRampToValueAtTime(
            0.001,
            audioContext.currentTime + 0.15
        );

        oscillator.start();
        oscillator.stop(audioContext.currentTime + 0.15);
    }

    if (type === "hit") {
        oscillator.frequency.value = 120;
        oscillator.type = "sawtooth";

        gain.gain.setValueAtTime(0.18, audioContext.currentTime);
        gain.gain.exponentialRampToValueAtTime(
            0.001,
            audioContext.currentTime + 0.35
        );

        oscillator.start();
        oscillator.stop(audioContext.currentTime + 0.35);
    }
}


// ==========================================
// CREATE ENEMY
// ==========================================

function createEnemy() {

    const size = random(35, 65);

    enemies.push({
        x: random(size, WIDTH - size),
        y: -size,
        size: size,
        speed: random(180, 280) + level * 25,
        rotation: random(0, Math.PI * 2),
        rotationSpeed: random(-2, 2)
    });
}


// ==========================================
// CREATE STAR
// ==========================================

function createStar() {

    const size = random(18, 27);

    stars.push({
        x: random(size + 10, WIDTH - size - 10),
        y: -size,
        size: size,
        speed: random(160, 230) + level * 10,
        rotation: random(0, Math.PI * 2),
        rotationSpeed: random(-3, 3)
    });
}


// ==========================================
// PARTICLES
// ==========================================

function createParticles(x, y, amount = 15, type = "star") {

    for (let i = 0; i < amount; i++) {

        particles.push({
            x: x,
            y: y,

            vx: random(-180, 180),
            vy: random(-180, 180),

            size: random(3, 8),

            life: 1,

            decay: random(0.8, 1.6),

            type: type
        });

    }
}


// ==========================================
// COLLISION
// ==========================================

function circleRectCollision(circle, rect) {

    const closestX = clamp(
        circle.x,
        rect.x,
        rect.x + rect.width
    );

    const closestY = clamp(
        circle.y,
        rect.y,
        rect.y + rect.height
    );

    const dx = circle.x - closestX;
    const dy = circle.y - closestY;

    return dx * dx + dy * dy <
        circle.radius * circle.radius;
}


// ==========================================
// UPDATE BACKGROUND
// ==========================================

function updateBackground(dt) {

    backgroundStars.forEach(star => {

        star.y += star.speed * dt;

        if (star.y > HEIGHT) {
            star.y = 0;
            star.x = Math.random() * WIDTH;
        }

    });

}


// ==========================================
// DRAW BACKGROUND
// ==========================================

function drawBackground() {

    const gradient = ctx.createLinearGradient(
        0,
        0,
        0,
        HEIGHT
    );

    gradient.addColorStop(0, "#090f25");
    gradient.addColorStop(1, "#02040c");

    ctx.fillStyle = gradient;
    ctx.fillRect(0, 0, WIDTH, HEIGHT);


    backgroundStars.forEach(star => {

        ctx.globalAlpha = star.alpha;

        ctx.fillStyle = "#ffffff";

        ctx.beginPath();

        ctx.arc(
            star.x,
            star.y,
            star.size,
            0,
            Math.PI * 2
        );

        ctx.fill();

    });

    ctx.globalAlpha = 1;
}


// ==========================================
// DRAW PLAYER
// ==========================================

function drawPlayer() {

    const centerX = player.x + player.width / 2;
    const centerY = player.y + player.height / 2;

    ctx.save();

    ctx.translate(centerX, centerY);

    // Glow
    ctx.shadowBlur = 25;
    ctx.shadowColor = "#4ddcff";

    // Body
    const gradient = ctx.createLinearGradient(
        -30,
        -30,
        30,
        30
    );

    gradient.addColorStop(0, "#5ff6ff");
    gradient.addColorStop(1, "#2472ff");

    ctx.fillStyle = gradient;

    ctx.beginPath();

    ctx.moveTo(0, -32);
    ctx.lineTo(27, 25);
    ctx.lineTo(0, 15);
    ctx.lineTo(-27, 25);

    ctx.closePath();

    ctx.fill();

    // Inner triangle
    ctx.shadowBlur = 0;

    ctx.fillStyle = "#ffffff";

    ctx.beginPath();

    ctx.moveTo(0, -15);
    ctx.lineTo(9, 8);
    ctx.lineTo(-9, 8);

    ctx.closePath();

    ctx.fill();

    ctx.restore();
}


// ==========================================
// DRAW ENEMIES
// ==========================================

function drawEnemy(enemy) {

    ctx.save();

    ctx.translate(enemy.x, enemy.y);
    ctx.rotate(enemy.rotation);

    ctx.shadowBlur = 20;
    ctx.shadowColor = "#ff3b5c";

    const gradient = ctx.createRadialGradient(
        -10,
        -10,
        2,
        0,
        0,
        enemy.size
    );

    gradient.addColorStop(0, "#ff8095");
    gradient.addColorStop(0.5, "#ff304f");
    gradient.addColorStop(1, "#8e1026");

    ctx.fillStyle = gradient;

    ctx.beginPath();

    ctx.arc(
        0,
        0,
        enemy.size,
        0,
        Math.PI * 2
    );

    ctx.fill();

    // Enemy spikes
    ctx.shadowBlur = 0;

    ctx.fillStyle = "#ff526b";

    for (let i = 0; i < 8; i++) {

        const angle = i * Math.PI / 4;

        ctx.beginPath();

        ctx.moveTo(
            Math.cos(angle) * enemy.size * 0.7,
            Math.sin(angle) * enemy.size * 0.7
        );

        ctx.lineTo(
            Math.cos(angle) * enemy.size * 1.25,
            Math.sin(angle) * enemy.size * 1.25
        );

        ctx.lineTo(
            Math.cos(angle + 0.2) * enemy.size * 0.7,
            Math.sin(angle + 0.2) * enemy.size * 0.7
        );

        ctx.fill();
    }

    ctx.restore();
}


// ==========================================
// DRAW STAR
// ==========================================

function drawStar(star) {

    ctx.save();

    ctx.translate(star.x, star.y);
    ctx.rotate(star.rotation);

    ctx.shadowBlur = 25;
    ctx.shadowColor = "#ffe66d";

    ctx.fillStyle = "#ffe66d";

    ctx.beginPath();

    for (let i = 0; i < 10; i++) {

        const radius =
            i % 2 === 0
                ? star.size
                : star.size * 0.45;

        const angle =
            -Math.PI / 2 +
            i * Math.PI / 5;

        const x = Math.cos(angle) * radius;
        const y = Math.sin(angle) * radius;

        if (i === 0) {
            ctx.moveTo(x, y);
        } else {
            ctx.lineTo(x, y);
        }

    }

    ctx.closePath();
    ctx.fill();

    ctx.shadowBlur = 0;

    ctx.fillStyle = "#fff7bd";

    ctx.beginPath();

    ctx.arc(
        -star.size * 0.2,
        -star.size * 0.2,
        star.size * 0.18,
        0,
        Math.PI * 2
    );

    ctx.fill();

    ctx.restore();
}


// ==========================================
// DRAW PARTICLES
// ==========================================

function drawParticles() {

    particles.forEach(p => {

        ctx.globalAlpha = p.life;

        ctx.fillStyle =
            p.type === "enemy"
                ? "#ff526b"
                : "#ffe66d";

        ctx.beginPath();

        ctx.arc(
            p.x,
            p.y,
            p.size,
            0,
            Math.PI * 2
        );

        ctx.fill();

    });

    ctx.globalAlpha = 1;
}


// ==========================================
// UPDATE PARTICLES
// ==========================================

function updateParticles(dt) {

    particles.forEach(p => {

        p.x += p.vx * dt;
        p.y += p.vy * dt;

        p.life -= p.decay * dt;

        p.size *= 0.98;

    });

    particles =
        particles.filter(p => p.life > 0);

}


// ==========================================
// UPDATE GAME
// ==========================================

function update(dt) {

    if (!gameRunning) return;

    updateBackground(dt);

    // Player movement

    if (keys.left) {
        player.x -= player.speed * dt;
    }

    if (keys.right) {
        player.x += player.speed * dt;
    }

    player.x = clamp(
        player.x,
        5,
        WIDTH - player.width - 5
    );


    // Difficulty

    level = Math.floor(score / 10) + 1;

    levelElement.textContent = level;


    // Enemy spawning

    spawnTimer -= dt;

    const spawnRate =
        Math.max(0.28, 0.9 - level * 0.055);

    if (spawnTimer <= 0) {

        createEnemy();

        spawnTimer = spawnRate;
    }


    // Star spawning

    starTimer -= dt;

    if (starTimer <= 0) {

        createStar();

        starTimer =
            random(0.7, 1.3);
    }


    // Update enemies

    for (let i = enemies.length - 1; i >= 0; i--) {

        const enemy = enemies[i];

        enemy.y += enemy.speed * dt;

        enemy.rotation +=
            enemy.rotationSpeed * dt;


        const circle = {
            x: enemy.x,
            y: enemy.y,
            radius: enemy.size * 0.8
        };


        if (
            circleRectCollision(
                circle,
                player
            )
        ) {

            createParticles(
                player.x + player.width / 2,
                player.y + player.height / 2,
                35,
                "enemy"
            );

            playSound("hit");

            gameOver();

            return;
        }


        if (
            enemy.y >
            HEIGHT + enemy.size * 2
        ) {

            enemies.splice(i, 1);
        }
    }


    // Update stars

    for (let i = stars.length - 1; i >= 0; i--) {

        const star = stars[i];

        star.y += star.speed * dt;

        star.rotation +=
            star.rotationSpeed * dt;


        const circle = {
            x: star.x,
            y: star.y,
            radius: star.size * 0.9
        };


        if (
            circleRectCollision(
                circle,
                player
            )
        ) {

            score++;

            scoreElement.textContent =
                score;

            if (score > highscore) {

                highscore = score;

                highscoreElement.textContent =
                    highscore;

                localStorage.setItem(
                    "dodgeCollectHighScore",
                    highscore
                );
            }


            createParticles(
                star.x,
                star.y,
                18,
                "star"
            );

            playSound("collect");

            stars.splice(i, 1);

            continue;
        }


        if (star.y > HEIGHT + 50) {

            stars.splice(i, 1);
        }
    }


    updateParticles(dt);
}


// ==========================================
// DRAW GAME
// ==========================================

function draw() {

    drawBackground();

    stars.forEach(drawStar);

    enemies.forEach(drawEnemy);

    drawParticles();

    drawPlayer();

}


// ==========================================
// GAME LOOP
// ==========================================

function gameLoop(timestamp) {

    if (!lastTime) {
        lastTime = timestamp;
    }

    let dt =
        (timestamp - lastTime) / 1000;

    lastTime = timestamp;

    // Prevent huge jumps
    dt = Math.min(dt, 0.033);

    update(dt);

    draw();

    requestAnimationFrame(gameLoop);
}


// ==========================================
// START GAME
// ==========================================

function startGame() {

    initAudio();

    score = 0;
    level = 1;

    enemies = [];
    stars = [];
    particles = [];

    player.x =
        WIDTH / 2 -
        player.width / 2;

    scoreElement.textContent = "0";
    levelElement.textContent = "1";

    gameRunning = true;

    spawnTimer = 0.3;
    starTimer = 0.5;

    startScreen.classList.add("hidden");
    gameOverScreen.classList.add("hidden");

    lastTime = performance.now();
}


// ==========================================
// GAME OVER
// ==========================================

function gameOver() {

    gameRunning = false;

    finalScore.textContent = score;
    finalHighscore.textContent = highscore;

    gameOverScreen.classList.remove("hidden");
}


// ==========================================
// KEYBOARD CONTROLS
// ==========================================

window.addEventListener("keydown", event => {

    if (
        event.key === "ArrowLeft" ||
        event.key.toLowerCase() === "a"
    ) {

        keys.left = true;

        event.preventDefault();
    }


    if (
        event.key === "ArrowRight" ||
        event.key.toLowerCase() === "d"
    ) {

        keys.right = true;

        event.preventDefault();
    }


    if (
        event.key === "Enter" &&
        !gameRunning
    ) {

        startGame();
    }
});


window.addEventListener("keyup", event => {

    if (
        event.key === "ArrowLeft" ||
        event.key.toLowerCase() === "a"
    ) {

        keys.left = false;
    }


    if (
        event.key === "ArrowRight" ||
        event.key.toLowerCase() === "d"
    ) {

        keys.right = false;
    }
});


// ==========================================
// MOBILE CONTROLS
// ==========================================

function pressLeft(event) {

    event.preventDefault();

    keys.left = true;
}

function releaseLeft(event) {

    event.preventDefault();

    keys.left = false;
}

function pressRight(event) {

    event.preventDefault();

    keys.right = true;
}

function releaseRight(event) {

    event.preventDefault();

    keys.right = false;
}


leftButton.addEventListener(
    "pointerdown",
    pressLeft
);

leftButton.addEventListener(
    "pointerup",
    releaseLeft
);

leftButton.addEventListener(
    "pointercancel",
    releaseLeft
);

leftButton.addEventListener(
    "pointerleave",
    releaseLeft
);


rightButton.addEventListener(
    "pointerdown",
    pressRight
);

rightButton.addEventListener(
    "pointerup",
    releaseRight
);

rightButton.addEventListener(
    "pointercancel",
    releaseRight
);

rightButton.addEventListener(
    "pointerleave",
    releaseRight
);


// ==========================================
// TOUCH / DRAG CONTROL
// ==========================================

let dragging = false;

canvas.addEventListener("pointerdown", event => {

    if (!gameRunning) return;

    dragging = true;

    movePlayerToPointer(event);
});


canvas.addEventListener("pointermove", event => {

    if (!dragging || !gameRunning) return;

    movePlayerToPointer(event);
});


canvas.addEventListener("pointerup", () => {

    dragging = false;
});


canvas.addEventListener("pointercancel", () => {

    dragging = false;
});


function movePlayerToPointer(event) {

    const rect =
        canvas.getBoundingClientRect();

    const scaleX =
        WIDTH / rect.width;

    const pointerX =
        (event.clientX - rect.left) *
        scaleX;

    player.x =
        pointerX -
        player.width / 2;

    player.x = clamp(
        player.x,
        5,
        WIDTH - player.width - 5
    );
}


// ==========================================
// BUTTONS
// ==========================================

startButton.addEventListener(
    "click",
    startGame
);

restartButton.addEventListener(
    "click",
    startGame
);


// ==========================================
// INITIAL DRAW
// ==========================================

draw();

requestAnimationFrame(gameLoop);