const canvas = document.getElementById("snakeCanvas");
const ctx = canvas.getContext("2d");
const statusDiv = document.getElementById("status");
const gameWrapper = document.getElementById("game-wrapper");
const btnFullscreen = document.getElementById("btnFullscreen");

/* ================= CONFIGURAÇÕES ================= */
const size = 20;
let cols = canvas.width / size;
let rows = canvas.height / size;

let snake = [];
let food = {};
let obstacles = [];
let dx = size;
let dy = 0;
let nextDx = size; // Buffer para evitar bug de virar 180 graus rápido
let nextDy = 0;

let animationId;
let score = 0;
let fase = 1;
let isGameOver = false;
let lastTime = 0;

// Configuração das Fases (Velocidade em ms - quanto menor, mais rápido)
const fasesConfig = [
  { vel: 120, obst: 0, alvo: 5 },
  { vel: 110, obst: 3, alvo: 10 },
  { vel: 100, obst: 5, alvo: 15 },
  { vel: 90, obst: 7, alvo: 20 },
  { vel: 80, obst: 10, alvo: 25 },
  { vel: 70, obst: 12, alvo: 30 },
  { vel: 60, obst: 15, alvo: 100 } // Fase final difícil
];

/* ================= LÓGICA DO JOGO ================= */

function randomPos() {
    return {
        x: Math.floor(Math.random() * cols) * size,
        y: Math.floor(Math.random() * rows) * size
    };
}

function spawnFood() {
    let valid = false;
    let pos;
    while (!valid) {
        pos = randomPos();
        // Verifica se não caiu na cobra ou obstáculo
        valid = !snake.some(s => s.x === pos.x && s.y === pos.y) &&
                !obstacles.some(o => o.x === pos.x && o.y === pos.y);
    }
    return pos;
}

function setupFase(nivel) {
    fase = nivel;
    if (fase > fasesConfig.length) fase = fasesConfig.length;
    
    // Reseta Cobra no centro
    snake = [{ x: Math.floor(cols/2)*size, y: Math.floor(rows/2)*size }];
    dx = size; dy = 0;
    nextDx = size; nextDy = 0;
    
    // Gera Obstáculos
    obstacles = [];
    const qtdObstaculos = fasesConfig[fase-1].obst;
    for(let i=0; i<qtdObstaculos; i++) {
        let pos = randomPos();
        // Evita spawnar obstáculo em cima da cobra inicial
        if (pos.x !== snake[0].x || pos.y !== snake[0].y) {
            obstacles.push(pos);
        }
    }

    food = spawnFood();
    updateStatus();
}

function update(timestamp) {
    if (isGameOver) return;

    // Controle de FPS para velocidade da cobra
    const intervalo = fasesConfig[fase-1].vel;
    if (timestamp - lastTime < intervalo) {
        animationId = requestAnimationFrame(update);
        return;
    }
    lastTime = timestamp;

    // Atualiza direção
    dx = nextDx;
    dy = nextDy;

    const head = { x: snake[0].x + dx, y: snake[0].y + dy };

    // 1. Colisão com Paredes
    if (head.x < 0 || head.x >= canvas.width || head.y < 0 || head.y >= canvas.height) {
        showGameOver();
        return;
    }

    // 2. Colisão com Corpo
    if (snake.some(s => s.x === head.x && s.y === head.y)) {
        showGameOver();
        return;
    }

    // 3. Colisão com Obstáculos
    if (obstacles.some(o => o.x === head.x && o.y === head.y)) {
        showGameOver();
        return;
    }

    snake.unshift(head); // Adiciona nova cabeça

    // 4. Comer Comida
    if (head.x === food.x && head.y === food.y) {
        score++;
        // Verifica Próxima Fase
        if (score >= fasesConfig[fase-1].alvo) {
            setupFase(fase + 1);
        } else {
            food = spawnFood();
        }
    } else {
        snake.pop(); // Remove cauda se não comeu
    }

    updateStatus();
    draw();
    animationId = requestAnimationFrame(update);
}

function draw() {
    ctx.clearRect(0, 0, canvas.width, canvas.height);

    // Desenhar Obstáculos (Cinza)
    ctx.fillStyle = "#6b7280";
    ctx.shadowBlur = 0;
    obstacles.forEach(o => ctx.fillRect(o.x, o.y, size-1, size-1));

    // Desenhar Comida (Vermelho Neon)
    ctx.fillStyle = "#ef4444";
    ctx.shadowBlur = 15; ctx.shadowColor = "#ef4444";
    ctx.fillRect(food.x, food.y, size-1, size-1);

    // Desenhar Cobra (Verde Neon)
    ctx.fillStyle = "#22c55e";
    ctx.shadowBlur = 10; ctx.shadowColor = "#22c55e";
    snake.forEach((s, index) => {
        // Cabeça um pouco mais brilhante
        if(index === 0) ctx.shadowBlur = 20;
        else ctx.shadowBlur = 10;
        ctx.fillRect(s.x, s.y, size-1, size-1);
    });
    
    ctx.shadowBlur = 0; // Reseta
}

function updateStatus() {
    statusDiv.innerText = `Fase ${fase} | Pontos: ${score}`;
}

/* ================= CONTROLES ================= */
document.addEventListener("keydown", e => {
    // Previne scroll
    if(["ArrowUp","ArrowDown","Space"].includes(e.code)) e.preventDefault();

    if (e.target && (e.target.id === 'btnFullscreen' || e.target.closest('.btn-arcade'))) return;

    // Lógica para evitar virada 180 graus instantânea
    if (e.key === "ArrowUp" && dy === 0) { nextDx = 0; nextDy = -size; }
    if (e.key === "ArrowDown" && dy === 0) { nextDx = 0; nextDy = size; }
    if (e.key === "ArrowLeft" && dx === 0) { nextDx = -size; nextDy = 0; }
    if (e.key === "ArrowRight" && dx === 0) { nextDx = size; nextDy = 0; }
});

/* ================= SISTEMA DE MENUS (IGUAL FLAPPY/PINGPONG) ================= */
function getButtonHtml(text, id, onClickAction) {
    return `<button id="${id}" class="btn-arcade" onclick="${onClickAction}">${text}</button>`;
}

function showMenu() {
    cancelAnimationFrame(animationId);
    closeOverlay();

    const overlay = document.createElement("div");
    overlay.className = "overlay";
    overlay.innerHTML = `
        <h1>🐍 Snake Game</h1>
        ${getButtonHtml("▶ JOGAR", "startBtn", "startGame()")}
        <p style="margin-top:20px; font-size:14px; color:#94a3b8;">Use as Setas ⬆⬇⬅➡</p>
        <p onclick="location.href='index.html'">Voltar ao Menu Principal</p>
    `;
    gameWrapper.appendChild(overlay);
}

function showGameOver() {
    isGameOver = true;
    cancelAnimationFrame(animationId);
    closeOverlay();

    const overlay = document.createElement("div");
    overlay.className = "overlay";
    overlay.innerHTML = `
        <h1 style="color:#ef4444">GAME OVER</h1>
        <h2 style="color:#fff; margin-bottom:20px;">Fase Alcançada: ${fase}</h2>
        <h3 style="color:#fff; margin-bottom:20px;">Pontos: ${score}</h3>
        ${getButtonHtml("Tentar Novamente ↺", "restartBtn", "")}
        <p onclick="showMenu()">Voltar ao Menu</p>
    `;
    gameWrapper.appendChild(overlay);

    document.getElementById("restartBtn").onclick = startGame;
}

function closeOverlay() {
    const old = gameWrapper.querySelector(".overlay");
    if(old) old.remove();
}

function startGame() {
    closeOverlay();
    isGameOver = false;
    score = 0;
    setupFase(1);
    lastTime = performance.now();
    draw();
    animationId = requestAnimationFrame(update);
}

/* ================= TELA CHEIA ================= */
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

// Inicia
showMenu();