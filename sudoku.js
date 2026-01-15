const gridElement = document.getElementById('sudoku-grid');
const timerElement = document.getElementById('timer');
const difficultyDisplay = document.getElementById('difficulty-display');
const gameWrapper = document.getElementById("game-wrapper");
const btnFullscreen = document.getElementById("btnFullscreen");

let solutionBoard = [];
let currentBoard = [];
let initialBoard = []; 
let timer;
let seconds = 0;
let isGameActive = false;
let selectedCell = null;
let currentDifficulty = 'easy';

// Base para embaralhar
const baseBoard = [
    [5, 3, 4, 6, 7, 8, 9, 1, 2],
    [6, 7, 2, 1, 9, 5, 3, 4, 8],
    [1, 9, 8, 3, 4, 2, 5, 6, 7],
    [8, 5, 9, 7, 6, 1, 4, 2, 3],
    [4, 2, 6, 8, 5, 3, 7, 9, 1],
    [7, 1, 3, 9, 2, 4, 8, 5, 6],
    [9, 6, 1, 5, 3, 7, 2, 8, 4],
    [2, 8, 7, 4, 1, 9, 6, 3, 5],
    [3, 4, 5, 2, 8, 6, 1, 7, 9]
];

/* ================= LÓGICA DO SUDOKU ================= */

function generateValidSolution() {
    let board = JSON.parse(JSON.stringify(baseBoard)); 

    for (let i = 0; i < 9; i += 3) {
        const group = [board[i], board[i+1], board[i+2]];
        shuffleArray(group);
        board[i] = group[0]; board[i+1] = group[1]; board[i+2] = group[2];
    }
    
    board = transposeMatrix(board);
     for (let i = 0; i < 9; i += 3) {
        const group = [board[i], board[i+1], board[i+2]];
        shuffleArray(group);
        board[i] = group[0]; board[i+1] = group[1]; board[i+2] = group[2];
    }
    board = transposeMatrix(board);

    return board;
}

function shuffleArray(array) {
    for (let i = array.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [array[i], array[j]] = [array[j], array[i]];
    }
}

function transposeMatrix(matrix) {
    return matrix[0].map((_, colIndex) => matrix.map(row => row[colIndex]));
}

function createPuzzle(difficulty) {
    solutionBoard = generateValidSolution();
    currentBoard = JSON.parse(JSON.stringify(solutionBoard));
    
    let cellsToRemove;
    switch(difficulty) {
        case 'easy': cellsToRemove = 30; break;
        case 'medium': cellsToRemove = 45; break;
        case 'hard': cellsToRemove = 55; break;
        default: cellsToRemove = 30;
    }
    
    let removed = 0;
    while (removed < cellsToRemove) {
        const row = Math.floor(Math.random() * 9);
        const col = Math.floor(Math.random() * 9);
        if (currentBoard[row][col] !== 0) {
            currentBoard[row][col] = 0;
            removed++;
        }
    }
    initialBoard = JSON.parse(JSON.stringify(currentBoard));
}

/* ================= INTERFACE ================= */

function renderGrid() {
    gridElement.innerHTML = '';
    for (let i = 0; i < 9; i++) {
        for (let j = 0; j < 9; j++) {
            const cell = document.createElement('div');
            cell.classList.add('cell');
            if ((i + 1) % 3 === 0 && i < 8) {
                cell.classList.add('row-border-bottom');
            }

            if (initialBoard[i][j] !== 0) {
                cell.textContent = initialBoard[i][j];
                cell.classList.add('fixed');
            } else {
                cell.dataset.row = i;
                cell.dataset.col = j;
                cell.addEventListener('click', selectCell);
                if(currentBoard[i][j] !== 0) {
                    cell.textContent = currentBoard[i][j];
                }
            }
            gridElement.appendChild(cell);
        }
    }
}

function selectCell(e) {
    if (!isGameActive) return;
    if (selectedCell) selectedCell.classList.remove('selected');
    
    selectedCell = e.target;
    selectedCell.classList.add('selected');
}

window.addEventListener('keydown', (e) => {
    if (!isGameActive || !selectedCell) return;

    const row = selectedCell.dataset.row;
    const col = selectedCell.dataset.col;
    
    // Números 1-9
    if (e.key >= '1' && e.key <= '9') {
        const num = parseInt(e.key);
        currentBoard[row][col] = num;
        selectedCell.textContent = num;
        
        // Remove marcação de erro ao digitar novo número
        selectedCell.classList.remove('error');
    } 
    // Apagar
    else if (e.key === 'Backspace' || e.key === 'Delete') {
        currentBoard[row][col] = 0;
        selectedCell.textContent = '';
        selectedCell.classList.remove('error');
    }
});

function startTimer() {
    stopTimer();
    seconds = 0;
    timerElement.textContent = "00:00";
    timer = setInterval(() => {
        seconds++;
        const mins = String(Math.floor(seconds / 60)).padStart(2, '0');
        const secs = String(seconds % 60).padStart(2, '0');
        timerElement.textContent = `${mins}:${secs}`;
    }, 1000);
}

function stopTimer() {
    clearInterval(timer);
}

// === NOVA LÓGICA DE VERIFICAÇÃO ===
function checkSolution() {
    if(!isGameActive) return;

    const cells = Array.from(gridElement.children);
    let errorsFound = 0;
    let isFull = true;

    // Varre todas as células
    for (let i = 0; i < 9; i++) {
        for (let j = 0; j < 9; j++) {
            // Ignora fixos (eles não têm dataset.row/col acessível diretamente ou são class='fixed')
            const cellIndex = i * 9 + j;
            const cell = cells[cellIndex];

            // Pula se for fixo
            if (cell.classList.contains('fixed')) continue;

            const val = currentBoard[i][j];
            
            // Verifica vazio
            if (val === 0) {
                isFull = false;
                continue;
            }

            // Verifica erro
            if (val !== solutionBoard[i][j]) {
                cell.classList.add('error'); // ADICIONA CLASSE DE ERRO VISUAL
                errorsFound++;
            } else {
                cell.classList.remove('error'); // Remove se corrigiu
            }
        }
    }

    if (!isFull && errorsFound === 0) {
        showOverlay("Incompleto", "Continue preenchendo!", "#fbbf24", true);
        return;
    }

    if (errorsFound > 0) {
        // Mostra quantos erros e destaca no grid
        showOverlay("Erros Encontrados", `Destacamos ${errorsFound} erro(s) em vermelho. Corrija-os!`, "#ef4444", true);
    } else {
        stopTimer();
        isGameActive = false;
        showWinOverlay();
    }
}

function resetBoard() {
    if(!isGameActive) return;
    currentBoard = JSON.parse(JSON.stringify(initialBoard));
    renderGrid();
    if(selectedCell) selectedCell.classList.remove('selected');
    selectedCell = null;
}

/* ================= MENUS ================= */
function showMenu() {
    stopTimer();
    isGameActive = false;
    closeOverlay();
    
    const overlay = document.createElement("div");
    overlay.className = "overlay";
    overlay.innerHTML = `
        <h1>🔢 Sudoku</h1>
        <h2>Selecione a Dificuldade:</h2>
        <div class="difficulty-select">
            <button class="btn-arcade" style="color: #22d3ee" onclick="initGame('easy')">Fácil</button>
            <button class="btn-arcade" style="color: #fbbf24" onclick="initGame('medium')">Médio</button>
            <button class="btn-arcade" style="color: #ef4444" onclick="initGame('hard')">Difícil</button>
        </div>
        <p onclick="location.href='index.html'">Voltar ao Menu Principal</p>
    `;
    gameWrapper.appendChild(overlay);
}

function initGame(difficulty) {
    closeOverlay();
    currentDifficulty = difficulty;
    const diffText = {easy: "Fácil", medium: "Médio", hard: "Difícil"};
    difficultyDisplay.textContent = `Dificuldade: ${diffText[difficulty]}`;
    
    createPuzzle(difficulty);
    renderGrid();
    startTimer();
    isGameActive = true;
    selectedCell = null;
}

function showWinOverlay() {
    const overlay = document.createElement("div");
    overlay.className = "overlay";
    overlay.innerHTML = `
        <h1 style="color:#22c55e">PARABÉNS!</h1>
        <h2>Você completou o Sudoku ${currentDifficulty}!</h2>
        <h2>Tempo: ${timerElement.textContent}</h2>
        <button class="btn-arcade" onclick="showMenu()">Novo Jogo</button>
    `;
    gameWrapper.appendChild(overlay);
}

function showOverlay(title, message, color, allowRetry = false) {
    const overlay = document.createElement("div");
    overlay.className = "overlay";
    let btnHtml = `<button class="btn-arcade" onclick="closeOverlay()">OK</button>`;
    if(allowRetry) {
         btnHtml = `<button class="btn-arcade" onclick="continueGame()">Continuar</button>`;
    }

    overlay.innerHTML = `
        <h1 style="color:${color}">${title}</h1>
        <h2 style="margin-bottom: 30px;">${message}</h2>
        ${btnHtml}
    `;
    gameWrapper.appendChild(overlay);
}

function closeOverlay() {
    const old = gameWrapper.querySelector(".overlay");
    if(old) old.remove();
}

function continueGame() {
    closeOverlay();
    isGameActive = true;
    // O timer continua rodando se não foi parado explicitamente antes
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