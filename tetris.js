const canvas = document.getElementById('tetrisCanvas');
const ctx = canvas.getContext('2d');
const holdCtx = document.getElementById('holdCanvas').getContext('2d');
const nextCtx = document.getElementById('nextCanvas').getContext('2d');
const scoreEl = document.getElementById('score');
const linesEl = document.getElementById('lines');
const levelEl = document.getElementById('level');
const gameWrapper = document.getElementById("game-wrapper");

const ROWS = 20;
const COLS = 10;
const BLOCK_SIZE = 30;
const MINI_BLOCK_SIZE = 25;

// Definição das Peças (Tetrominos) e Cores Neon
const TETROMINOS = {
    'I': { shape: [[1, 1, 1, 1]], color: '#22d3ee' }, // Ciano
    'J': { shape: [[1, 0, 0], [1, 1, 1]], color: '#3b82f6' }, // Azul
    'L': { shape: [[0, 0, 1], [1, 1, 1]], color: '#f97316' }, // Laranja
    'O': { shape: [[1, 1], [1, 1]], color: '#fbbf24' }, // Amarelo
    'S': { shape: [[0, 1, 1], [1, 1, 0]], color: '#22c55e' }, // Verde
    'T': { shape: [[0, 1, 0], [1, 1, 1]], color: '#a855f7' }, // Roxo
    'Z': { shape: [[1, 1, 0], [0, 1, 1]], color: '#ef4444' }  // Vermelho
};

let grid = createGrid();
let pieceBag = [];
let currentPiece = null;
let nextPiece = null;
let holdPiece = null;
let canHold = true;

let score = 0;
let linesClearedTotal = 0;
let level = 1;
let dropInterval = 1000;
let lastTime = 0;
let dropCounter = 0;
let isGameOver = false;
let isPaused = false;
let animationId;

/* ================= FUNÇÕES PRINCIPAIS ================= */

function initGame() {
    grid = createGrid();
    pieceBag = [];
    holdPiece = null;
    canHold = true;
    score = 0;
    linesClearedTotal = 0;
    level = 1;
    dropInterval = 1000;
    isGameOver = false;
    isPaused = false;
    
    updateHUD();
    nextPiece = getNewPiece();
    spawnPiece();
    
    lastTime = performance.now();
    if (animationId) cancelAnimationFrame(animationId);
    gameLoop();
}

function gameLoop(time = 0) {
    if (isPaused || isGameOver) return;

    const deltaTime = time - lastTime;
    lastTime = time;
    dropCounter += deltaTime;

    if (dropCounter > dropInterval) {
        pieceDrop();
    }

    draw();
    animationId = requestAnimationFrame(gameLoop);
}

/* ================= LÓGICA DO JOGO ================= */

function createGrid() {
    return Array.from({ length: ROWS }, () => Array(COLS).fill(0));
}

// Sistema de "Bag" para peças aleatórias justas
function fillPieceBag() {
    const keys = Object.keys(TETROMINOS);
    // Adiciona duas de cada para um bag maior
    pieceBag = [...keys, ...keys].sort(() => Math.random() - 0.5);
}

function getNewPiece() {
    if (pieceBag.length === 0) fillPieceBag();
    const type = pieceBag.pop();
    const tetromino = TETROMINOS[type];
    return {
        shape: tetromino.shape,
        color: tetromino.color,
        type: type,
        // Centraliza a peça no topo
        x: Math.floor(COLS / 2) - Math.ceil(tetromino.shape[0].length / 2),
        y: 0
    };
}

function spawnPiece() {
    currentPiece = nextPiece;
    nextPiece = getNewPiece();
    canHold = true; // Reseta a habilidade de guardar

    // Game Over se a nova peça já colidir no spawn
    if (checkCollision(currentPiece.x, currentPiece.y, currentPiece.shape)) {
        isGameOver = true;
        showGameOverMenu();
    }
}

// Mecânica GUARDAR PEÇA (HOLD)
function holdCurrentPiece() {
    if (!canHold || isGameOver || isPaused) return;

    if (holdPiece === null) {
        // Se não tem peça guardada, guarda a atual e pega a próxima
        holdPiece = { ...currentPiece, x:0, y:0 }; // Reseta posição
        spawnPiece();
    } else {
        // Se já tem, troca a atual pela guardada
        const temp = { ...currentPiece, x:0, y:0 };
        currentPiece = { ...holdPiece, x: currentPiece.x, y: 0 }; // Traz a guardada pro topo
        holdPiece = temp;
    }
    
    canHold = false; // Impede guardar de novo até a peça travar
    drawMiniCanvas(holdCtx, holdPiece);
}

function checkCollision(x, y, shape) {
    for (let r = 0; r < shape.length; r++) {
        for (let c = 0; c < shape[r].length; c++) {
            if (shape[r][c] !== 0) {
                const newX = x + c;
                const newY = y + r;

                if (newX < 0 || newX >= COLS || newY >= ROWS) return true; // Paredes/Chão
                if (newY >= 0 && grid[newY][newX] !== 0) return true; // Outra peça
            }
        }
    }
    return false;
}

function rotatePiece() {
    const transposed = currentPiece.shape[0].map((_, c) => currentPiece.shape.map(r => r[c]));
    const rotated = transposed.map(row => row.reverse());
    
    // Wall kick simples: se rodar e bater, tenta empurrar pra dentro
    if (!checkCollision(currentPiece.x, currentPiece.y, rotated)) {
        currentPiece.shape = rotated;
    } else if (!checkCollision(currentPiece.x - 1, currentPiece.y, rotated)) {
        currentPiece.x -= 1;
        currentPiece.shape = rotated;
    } else if (!checkCollision(currentPiece.x + 1, currentPiece.y, rotated)) {
        currentPiece.x += 1;
        currentPiece.shape = rotated;
    }
}

function pieceDrop() {
    if (!checkCollision(currentPiece.x, currentPiece.y + 1, currentPiece.shape)) {
        currentPiece.y++;
        dropCounter = 0;
    } else {
        // Peça travou
        lockPiece();
    }
}

// Mecânica HARD DROP (Espaço) - Desce instantaneamente
function hardDrop() {
    if (isGameOver || isPaused) return;
    while (!checkCollision(currentPiece.x, currentPiece.y + 1, currentPiece.shape)) {
        currentPiece.y++;
        score += 2; // Pontos extras por hard drop
    }
    lockPiece();
    updateHUD();
    draw();
}

function lockPiece() {
    for (let r = 0; r < currentPiece.shape.length; r++) {
        for (let c = 0; c < currentPiece.shape[r].length; c++) {
            if (currentPiece.shape[r][c] !== 0) {
                // Fixa a cor no grid (se estiver dentro do tabuleiro)
                if(currentPiece.y + r >= 0) {
                    grid[currentPiece.y + r][currentPiece.x + c] = currentPiece.color;
                }
            }
        }
    }
    
    clearLines();
    spawnPiece();
}

function clearLines() {
    let linesCleared = 0;
    outer: for (let r = ROWS - 1; r >= 0; r--) {
        for (let c = 0; c < COLS; c++) {
            if (grid[r][c] === 0) continue outer;
        }
        // Linha cheia
        grid.splice(r, 1);
        grid.unshift(Array(COLS).fill(0));
        linesCleared++;
        r++; // Verifica a mesma linha de novo (pois tudo desceu)
    }

    if (linesCleared > 0) {
        // Sistema de Pontuação Clássico
        const pointValues = [0, 100, 300, 500, 800]; // 1, 2, 3, 4 linhas
        score += pointValues[linesCleared] * level;
        linesClearedTotal += linesCleared;
        
        // Subir de nível a cada 10 linhas
        level = Math.floor(linesClearedTotal / 10) + 1;
        // Aumenta velocidade (diminui intervalo)
        dropInterval = Math.max(100, 1000 - (level - 1) * 100); 
        
        updateHUD();
    }
}

/* ================= DESENHO E VISUAL ================= */

function draw() {
    // Limpa tela
    ctx.fillStyle = 'rgba(0, 0, 0, 0.8)';
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    // 1. Desenha o Grid (Blocos fixos)
    for (let r = 0; r < ROWS; r++) {
        for (let c = 0; c < COLS; c++) {
            if (grid[r][c]) {
                drawBlock(ctx, c * BLOCK_SIZE, r * BLOCK_SIZE, BLOCK_SIZE, grid[r][c]);
            }
        }
    }

    // 2. Desenha a "Peça Fantasma" (Onde vai cair)
    if (currentPiece) {
        let ghostY = currentPiece.y;
        while (!checkCollision(currentPiece.x, ghostY + 1, currentPiece.shape)) {
            ghostY++;
        }
        drawPiece(ctx, currentPiece.shape, currentPiece.x, ghostY, BLOCK_SIZE, currentPiece.color, true);
        
        // 3. Desenha a Peça Atual
        drawPiece(ctx, currentPiece.shape, currentPiece.x, currentPiece.y, BLOCK_SIZE, currentPiece.color);
    }

    // 4. Atualiza os mini-canvas
    drawMiniCanvas(nextCtx, nextPiece);
    drawMiniCanvas(holdCtx, holdPiece);
    
    // Desenha grid lines sutis
    drawGridLines();
}

function drawGridLines() {
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.05)';
    ctx.lineWidth = 1;
    for (let i = 1; i < COLS; i++) {
        ctx.beginPath(); ctx.moveTo(i * BLOCK_SIZE, 0); ctx.lineTo(i * BLOCK_SIZE, canvas.height); ctx.stroke();
    }
    for (let i = 1; i < ROWS; i++) {
        ctx.beginPath(); ctx.moveTo(0, i * BLOCK_SIZE); ctx.lineTo(canvas.width, i * BLOCK_SIZE); ctx.stroke();
    }
}

function drawPiece(context, shape, x, y, size, color, isGhost = false) {
    shape.forEach((row, r) => {
        row.forEach((value, c) => {
            if (value !== 0) {
                drawBlock(context, (x + c) * size, (y + r) * size, size, color, isGhost);
            }
        });
    });
}

function drawBlock(context, x, y, size, color, isGhost = false) {
    const padding = 2;
    
    if (isGhost) {
        // Estilo Fantasma (Apenas contorno brilhante)
        context.strokeStyle = color;
        context.lineWidth = 2;
        context.shadowBlur = 10;
        context.shadowColor = color;
        context.strokeRect(x + padding, y + padding, size - padding*2, size - padding*2);
        context.shadowBlur = 0;
        context.fillStyle = color + '33'; // Cor muito transparente
        context.fillRect(x + padding + 2, y + padding + 2, size - padding*4, size - padding*4);
    } else {
        // Estilo Sólido Neon
        context.fillStyle = color;
        context.shadowBlur = 15;
        context.shadowColor = color;
        // Bloco principal
        context.fillRect(x + padding, y + padding, size - padding*2, size - padding*2);
        
        // Brilho interno para efeito 3D arcade
        context.shadowBlur = 0;
        context.fillStyle = 'rgba(255, 255, 255, 0.3)';
        context.fillRect(x + padding, y + padding, size - padding*2, 4); // Topo
        context.fillRect(x + padding, y + padding, 4, size - padding*2); // Esquerda
    }
}

// Desenha nos canvas pequenos (Hold/Next)
function drawMiniCanvas(context, piece) {
    context.clearRect(0, 0, context.canvas.width, context.canvas.height);
    if (!piece) return;
    
    // Centraliza a peça no mini canvas
    const shapeSize = Math.max(piece.shape.length, piece.shape[0].length) * MINI_BLOCK_SIZE;
    const offsetX = (context.canvas.width - piece.shape[0].length * MINI_BLOCK_SIZE) / 2;
    const offsetY = (context.canvas.height - piece.shape.length * MINI_BLOCK_SIZE) / 2;

    piece.shape.forEach((row, r) => {
        row.forEach((value, c) => {
            if (value !== 0) {
                drawBlock(context, offsetX + c * MINI_BLOCK_SIZE, offsetY + r * MINI_BLOCK_SIZE, MINI_BLOCK_SIZE, piece.color);
            }
        });
    });
}

function updateHUD() {
    scoreEl.innerText = score;
    linesEl.innerText = linesClearedTotal;
    levelEl.innerText = level;
}

/* ================= CONTROLES ================= */
document.addEventListener('keydown', (e) => {
    if (isGameOver) return;
    
    // Pausa (Tecla P)
    if (e.code === 'KeyP') {
        togglePause();
        return;
    }
    
    if (isPaused) return;

    switch(e.code) {
        case 'ArrowLeft':
            if (!checkCollision(currentPiece.x - 1, currentPiece.y, currentPiece.shape)) currentPiece.x--;
            break;
        case 'ArrowRight':
            if (!checkCollision(currentPiece.x + 1, currentPiece.y, currentPiece.shape)) currentPiece.x++;
            break;
        case 'ArrowDown':
            pieceDrop(); // Soft drop
            score += 1; // Pontinho por acelerar
            updateHUD();
            break;
        case 'ArrowUp':
            rotatePiece();
            break;
        case 'Space': // HARD DROP (Substitui o pedido do Ctrl)
            hardDrop();
            break;
        case 'KeyC': // HOLD PIECE
            holdCurrentPiece();
            break;
    }
    draw(); // Redesenha imediatamente ao interagir
});

function togglePause() {
    isPaused = !isPaused;
    if (isPaused) {
        cancelAnimationFrame(animationId);
        showPauseMenu();
    } else {
        closeOverlay();
        lastTime = performance.now();
        gameLoop();
    }
}

/* ================= MENUS (OVERLAYS) ================= */
function showStartMenu() {
    closeOverlay();
    const overlay = document.createElement("div");
    overlay.className = "overlay";
    overlay.innerHTML = `
        <h1>TETRIS NEON</h1>
        <button class="btn-arcade" onclick="startGame()">▶ INICIAR JOGO</button>
        <div class="controls-info">
            <p>⬆️ Rodar | ⬅️➡️ Mover | ⬇️ Acelerar</p>
            <p>ESPAÇO: Queda Instantânea</p>
            <p>C: Guardar Peça | P: Pausar</p>
        </div>
        <p style="margin-top: 20px;" onclick="location.href='index.html'">Voltar ao Menu</p>
    `;
    gameWrapper.appendChild(overlay);
}

function showGameOverMenu() {
    const overlay = document.createElement("div");
    overlay.className = "overlay";
    overlay.innerHTML = `
        <h1 style="color:#ef4444">GAME OVER</h1>
        <h2>Score Final: ${score}</h2>
        <h2>Linhas: ${linesClearedTotal}</h2>
        <button class="btn-arcade" onclick="startGame()">Tentar Novamente ↺</button>
        <p onclick="showStartMenu()">Voltar ao Início</p>
    `;
    gameWrapper.appendChild(overlay);
}

function showPauseMenu() {
    const overlay = document.createElement("div");
    overlay.className = "overlay";
    overlay.innerHTML = `
        <h1>JOGO PAUSADO</h1>
        <button class="btn-arcade" onclick="togglePause()">▶ CONTINUAR</button>
        <p onclick="showStartMenu()">Sair do Jogo</p>
    `;
    gameWrapper.appendChild(overlay);
}

function closeOverlay() {
    const old = gameWrapper.querySelector(".overlay");
    if(old) old.remove();
}

function startGame() {
    closeOverlay();
    initGame();
}

// Inicialização
showStartMenu();
// Desenha os canvas vazios inicialmente
drawMiniCanvas(holdCtx, null);
drawMiniCanvas(nextCtx, null);
ctx.clearRect(0, 0, canvas.width, canvas.height);
drawGridLines();