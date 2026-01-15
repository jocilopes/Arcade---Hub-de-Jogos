const canvas = document.getElementById("gameCanvas");
const ctx = canvas.getContext("2d");
const statusDiv = document.getElementById("status");
const gameWrapper = document.getElementById("game-wrapper");
const btnFullscreen = document.getElementById("btnFullscreen");

/* ================= CONFIGURAÇÕES ================= */
let animationId;
let score = 0;
let isGameOver = false;

// Jogador
const player = {
    x: 180,
    y: 450,
    size: 40,
    speed: 6,
    color: "#3b82f6" // Azul Neon
};

// Bloco Inimigo
let block = {
    x: 0,
    y: -40,
    size: 40,
    speed: 3,
    maxSpeed: 10,
    color: "#ef4444" // Vermelho Neon
};

const keys = {};

/* ================= LÓGICA DO JOGO ================= */

function resetBlock() {
    block.y = -block.size;
    block.x = Math.random() * (canvas.width - block.size);
    // Aumenta velocidade aos poucos
    if (block.speed < block.maxSpeed) {
        block.speed += 0.3;
    }
}

function update() {
    if (isGameOver) return;

    // Movimento do Jogador
    if (keys["ArrowLeft"] && player.x > 0) player.x -= player.speed;
    if (keys["ArrowRight"] && player.x < canvas.width - player.size) player.x += player.speed;

    // Movimento do Bloco
    block.y += block.speed;

    // Passou pelo fundo (Ponto)
    if (block.y > canvas.height) {
        score++;
        updateStatus();
        resetBlock();
    }

    // Colisão (Hitbox retangular simples)
    if (
        block.x < player.x + player.size &&
        block.x + block.size > player.x &&
        block.y < player.y + player.size &&
        block.y + block.size > player.y
    ) {
        showGameOver();
    }
}

function draw() {
    ctx.clearRect(0, 0, canvas.width, canvas.height);

    // Jogador (Azul Neon)
    ctx.fillStyle = player.color;
    ctx.shadowBlur = 20; 
    ctx.shadowColor = player.color;
    ctx.fillRect(player.x, player.y, player.size, player.size);

    // Bloco (Vermelho Neon)
    ctx.fillStyle = block.color;
    ctx.shadowBlur = 15; 
    ctx.shadowColor = block.color;
    ctx.fillRect(block.x, block.y, block.size, block.size);
    
    ctx.shadowBlur = 0; // Limpa efeito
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
document.addEventListener("keydown", e => {
    if(["ArrowLeft", "ArrowRight"].includes(e.key)) keys[e.key] = true;
});
document.addEventListener("keyup", e => {
    if(["ArrowLeft", "ArrowRight"].includes(e.key)) keys[e.key] = false;
});

// Suporte para toque (celular)
canvas.addEventListener("touchstart", handleTouch);
canvas.addEventListener("touchmove", handleTouch);

function handleTouch(e) {
    e.preventDefault();
    const rect = canvas.getBoundingClientRect();
    const touchX = e.touches[0].clientX - rect.left;
    
    // Move o jogador para onde o dedo está (centralizado)
    player.x = touchX - (player.size / 2);
    
    // Mantém dentro da tela
    if(player.x < 0) player.x = 0;
    if(player.x > canvas.width - player.size) player.x = canvas.width - player.size;
}


/* ================= SISTEMA DE MENUS ================= */
function getButtonHtml(text, id, onClickAction) {
    return `<button id="${id}" class="btn-arcade" onclick="${onClickAction}">${text}</button>`;
}

function showMenu() {
    cancelAnimationFrame(animationId);
    closeOverlay();

    const overlay = document.createElement("div");
    overlay.className = "overlay";
    overlay.innerHTML = `
        <h1>🟦 Desvie</h1>
        ${getButtonHtml("▶ JOGAR", "startBtn", "startGame()")}
        <p style="margin-top:20px; font-size:14px; color:#94a3b8;">Use as Setas ⬅ ➡ ou Toque</p>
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
        <h2 style="color:#fff; margin-bottom:20px;">Score: ${score}</h2>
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
    
    // Reseta posições
    player.x = 180;
    block.y = -40;
    block.speed = 3;
    block.x = Math.random() * (canvas.width - 40);

    updateStatus();
    gameLoop();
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