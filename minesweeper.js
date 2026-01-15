const gridElement = document.getElementById('minesweeper-grid');
const mineCountDisplay = document.getElementById('mine-count');
const timerDisplay = document.getElementById('timer');
const gameWrapper = document.getElementById("game-wrapper");
const btnFullscreen = document.getElementById("btnFullscreen");

let ROWS = 10;
let COLS = 10;
let MINES = 15;

let grid = [];
let mineLocations = [];
let flagsLeft;
let gameOver = false;
let firstClick = true;
let timer;
let seconds = 0;
let cellsRevealed = 0;

const difficulties = {
    easy: { rows: 9, cols: 9, mines: 10 },
    medium: { rows: 16, cols: 16, mines: 40 },
    hard: { rows: 16, cols: 30, mines: 99 }
};

function initGame(difficulty) {
    closeOverlay();
    const config = difficulties[difficulty];
    ROWS = config.rows;
    COLS = config.cols;
    MINES = config.mines;

    grid = [];
    mineLocations = [];
    gameOver = false;
    firstClick = true;
    seconds = 0;
    cellsRevealed = 0;
    flagsLeft = MINES;

    updateHUD();
    clearInterval(timer);
    timer = setInterval(updateTimer, 1000);

    createGridDisplay();
}

function createGridDisplay() {
    gridElement.innerHTML = '';
    gridElement.style.gridTemplateColumns = `repeat(${COLS}, 30px)`;

    for (let r = 0; r < ROWS; r++) {
        let row = [];
        for (let c = 0; c < COLS; c++) {
            const cell = document.createElement('div');
            cell.classList.add('cell', 'covered');
            cell.dataset.row = r;
            cell.dataset.col = c;
            
            cell.addEventListener('click', (e) => handleClick(r, c, e.target));
            cell.addEventListener('contextmenu', (e) => handleRightClick(r, c, e));
            
            gridElement.appendChild(cell);
            row.push({
                element: cell,
                isMine: false,
                isRevealed: false,
                isFlagged: false,
                neighborMines: 0
            });
        }
        grid.push(row);
    }
}

function placeMines(safeRow, safeCol) {
    let minesPlaced = 0;
    while (minesPlaced < MINES) {
        const r = Math.floor(Math.random() * ROWS);
        const c = Math.floor(Math.random() * COLS);

        if (!grid[r][c].isMine && (r !== safeRow || c !== safeCol)) {
            grid[r][c].isMine = true;
            mineLocations.push({r, c});
            minesPlaced++;
        }
    }
    calculateNeighbors();
}

function calculateNeighbors() {
    for (let r = 0; r < ROWS; r++) {
        for (let c = 0; c < COLS; c++) {
            if (grid[r][c].isMine) continue;
            let count = 0;
            for (let i = -1; i <= 1; i++) {
                for (let j = -1; j <= 1; j++) {
                    const nr = r + i;
                    const nc = c + j;
                    if (nr >= 0 && nr < ROWS && nc >= 0 && nc < COLS && grid[nr][nc].isMine) {
                        count++;
                    }
                }
            }
            grid[r][c].neighborMines = count;
        }
    }
}

function handleClick(r, c, element) {
    if (gameOver || grid[r][c].isFlagged || grid[r][c].isRevealed) return;

    if (firstClick) {
        firstClick = false;
        placeMines(r, c);
    }

    if (grid[r][c].isMine) {
        gameOverLose(r, c);
    } else {
        revealCell(r, c);
        checkVictory();
    }
}

function handleRightClick(r, c, e) {
    e.preventDefault();
    if (gameOver || grid[r][c].isRevealed) return;

    const cellData = grid[r][c];
    if (cellData.isFlagged) {
        cellData.isFlagged = false;
        cellData.element.classList.remove('flagged');
        cellData.element.textContent = '';
        flagsLeft++;
    } else {
        if (flagsLeft > 0) {
            cellData.isFlagged = true;
            cellData.element.classList.add('flagged');
            cellData.element.textContent = '🚩';
            flagsLeft--;
        }
    }
    updateHUD();
}

function revealCell(r, c) {
    if (r < 0 || r >= ROWS || c < 0 || c >= COLS || grid[r][c].isRevealed || grid[r][c].isFlagged) return;

    const cellData = grid[r][c];
    cellData.isRevealed = true;
    cellsRevealed++;
    cellData.element.classList.remove('covered');
    cellData.element.classList.add('revealed');

    if (cellData.neighborMines > 0) {
        cellData.element.textContent = cellData.neighborMines;
        cellData.element.classList.add(`num-${cellData.neighborMines}`);
    } else {
        for (let i = -1; i <= 1; i++) {
            for (let j = -1; j <= 1; j++) {
                revealCell(r + i, c + j);
            }
        }
    }
}

function checkVictory() {
    const totalSafeCells = (ROWS * COLS) - MINES;
    if (cellsRevealed === totalSafeCells) {
        gameOverWin();
    }
}

function gameOverLose(clickedR, clickedC) {
    gameOver = true;
    clearInterval(timer);
    
    grid.forEach(row => {
        row.forEach(cellData => {
            if (cellData.isMine && !cellData.isFlagged) {
                cellData.element.classList.remove('covered');
                cellData.element.classList.add('mine');
                cellData.element.textContent = '💣';
            } else if (!cellData.isMine && cellData.isFlagged) {
                cellData.element.classList.add('wrong-flag');
            }
        });
    });

    grid[clickedR][clickedC].element.style.transform = "scale(1.2)";
    setTimeout(showGameOverOverlay, 1500);
}

function gameOverWin() {
    gameOver = true;
    clearInterval(timer);
    mineLocations.forEach(loc => {
        if (!grid[loc.r][loc.c].isFlagged) {
             grid[loc.r][loc.c].element.classList.remove('covered');
             grid[loc.r][loc.c].element.classList.add('flagged');
             grid[loc.r][loc.c].element.textContent = '🚩';
        }
    });
    flagsLeft = 0;
    updateHUD();
    setTimeout(showVictoryOverlay, 1000);
}

function updateTimer() {
    seconds++;
    timerDisplay.textContent = seconds;
}

function updateHUD() {
    mineCountDisplay.textContent = flagsLeft;
}

/* --- FUNÇÃO CORRIGIDA PARA ALINHAMENTO --- */
function showMenu() {
    clearInterval(timer);
    closeOverlay();
    gridElement.innerHTML = '';

    const overlay = document.createElement("div");
    overlay.className = "overlay";
    // Título separado para o CSS alinhar corretamente
    overlay.innerHTML = `
        <h1>
            <span style="font-size: 4rem;">💣</span>
            <div>CAMPO MINADO</div>
        </h1>
        <h2>Selecione a Dificuldade:</h2>
        <div class="difficulty-buttons">
            <button class="btn-arcade" style="color: #22c55e" onclick="initGame('easy')">Fácil (9x9)</button>
            <button class="btn-arcade" style="color: #facc15" onclick="initGame('medium')">Médio (16x16)</button>
            <button class="btn-arcade" style="color: #ef4444" onclick="initGame('hard')">Difícil (30x16)</button>
        </div>
        <p onclick="location.href='index.html'">Voltar ao Menu Principal</p>
    `;
    gameWrapper.appendChild(overlay);
}

function showGameOverOverlay() {
    const overlay = document.createElement("div");
    overlay.className = "overlay";
    overlay.innerHTML = `
        <h1 style="color:#ef4444">KABOOM!</h1>
        <h2>Você explodiu!</h2>
        <button class="btn-arcade" onclick="showMenu()">Tentar Novamente ↺</button>
    `;
    gameWrapper.appendChild(overlay);
}

function showVictoryOverlay() {
    const overlay = document.createElement("div");
    overlay.className = "overlay";
    overlay.innerHTML = `
        <h1 style="color:#22c55e">VITÓRIA!</h1>
        <h2>Campo limpo em ${seconds} segundos!</h2>
        <button class="btn-arcade" onclick="showMenu()">Jogar Novamente</button>
    `;
    gameWrapper.appendChild(overlay);
}

function closeOverlay() {
    const old = gameWrapper.querySelector(".overlay");
    if(old) old.remove();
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

// Inicia
showMenu();