const canvas = document.getElementById('dinoCanvas');
const ctx = canvas.getContext('2d');
const statusDiv = document.getElementById("status");
const gameWrapper = document.getElementById("game-wrapper");
const btnFullscreen = document.getElementById("btnFullscreen");

/* ================= PIXEL ART (SPRITES) ================= */
const PIXEL_SIZE = 4;

// Dino em pé
const SPRITE_DINO_STAND = [
    [0,0,0,0,0,1,1,1,1,0],
    [0,0,0,0,0,1,0,1,1,1],
    [0,0,0,0,0,1,1,1,1,0],
    [1,0,0,0,1,1,1,1,0,0],
    [1,0,0,1,1,1,1,1,0,0],
    [1,1,1,1,1,1,1,0,0,0],
    [0,0,1,1,1,1,1,0,0,0],
    [0,0,1,1,1,1,1,0,0,0],
    [0,0,1,0,1,0,0,0,0,0],
    [0,0,1,0,1,0,0,0,0,0]
];

// Dino Agachado
const SPRITE_DINO_DUCK = [
    [0,0,0,0,0,0,0,0,0,0,0,0],
    [0,0,0,0,0,0,0,0,0,0,0,0], 
    [0,0,0,0,0,0,0,1,1,1,1,0],
    [0,0,0,0,0,0,0,1,0,1,1,1],
    [1,0,0,0,0,1,1,1,1,1,1,0],
    [1,1,1,1,1,1,1,1,1,0,0,0],
    [0,0,1,0,0,1,0,0,0,0,0,0]
];

// Pássaro
const SPRITE_BIRD = [
    [0,0,0,0,0,1,0,0,0,0,0],
    [0,0,0,0,1,1,0,0,0,0,0],
    [0,0,1,1,1,1,1,1,0,0,0],
    [1,1,1,1,1,1,1,1,1,1,0],
    [0,0,0,0,0,1,0,0,0,0,1],
    [0,0,0,0,0,1,0,0,0,0,0]
];

// Cacto
const SPRITE_CACTUS = [
    [0,0,1,1,0,0],
    [1,0,1,1,0,0],
    [1,1,1,1,0,0],
    [1,1,1,1,1,0],
    [0,1,1,1,1,1],
    [0,0,1,1,1,1],
    [0,0,1,1,0,0],
    [0,0,1,1,0,0],
    [0,0,1,1,0,0],
    [0,0,1,1,0,0]
];

function drawSprite(ctx, map, x, y, color) {
    ctx.fillStyle = color;
    for (let r = 0; r < map.length; r++) {
        for (let c = 0; c < map[r].length; c++) {
            if (map[r][c] === 1) {
                ctx.fillRect(x + c * PIXEL_SIZE, y + r * PIXEL_SIZE, PIXEL_SIZE, PIXEL_SIZE);
            }
        }
    }
}

/* ================= CONFIGURAÇÕES ================= */
let animationId;
let score = 0;
let isGameOver = false;
let gameSpeed = 6;
let frameCount = 0;
let nextSpawnFrame = 0; 

const dino = {
    x: 50,
    y: 300,
    w: 10 * PIXEL_SIZE,
    h: 10 * PIXEL_SIZE,
    dy: 0,
    jumpForce: 12,
    gravity: 0.6,
    grounded: false,
    crouching: false,
    baseY: 300, 
    color: "#22c55e"
};

let obstacles = [];

/* ================= LÓGICA DO JOGO ================= */

function calculateNextSpawn() {
    // === MODO DIFÍCIL: DENSIDADE EXTREMA ===
    // O pulo do dino dura cerca de 40 frames.
    // Definimos o mínimo como 42 frames + um pouquinho baseado na velocidade
    // Isso deixa os obstáculos MUITO próximos, quase sem tempo de respiro.
    let minDistance = 42 + (gameSpeed * 1.5); 
    
    // Variância aleatória curta (0 a 15 frames) para manter a pressão
    let randomVariance = Math.random() * 15;
    
    nextSpawnFrame = frameCount + minDistance + randomVariance;
}

function spawnObstacle() {
    const type = Math.random();
    
    // === INVASÃO DE PÁSSAROS ===
    // Aparecem logo no início (score > 15)
    // 60% de chance de ser pássaro (type > 0.4)
    if (type > 0.4 && score > 15) { 
        
        let birdY;
        const flightMode = Math.random();

        // 35% Baixo (Pular)
        // 45% Médio (Agachar) - Aumentei a chance deste para forçar a mecânica
        // 20% Alto (Susto)
        if (flightMode < 0.35) {
            birdY = dino.baseY; 
        } else if (flightMode < 0.8) {
            birdY = dino.baseY - 25; // Altura da cabeça
        } else {
            birdY = dino.baseY - 50; 
        }

        obstacles.push({
            type: 'bird',
            x: canvas.width,
            y: birdY,
            w: 11 * PIXEL_SIZE,
            h: 6 * PIXEL_SIZE,
            color: "#fbbf24", // Amarelo Neon
            map: SPRITE_BIRD
        });
        
    } else {
        // Cacto
        obstacles.push({
            type: 'cactus',
            x: canvas.width,
            y: dino.baseY, 
            w: 6 * PIXEL_SIZE,
            h: 10 * PIXEL_SIZE,
            color: "#ef4444", // Vermelho Neon
            map: SPRITE_CACTUS
        });
    }
}

function update() {
    if (isGameOver) return;

    // Física
    if (!dino.grounded) {
        dino.dy += dino.gravity;
        dino.y += dino.dy;
    }

    if (dino.y > dino.baseY) {
        dino.y = dino.baseY;
        dino.dy = 0;
        dino.grounded = true;
    }

    // Agachar
    if (dino.crouching) {
        dino.h = 6 * PIXEL_SIZE; 
        dino.w = 12 * PIXEL_SIZE;
        if(dino.grounded) dino.y = dino.baseY + (4 * PIXEL_SIZE); 
    } else {
        dino.h = 10 * PIXEL_SIZE;
        dino.w = 10 * PIXEL_SIZE;
        if(dino.grounded) dino.y = dino.baseY;
    }

    // Spawner
    frameCount++;
    if (frameCount >= nextSpawnFrame) {
        spawnObstacle();
        calculateNextSpawn();
    }

    // === ACELERAÇÃO AGRESSIVA ===
    // Acelera a cada 200 frames (antes era 600). Fica rápido muito cedo.
    if (frameCount % 200 === 0) {
        gameSpeed += 0.3;
        if(gameSpeed > 20) gameSpeed = 20; // Teto mais alto
    }

    // Atualizar Obstáculos
    for (let i = obstacles.length - 1; i >= 0; i--) {
        let ob = obstacles[i];
        ob.x -= gameSpeed;

        // Colisão AABB (Ajuste fino de -6px)
        if (
            dino.x < ob.x + ob.w - 6 &&
            dino.x + dino.w - 6 > ob.x &&
            dino.y < ob.y + ob.h - 6 &&
            dino.y + dino.h - 6 > ob.y
        ) {
            endGame();
        }

        if (ob.x + ob.w < 0) {
            obstacles.splice(i, 1);
            score++;
            updateStatus();
        }
    }
}

function draw() {
    ctx.clearRect(0, 0, canvas.width, canvas.height);

    // Chão
    ctx.beginPath();
    ctx.moveTo(0, dino.baseY + 40);
    ctx.lineTo(canvas.width, dino.baseY + 40);
    ctx.strokeStyle = "rgba(255,255,255,0.2)";
    ctx.lineWidth = 2;
    ctx.stroke();

    // Dino
    const currentSprite = dino.crouching ? SPRITE_DINO_DUCK : SPRITE_DINO_STAND;
    ctx.shadowBlur = 15; ctx.shadowColor = dino.color;
    drawSprite(ctx, currentSprite, dino.x, dino.y, dino.color);
    ctx.shadowBlur = 0;

    // Obstáculos
    obstacles.forEach(ob => {
        ctx.shadowBlur = 10; ctx.shadowColor = ob.color;
        drawSprite(ctx, ob.map, ob.x, ob.y, ob.color);
        ctx.shadowBlur = 0;
    });
}

function updateStatus() { statusDiv.innerText = `Score: ${score}`; }

function gameLoop() {
    if (!isGameOver) {
        update();
        draw();
        animationId = requestAnimationFrame(gameLoop);
    }
}

/* ================= CONTROLES ================= */
function handleInput(e) {
    if (isGameOver) return;

    // Pular
    if ((e.code === 'Space' || e.code === 'ArrowUp') && dino.grounded) {
        e.preventDefault();
        dino.dy = -dino.jumpForce;
        dino.grounded = false;
        dino.crouching = false;
    }

    // Agachar
    if (e.code === 'ArrowDown') {
        e.preventDefault();
        dino.crouching = true;
        if(!dino.grounded) dino.dy += 3; // Fast fall
    }
}

function handleKeyUp(e) {
    if (e.code === 'ArrowDown') {
        dino.crouching = false;
    }
}

document.addEventListener('keydown', handleInput);
document.addEventListener('keyup', handleKeyUp);

document.addEventListener('touchstart', (e) => {
    if (dino.grounded && !isGameOver && e.target !== btnFullscreen) {
        dino.dy = -dino.jumpForce;
        dino.grounded = false;
    }
});

/* ================= MENUS ================= */
function getButtonHtml(text, id, onClickAction) {
    return `<button id="${id}" class="btn-arcade" onclick="${onClickAction}">${text}</button>`;
}

function showMenu() {
    cancelAnimationFrame(animationId);
    closeOverlay();
    
    // Limpa o canvas
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    
    // (Opcional) Desenha o chão de fundo fraco
    ctx.beginPath(); ctx.moveTo(0, dino.baseY + 40); ctx.lineTo(canvas.width, dino.baseY + 40);
    ctx.strokeStyle = "rgba(255,255,255,0.2)"; ctx.stroke();

    const overlay = document.createElement("div");
    overlay.className = "overlay";
    
    // AQUI ESTÁ A MUDANÇA: Adicionamos a tag <img> para a logo
    overlay.innerHTML = `
        <img src="logo.png" alt="Dino Logo" style="width: 150px; height: 150px; image-rendering: pixelated; margin-bottom: 20px;">
        <h1>🦖 Dino Run</h1>
        ${getButtonHtml("▶ JOGAR", "startBtn", "startGame()")}
        <p style="margin-top:20px; font-size:14px; color:#94a3b8;">
            ⬆ Pular &nbsp; • &nbsp; ⬇ Agachar
        </p>
        <p onclick="location.href='index.html'">Voltar ao Menu Principal</p>
    `;
    gameWrapper.appendChild(overlay);
}

function showGameOver() {
    isGameOver = true;
    cancelAnimationFrame(animationId);
    
    const overlay = document.createElement("div");
    overlay.className = "overlay";
    overlay.innerHTML = `
        <h1 style="color:#ef4444">GAME OVER</h1>
        <h2 style="color:#fff; margin-bottom:20px;">Score: ${score}</h2>
        ${getButtonHtml("Tentar Novamente ↺", "restartBtn", "startGame()")}
        <p onclick="showMenu()">Voltar ao Menu</p>
    `;
    gameWrapper.appendChild(overlay);
}

function endGame() { if(!isGameOver) showGameOver(); }

function closeOverlay() {
    const old = gameWrapper.querySelector(".overlay");
    if(old) old.remove();
}

function startGame() {
    closeOverlay();
    isGameOver = false;
    score = 0;
    gameSpeed = 6;
    frameCount = 0;
    obstacles = [];
    dino.y = dino.baseY;
    dino.dy = 0;
    dino.grounded = true;
    dino.crouching = false;
    
    calculateNextSpawn(); 
    updateStatus();
    gameLoop();
}

function toggleFullscreen() {
    if (!document.fullscreenElement) {
        gameWrapper.requestFullscreen().catch(err => console.log(err));
    } else {
        document.exitFullscreen();
    }
}

document.addEventListener("fullscreenchange", () => {
    btnFullscreen.innerHTML = document.fullscreenElement ? "❌ Sair" : "⛶ Tela Cheia";
});

showMenu();