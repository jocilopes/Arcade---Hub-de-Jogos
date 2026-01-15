const canvas = document.getElementById('froggerCanvas');
const ctx = canvas.getContext('2d');
const scoreEl = document.getElementById('score');
const livesEl = document.getElementById('lives');
const levelEl = document.getElementById('level-display');
const gameWrapper = document.getElementById("game-wrapper");
const btnFullscreen = document.getElementById("btnFullscreen");

// Configurações Básicas
const grid = 40;
const canvasWidth = 440; 

// Estado do Jogo
let isGameActive = false;
let animationId;
let score = 0;
let lives = 3;
let level = 1;
let rows = 11; 

// Jogador
let frog = { x: 0, y: 0, w: grid - 8, h: grid - 8 };

// Obstáculos
let obstacles = [];

/* ================= GERADOR DE NÍVEIS ================= */

function initLevel() {
    // Aumenta o mapa verticalmente a cada 2 níveis (Max 19 linhas)
    const extraRows = Math.min(Math.floor((level - 1) / 2) * 2, 8);
    rows = 11 + extraRows;
    canvas.height = rows * grid;
    
    resetFrog();
    obstacles = [];
    
    // Configurações de Dificuldade
    let baseSpeed = 1.5 + (level * 0.25); // Velocidade aumenta
    let maxCarsPerLane = level > 4 ? 3 : 2; // Máximo de carros por faixa
    
    // Gera faixas (ignora a primeira e a última)
    for (let r = 1; r < rows - 1; r++) {
        // Áreas de descanso: 
        // Linhas pares têm carros, ímpares são seguras (nos níveis baixos)
        // Níveis altos têm menos descanso.
        let isSafeZone = false;
        
        if (level < 3) {
            if (r % 2 !== 0) isSafeZone = true;
        } else if (level < 6) {
            if (r % 3 === 0) isSafeZone = true;
        } else {
            // Níveis altos: 20% de chance de descanso aleatório
            if (Math.random() < 0.2) isSafeZone = true;
        }

        if (!isSafeZone) {
            generateLane(r, baseSpeed, maxCarsPerLane);
        }
    }

    updateHUD();
    isGameActive = true;
    gameLoop();
}

function generateLane(row, baseSpeed, maxCars) {
    const direction = Math.random() > 0.5 ? 1 : -1;
    const speed = (baseSpeed + Math.random() * 0.5) * direction;
    
    const colors = ['#ff4fef', '#4fff5c', '#f7ff4f', '#4faaff', '#ef4444', '#22d3ee'];
    const color = colors[Math.floor(Math.random() * colors.length)];
    
    // Define quantos carros teremos nesta faixa (1 a maxCars)
    const numCars = Math.floor(Math.random() * maxCars) + 1;
    
    // Garante espaçamento inicial
    let gap = grid * 4; // Espaço generoso inicial
    let startX = Math.random() * 100;

    for (let i = 0; i < numCars; i++) {
        obstacles.push({
            x: startX + (i * gap),
            y: row * grid,
            w: grid * (1.2 + Math.random() * 0.5), // Largura variada
            h: grid - 8,
            speed: speed,
            color: color,
            laneId: row // Identificador para agrupar carros da mesma faixa
        });
    }
}

/* ================= LÓGICA DE TRÁFEGO INTELIGENTE ================= */

function update() {
    if (!isGameActive) return;

    obstacles.forEach(ob => {
        ob.x += ob.speed;

        // Verifica saída da tela e reposicionamento INTELIGENTE
        if (ob.speed > 0 && ob.x > canvas.width) {
            recycleCar(ob, 'right');
        } else if (ob.speed < 0 && ob.x + ob.w < 0) {
            recycleCar(ob, 'left');
        }

        // Colisão (Hitbox levemente menor para perdoar raspões)
        if (
            frog.x < ob.x + ob.w - 6 &&
            frog.x + frog.w > ob.x + 6 &&
            frog.y < ob.y + ob.h &&
            frog.y + frog.h > ob.y
        ) {
            perderVida();
        }
    });

    // Chegou na meta
    if (frog.y < grid) {
        levelComplete();
    }
}

// Função que garante que o carro reapareça com espaço seguro
function recycleCar(car, side) {
    // Encontra todos os carros da MESMA faixa
    const laneCars = obstacles.filter(o => o.laneId === car.laneId && o !== car);
    
    // Distância mínima segura (Sapo precisa de ~40px, damos 100px+ de folga)
    // A folga diminui levemente conforme o nível sobe, mas nunca fica impossível
    const minGap = grid * Math.max(2.5, 5 - (level * 0.2));

    if (side === 'right') {
        // Carro saiu pela direita, volta pela esquerda
        // Procura o carro que está mais à esquerda na faixa (o último da fila)
        let minX = 0;
        laneCars.forEach(c => { if (c.x < minX) minX = c.x; });
        
        // Coloca atrás dele com o gap seguro + um pouco de aleatoriedade
        car.x = minX - car.w - minGap - (Math.random() * 50);
        
    } else {
        // Carro saiu pela esquerda, volta pela direita
        // Procura o carro mais à direita
        let maxX = canvas.width;
        laneCars.forEach(c => { if (c.x + c.w > maxX) maxX = c.x + c.w; });
        
        car.x = maxX + minGap + (Math.random() * 50);
    }
}

function draw() {
    ctx.clearRect(0, 0, canvas.width, canvas.height);

    // Áreas Seguras
    ctx.fillStyle = '#1e293b'; 
    ctx.fillRect(0, (rows - 1) * grid, canvas.width, grid); // Base
    
    ctx.fillStyle = '#15803d'; // Meta
    for(let i=0; i<canvas.width; i+=40) {
        if((i/40)%2===0) ctx.fillRect(i, 0, 40, grid);
    }

    // Obstáculos
    obstacles.forEach(ob => {
        ctx.fillStyle = ob.color;
        ctx.shadowBlur = 10; ctx.shadowColor = ob.color;
        ctx.fillRect(ob.x, ob.y + 4, ob.w, ob.h);
        ctx.shadowBlur = 0;
        
        // Detalhe do vidro/farol para direção
        ctx.fillStyle = 'rgba(255,255,255,0.5)';
        if(ob.speed > 0) ctx.fillRect(ob.x + ob.w - 10, ob.y + 6, 8, ob.h - 4);
        else ctx.fillRect(ob.x + 2, ob.y + 6, 8, ob.h - 4);
    });

    // Sapo
    const fx = frog.x + 4;
    const fy = frog.y + 4;
    ctx.fillStyle = '#4fff5c';
    ctx.shadowBlur = 15; ctx.shadowColor = '#4fff5c';
    ctx.fillRect(fx, fy, frog.w, frog.h);
    
    // Olhos Sapo
    ctx.fillStyle = '#000';
    ctx.shadowBlur = 0;
    ctx.fillRect(fx + 6, fy + 6, 6, 6);
    ctx.fillRect(fx + 20, fy + 6, 6, 6);
}

/* ================= CONTROLES E ESTADO ================= */

function resetFrog() {
    frog.x = grid * 5; 
    frog.y = (rows - 1) * grid; 
}

function perderVida() {
    lives--;
    updateHUD();
    ctx.fillStyle = "rgba(239, 68, 68, 0.6)";
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    if (lives <= 0) {
        gameOver();
    } else {
        resetFrog();
    }
}

function updateHUD() {
    scoreEl.innerText = score;
    livesEl.innerText = lives;
    levelEl.innerText = level;
}

function gameLoop() {
    if (isGameActive) {
        update();
        draw();
        animationId = requestAnimationFrame(gameLoop);
    }
}

window.addEventListener('keydown', e => {
    if (!isGameActive) return;
    if(["ArrowUp","ArrowDown","ArrowLeft","ArrowRight", "w", "a", "s", "d"].includes(e.key)) {
        e.preventDefault();
        if ((e.key === 'ArrowUp' || e.key === 'w') && frog.y > 0) frog.y -= grid;
        if ((e.key === 'ArrowDown' || e.key === 's') && frog.y < (rows - 1) * grid) frog.y += grid;
        if ((e.key === 'ArrowLeft' || e.key === 'a') && frog.x > 0) frog.x -= grid;
        if ((e.key === 'ArrowRight' || e.key === 'd') && frog.x < canvas.width - grid) frog.x += grid;
    }
});

/* ================= MENUS ================= */

function showMenu() {
    isGameActive = false;
    cancelAnimationFrame(animationId);
    closeOverlay();
    ctx.fillStyle = '#000'; ctx.fillRect(0,0,canvas.width, canvas.height);

    const overlay = document.createElement("div");
    overlay.className = "overlay";
    overlay.innerHTML = `
        <h1>🐸 Frogger Neon</h1>
        <button class="btn-arcade" onclick="startGame()">▶ INICIAR JORNADA</button>
        <p style="margin-top:20px;">Atravesse o tráfego infinito!</p>
        <p onclick="location.href='index.html'">Voltar ao Menu</p>
    `;
    gameWrapper.appendChild(overlay);
}

function levelComplete() {
    isGameActive = false;
    cancelAnimationFrame(animationId);
    score += 100 + (level * 50);
    level++;
    
    const overlay = document.createElement("div");
    overlay.className = "overlay";
    overlay.innerHTML = `
        <h1 style="color:#22c55e">NÍVEL COMPLETO!</h1>
        <h2 style="color:#fff">O tráfego vai aumentar...</h2>
        <button class="btn-arcade" onclick="startGame()">Próximo Nível ▶</button>
    `;
    gameWrapper.appendChild(overlay);
}

function gameOver() {
    isGameActive = false;
    cancelAnimationFrame(animationId);
    
    const overlay = document.createElement("div");
    overlay.className = "overlay";
    overlay.innerHTML = `
        <h1 style="color:#ef4444">FIM DE JOGO</h1>
        <h2>Score Final: ${score}</h2>
        <h2>Nível Alcançado: ${level}</h2>
        <button class="btn-arcade" onclick="restartGame()">Tentar Novamente ↺</button>
        <p onclick="showMenu()">Voltar ao Menu</p>
    `;
    gameWrapper.appendChild(overlay);
}

function closeOverlay() {
    const old = gameWrapper.querySelector(".overlay");
    if(old) old.remove();
}

function startGame() {
    closeOverlay();
    initLevel();
}

function restartGame() {
    level = 1;
    score = 0;
    lives = 3;
    startGame();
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