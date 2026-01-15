const canvas = document.getElementById('pacmanCanvas');
const ctx = canvas.getContext('2d');
const scoreEl = document.getElementById('score');
const levelEl = document.getElementById('level');
const gameWrapper = document.getElementById("game-wrapper");
const btnFullscreen = document.getElementById("btnFullscreen");

const TILE = 20; // Tamanho do bloco
const COLS = 19;
const ROWS = 21;

// 1 = Parede, 0 = Pastilha, 9 = Vazio/Comido, 5 = Spawn Fantasma
const baseMap = [
    [1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1],
    [1,0,0,0,0,0,0,0,0,1,0,0,0,0,0,0,0,0,1],
    [1,0,1,1,0,1,1,1,0,1,0,1,1,1,0,1,1,0,1],
    [1,0,1,1,0,1,1,1,0,1,0,1,1,1,0,1,1,0,1],
    [1,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,1],
    [1,0,1,1,0,1,0,1,1,1,1,1,0,1,0,1,1,0,1],
    [1,0,0,0,0,1,0,0,0,1,0,0,0,1,0,0,0,0,1],
    [1,1,1,1,0,1,1,1,9,1,9,1,1,1,0,1,1,1,1],
    [1,1,1,1,0,1,9,9,9,5,9,9,9,1,0,1,1,1,1],
    [1,0,0,0,0,9,9,1,1,9,1,1,9,9,0,0,0,0,1], 
    [1,1,1,1,0,1,9,1,1,1,1,1,9,1,0,1,1,1,1],
    [1,1,1,1,0,1,9,9,9,9,9,9,9,1,0,1,1,1,1],
    [1,0,0,0,0,0,0,0,0,1,0,0,0,0,0,0,0,0,1],
    [1,0,1,1,0,1,1,1,0,1,0,1,1,1,0,1,1,0,1],
    [1,0,0,1,0,0,0,0,0,0,0,0,0,0,0,1,0,0,1],
    [1,1,0,1,0,1,0,1,1,1,1,1,0,1,0,1,0,1,1],
    [1,0,0,0,0,1,0,0,0,1,0,0,0,1,0,0,0,0,1],
    [1,0,1,1,1,1,1,1,0,1,0,1,1,1,1,1,1,0,1],
    [1,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,1],
    [1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1],
    [1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1] 
];

let map = [];
let score = 0;
let level = 1;
let animationId;
let isGameActive = false;
let totalDots = 0;
let dotsEaten = 0;

// Entidades
let player = { x: TILE, y: TILE, dirX: 0, dirY: 0, nextDirX: 0, nextDirY: 0, speed: 2 };
let ghosts = [];

/* ================= LÓGICA DE JOGO ================= */

function initLevel() {
    // Clona o mapa base
    map = baseMap.map(row => [...row]);
    
    // Configura Player
    player.x = TILE * 9; 
    player.y = TILE * 15;
    player.dirX = 0; player.dirY = 0;
    player.nextDirX = 0; player.nextDirY = 0;
    
    // CORREÇÃO DE VELOCIDADE:
    // A velocidade PRECISA ser um divisor de 20 (TILE size) para não bugar a colisão.
    // Divisores de 20: 1, 2, 2.5, 4, 5.
    let ghostSpeed = 2; // Padrão
    if (level >= 3) ghostSpeed = 2.5; // Mais rápido
    if (level >= 6) ghostSpeed = 4;   // Muito rápido

    // Configura Fantasmas
    ghosts = [
        { x: TILE*9, y: TILE*8, dirX: 1, dirY: 0, color: '#ef4444', speed: ghostSpeed }, // Vermelho
        { x: TILE*8, y: TILE*9, dirX: -1, dirY: 0, color: '#f472b6', speed: ghostSpeed }, // Rosa
        { x: TILE*10, y: TILE*9, dirX: 1, dirY: 0, color: '#22d3ee', speed: ghostSpeed }, // Azul
        { x: TILE*9, y: TILE*9, dirX: 0, dirY: -1, color: '#f97316', speed: ghostSpeed } // Laranja
    ];

    // Conta pastilhas
    totalDots = 0;
    dotsEaten = 0;
    for(let r=0; r<ROWS; r++) {
        for(let c=0; c<COLS; c++) {
            if(map[r][c] === 0) totalDots++;
        }
    }

    updateHUD();
    isGameActive = true;
    gameLoop();
}

function update() {
    if(!isGameActive) return;

    movePlayer();
    
    // Atualiza Fantasmas
    ghosts.forEach(g => moveGhost(g));

    // Colisão com Fantasmas
    ghosts.forEach(g => {
        const dist = Math.hypot(player.x - g.x, player.y - g.y);
        if(dist < TILE * 0.8) {
            gameOver();
        }
    });

    // Vitória do Nível
    if(dotsEaten >= totalDots) {
        levelUp();
    }
}

function movePlayer() {
    // Verifica se está alinhado ao grid para poder virar
    if (player.x % TILE === 0 && player.y % TILE === 0) {
        let col = Math.round(player.x / TILE);
        let row = Math.round(player.y / TILE);

        // Comer pastilha
        if (map[row][col] === 0) {
            map[row][col] = 9; 
            score += 10;
            dotsEaten++;
            updateHUD();
        }

        // Tentar virar (Buffer)
        if (player.nextDirX !== 0 || player.nextDirY !== 0) {
            if (map[row + player.nextDirY][col + player.nextDirX] !== 1) {
                player.dirX = player.nextDirX;
                player.dirY = player.nextDirY;
                player.nextDirX = 0;
                player.nextDirY = 0;
            }
        }

        // Colisão Parede
        if (map[row + player.dirY][col + player.dirX] === 1) {
            player.dirX = 0;
            player.dirY = 0;
        }
    }

    player.x += player.dirX * player.speed;
    player.y += player.dirY * player.speed;

    // Teletransporte
    if(player.x < -TILE) player.x = canvas.width;
    if(player.x > canvas.width) player.x = -TILE;
}

function moveGhost(g) {
    // Fantasma só toma decisão quando está EXATAMENTE no centro do bloco
    // Como usamos velocidades divisoras de 20 (2, 2.5, 4), isso sempre será verdadeiro em algum frame.
    // Usamos Math.abs para evitar erros de ponto flutuante muito pequenos.
    if (Math.abs(g.x % TILE) < 0.1 && Math.abs(g.y % TILE) < 0.1) {
        let col = Math.round(g.x / TILE);
        let row = Math.round(g.y / TILE);
        
        // Garante alinhamento perfeito
        g.x = col * TILE;
        g.y = row * TILE;

        let possibleDirs = [];
        const dirs = [{x:0, y:-1}, {x:0, y:1}, {x:-1, y:0}, {x:1, y:0}];

        for(let d of dirs) {
            // Evita voltar imediatamente para trás (deixa o movimento mais natural)
            if (d.x === -g.dirX && d.y === -g.dirY) continue; 
            
            // Verifica se o próximo bloco é parede
            let nextVal = 1;
            if(map[row+d.y] && map[row+d.y][col+d.x] !== undefined) {
                nextVal = map[row+d.y][col+d.x];
            }
            
            if(nextVal !== 1) {
                possibleDirs.push(d);
            }
        }

        if(possibleDirs.length > 0) {
            let choice = possibleDirs[Math.floor(Math.random() * possibleDirs.length)];
            g.dirX = choice.x;
            g.dirY = choice.y;
        } else {
            // Beco sem saída: única opção é voltar
            g.dirX = -g.dirX;
            g.dirY = -g.dirY;
        }
    }

    g.x += g.dirX * g.speed;
    g.y += g.dirY * g.speed;
    
    // Teletransporte
    if(g.x < -TILE) g.x = canvas.width;
    if(g.x > canvas.width) g.x = -TILE;
}

/* ================= DESENHO ================= */
function draw() {
    ctx.fillStyle = '#000';
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    for(let r=0; r<ROWS; r++) {
        for(let c=0; c<COLS; c++) {
            let x = c * TILE;
            let y = r * TILE;
            
            if(map[r][c] === 1) {
                ctx.strokeStyle = '#3b82f6';
                ctx.lineWidth = 2;
                ctx.shadowBlur = 5; ctx.shadowColor = '#3b82f6';
                ctx.strokeRect(x + 4, y + 4, TILE - 8, TILE - 8);
                ctx.shadowBlur = 0;
            } else if(map[r][c] === 0) {
                ctx.fillStyle = '#facc15';
                ctx.fillRect(x + 8, y + 8, 4, 4);
            }
        }
    }

    // Player
    ctx.fillStyle = '#facc15';
    ctx.shadowBlur = 10; ctx.shadowColor = '#facc15';
    ctx.beginPath();
    let mouth = (Math.sin(Date.now() / 100) + 1) * 0.2;
    let angle = 0;
    if(player.dirX === -1) angle = Math.PI;
    if(player.dirY === -1) angle = -Math.PI/2;
    if(player.dirY === 1) angle = Math.PI/2;

    ctx.arc(player.x + TILE/2, player.y + TILE/2, 8, angle + mouth, angle + 2*Math.PI - mouth);
    ctx.lineTo(player.x + TILE/2, player.y + TILE/2);
    ctx.fill();
    ctx.shadowBlur = 0;

    // Fantasmas
    ghosts.forEach(g => {
        ctx.fillStyle = g.color;
        ctx.shadowBlur = 10; ctx.shadowColor = g.color;
        let gx = g.x + 2; let gy = g.y + 2;
        ctx.beginPath();
        ctx.arc(gx + 8, gy + 7, 7, Math.PI, 0);
        ctx.lineTo(gx + 16, gy + 16);
        ctx.lineTo(gx, gy + 16);
        ctx.fill();
        ctx.shadowBlur = 0;
        ctx.fillStyle = '#fff';
        ctx.fillRect(gx + 4, gy + 6, 3, 3);
        ctx.fillRect(gx + 10, gy + 6, 3, 3);
    });
}

function updateHUD() {
    scoreEl.innerText = score;
    levelEl.innerText = level;
}

function gameLoop() {
    if(isGameActive) {
        update();
        draw();
        animationId = requestAnimationFrame(gameLoop);
    }
}

/* ================= CONTROLES ================= */
window.addEventListener('keydown', e => {
    if(["ArrowUp","ArrowDown","ArrowLeft","ArrowRight", "w", "a", "s", "d"].includes(e.key)) {
        e.preventDefault();
        if(e.key === 'ArrowUp' || e.key === 'w') { player.nextDirX = 0; player.nextDirY = -1; }
        if(e.key === 'ArrowDown' || e.key === 's') { player.nextDirX = 0; player.nextDirY = 1; }
        if(e.key === 'ArrowLeft' || e.key === 'a') { player.nextDirX = -1; player.nextDirY = 0; }
        if(e.key === 'ArrowRight' || e.key === 'd') { player.nextDirX = 1; player.nextDirY = 0; }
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
        <h1>🟡 Pac-Man</h1>
        <button class="btn-arcade" onclick="startGame()">▶ INICIAR</button>
        <p style="margin-top:20px;">Use as Setas ou WASD</p>
        <p onclick="location.href='index.html'">Voltar ao Menu</p>
    `;
    gameWrapper.appendChild(overlay);
}

function levelUp() {
    isGameActive = false;
    cancelAnimationFrame(animationId);
    level++;
    
    const overlay = document.createElement("div");
    overlay.className = "overlay";
    overlay.innerHTML = `
        <h1 style="color:#22c55e">NÍVEL ${level-1} COMPLETO!</h1>
        <h2 style="color:#fff">Prepare-se... Velocidade Aumentada!</h2>
        <button class="btn-arcade" onclick="nextLevelStart()">Continuar</button>
    `;
    gameWrapper.appendChild(overlay);
}

function gameOver() {
    isGameActive = false;
    cancelAnimationFrame(animationId);
    
    const overlay = document.createElement("div");
    overlay.className = "overlay";
    overlay.innerHTML = `
        <h1 style="color:#ef4444">GAME OVER</h1>
        <h2>Score Final: ${score}</h2>
        <h2>Nível Alcançado: ${level}</h2>
        <button class="btn-arcade" onclick="startGame()">Tentar Novamente ↺</button>
        <p onclick="showMenu()">Voltar ao Menu</p>
    `;
    gameWrapper.appendChild(overlay);
}

function closeOverlay() {
    const old = gameWrapper.querySelector(".overlay");
    if(old) old.remove();
}

function startGame() {
    level = 1;
    score = 0;
    closeOverlay();
    initLevel();
}

function nextLevelStart() {
    closeOverlay();
    initLevel();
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

showMenu();