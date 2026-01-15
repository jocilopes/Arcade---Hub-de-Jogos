const canvas = document.getElementById("flappyCanvas");
const ctx = canvas.getContext("2d");
const statusDiv = document.getElementById("status");
const gameWrapper = document.getElementById("game-wrapper");
const btnFullscreen = document.getElementById("btnFullscreen");

/* ================= CONFIGURAÇÕES ================= */
let animationId;
let score = 0;
let isGameOver = false;
let frameCount = 0;

/* ================= PÁSSARO (Desenhado com Código) ================= */
const bird = {
    x: 50,
    y: 300,
    w: 30, // Largura do corpo
    h: 24, // Altura do corpo
    velocity: 0,
    gravity: 0.25,
    jumpStrength: -5.5,
    
    // Aqui acontece a mágica: Desenhamos o pássaro parte por parte
    draw: function() {
        // 1. O Bico (Laranja) - Desenhamos antes para ficar "atrás" do olho se sobrepor
        ctx.fillStyle = "#f97316"; 
        ctx.fillRect(this.x + 24, this.y + 12, 10, 8); // Bico saindo pra direita

        // 2. O Corpo (Amarelo Neon)
        ctx.fillStyle = "#fbbf24";
        ctx.shadowBlur = 10; // Um pouco de brilho no corpo
        ctx.shadowColor = "#fbbf24";
        ctx.fillRect(this.x, this.y, this.w, this.h);
        ctx.shadowBlur = 0; // Remove brilho para os detalhes

        // 3. O Olho (Branco)
        ctx.fillStyle = "#ffffff";
        ctx.fillRect(this.x + 18, this.y + 2, 10, 10);

        // 4. A Pupila (Preto)
        ctx.fillStyle = "#000000";
        ctx.fillRect(this.x + 22, this.y + 4, 4, 4);

        // 5. A Asa (Amarelo mais claro ou Branco)
        ctx.fillStyle = "#fde68a";
        ctx.fillRect(this.x + 4, this.y + 14, 12, 6);
    },

    update: function() {
        this.velocity += this.gravity;
        this.y += this.velocity;

        // Limites da tela
        if (this.y < 0) {
            this.y = 0;
            this.velocity = 0;
        }
        if (this.y + this.h > canvas.height) {
            this.y = canvas.height - this.h;
            endGame();
        }
    },

    flap: function() {
        this.velocity = this.jumpStrength;
    }
};

/* ================= CANOS ================= */
let pipes = [];

function createPipe() {
    const gap = 140; 
    const minHeight = 50;
    const maxTopHeight = canvas.height - gap - minHeight;
    const topHeight = Math.floor(Math.random() * (maxTopHeight - minHeight + 1)) + minHeight;
    
    pipes.push({
        x: canvas.width,
        y: 0,
        w: 50,
        h: topHeight,
        gap: gap,
        bottomY: topHeight + gap,
        color: "#22c55e",
        passed: false
    });
}

/* ================= CONTROLES ================= */
function handleInput(e) {
    if (e.type === 'keydown' && e.code !== 'Space') return;
    if (e.target && (e.target.id === 'btnFullscreen' || e.target.closest('.btn-arcade'))) return;

    if (!isGameOver) {
        bird.flap();
    }
    if(e.code === 'Space') e.preventDefault();
}

document.addEventListener('keydown', handleInput);
document.addEventListener('click', handleInput);
document.addEventListener('touchstart', handleInput, {passive: false});

/* ================= MENUS ================= */
function getButtonHtml(text, id, onClickAction) {
    return `<button id="${id}" class="btn-arcade" onclick="${onClickAction}">${text}</button>`;
}

function showMenu() {
    cancelAnimationFrame(animationId);
    closeOverlay();

    const overlay = document.createElement("div");
    overlay.className = "overlay";
    overlay.innerHTML = `
        <h1>🐦 Flappy Bird</h1>
        ${getButtonHtml("▶ JOGAR", "startBtn", "startGame()")}
        <p style="margin-top:20px; font-size:14px; color:#94a3b8;">Espaço ou Clique para voar</p>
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

    document.getElementById("restartBtn").onclick = resetGame;
}

function closeOverlay() {
    const old = gameWrapper.querySelector(".overlay");
    if(old) old.remove();
}

function startGame() { closeOverlay(); resetGame(); }
function endGame() { if(!isGameOver) showGameOver(); }

function resetGame() {
    isGameOver = false;
    closeOverlay();
    bird.y = canvas.height / 2;
    bird.velocity = 0;
    pipes = [];
    score = 0;
    frameCount = 0;
    updateStatus();
    gameLoop();
}

/* ================= GAME LOOP ================= */
function update() {
    if (isGameOver) return;

    bird.update();

    frameCount++;
    if (frameCount % 100 === 0) {
        createPipe();
    }

    // Loop reverso para poder remover itens do array sem bugar
    for (let i = pipes.length - 1; i >= 0; i--) {
        let p = pipes[i];
        p.x -= 3;

        // A colisão agora considera a largura total (corpo + bico)
        // Para simplificar, a "hitbox" é o corpo do pássaro
        if (bird.x < p.x + p.w && bird.x + bird.w > p.x && bird.y < p.h) {
            endGame();
        }
        if (bird.x < p.x + p.w && bird.x + bird.w > p.x && bird.y + bird.h > p.bottomY) {
            endGame();
        }

        if (p.x + p.w < bird.x && !p.passed) {
            score++;
            p.passed = true;
            updateStatus();
        }

        if (p.x + p.w < 0) {
            pipes.splice(i, 1);
        }
    }
}

function draw() {
    ctx.clearRect(0, 0, canvas.width, canvas.height);

    // Canos
    pipes.forEach(p => {
        ctx.fillStyle = p.color;
        ctx.shadowBlur = 15; ctx.shadowColor = p.color;
        ctx.fillRect(p.x, p.y, p.w, p.h);
        ctx.fillRect(p.x, p.bottomY, p.w, canvas.height - p.bottomY);
    });
    ctx.shadowBlur = 0;

    // Pássaro
    bird.draw();
}

function updateStatus() { statusDiv.innerText = `Score: ${score}`; }

function gameLoop() {
    if (!isGameOver) { update(); draw(); animationId = requestAnimationFrame(gameLoop); }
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