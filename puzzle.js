const board = document.getElementById("board");
const statusDiv = document.getElementById("status");
const gameWrapper = document.getElementById("game-wrapper");
const btnFullscreen = document.getElementById("btnFullscreen");

/* ================= ESTADO DO JOGO ================= */
let tiles = [1, 2, 3, 4, 5, 6, 7, 8, null];
let moves = 0;
let isGameActive = false;

/* ================= LÓGICA DO PUZZLE ================= */
function createBoard() {
  board.innerHTML = "";

  tiles.forEach((tile, index) => {
    const div = document.createElement("div");
    div.classList.add("tile");

    if (tile === null) {
      div.classList.add("empty");
    } else {
      div.textContent = tile;
      // Só permite clique se o jogo estiver ativo
      div.addEventListener("click", () => {
        if(isGameActive) move(index);
      });
    }

    board.appendChild(div);
  });
}

function move(index) {
  const emptyIndex = tiles.indexOf(null);

  // Movimentos válidos: Cima, Baixo, Esquerda, Direita
  // Esquerda/Direita precisa checar quebra de linha
  const validMoves = [];
  
  if (index === emptyIndex - 1 && index % 3 !== 2) validMoves.push(index); // Esquerda
  if (index === emptyIndex + 1 && index % 3 !== 0) validMoves.push(index); // Direita
  if (index === emptyIndex - 3) validMoves.push(index); // Cima
  if (index === emptyIndex + 3) validMoves.push(index); // Baixo

  // Verifica se o índice clicado é um movimento válido para o espaço vazio
  const isValid = 
     (index === emptyIndex - 1 && emptyIndex % 3 !== 0) || // Clicou à esquerda do vazio
     (index === emptyIndex + 1 && emptyIndex % 3 !== 2) || // Clicou à direita do vazio
     (index === emptyIndex - 3) || // Clicou acima
     (index === emptyIndex + 3);   // Clicou abaixo

  if (isValid) {
    // Troca
    [tiles[index], tiles[emptyIndex]] = [tiles[emptyIndex], tiles[index]];
    moves++;
    updateStatus();
    createBoard(); // Redesenha

    if (isSolved()) {
      isGameActive = false;
      setTimeout(showWin, 300);
    }
  }
}

function isSolved() {
  // Verifica se está 1,2,3,4,5,6,7,8,null
  for (let i = 0; i < 8; i++) {
    if (tiles[i] !== i + 1) return false;
  }
  return true;
}

function shuffleBoard() {
  // Embaralha fazendo movimentos válidos aleatórios para garantir que seja resolvível
  // (Embaralhar array puro pode criar estados impossíveis)
  tiles = [1, 2, 3, 4, 5, 6, 7, 8, null];
  let shuffleMoves = 100;
  let emptyIdx = 8;

  for (let i = 0; i < shuffleMoves; i++) {
    const neighbors = [];
    if (emptyIdx % 3 !== 0) neighbors.push(emptyIdx - 1); // Esq
    if (emptyIdx % 3 !== 2) neighbors.push(emptyIdx + 1); // Dir
    if (emptyIdx >= 3) neighbors.push(emptyIdx - 3);      // Cima
    if (emptyIdx < 6) neighbors.push(emptyIdx + 3);       // Baixo

    const randomNeighbor = neighbors[Math.floor(Math.random() * neighbors.length)];
    [tiles[emptyIdx], tiles[randomNeighbor]] = [tiles[randomNeighbor], tiles[emptyIdx]];
    emptyIdx = randomNeighbor;
  }
  
  // Se por acaso embaralhar e já cair resolvido, embaralha de novo
  if (isSolved()) shuffleBoard();
}

function updateStatus() {
  statusDiv.innerText = `Movimentos: ${moves}`;
}

/* ================= MENUS E SISTEMA ================= */
function getButtonHtml(text, id, onClickAction) {
    return `<button id="${id}" class="btn-arcade" onclick="${onClickAction}">${text}</button>`;
}

function showMenu() {
    closeOverlay();
    // Gera o tabuleiro visualmente (parado) no fundo
    createBoard(); 
    
    const overlay = document.createElement("div");
    overlay.className = "overlay";
    overlay.innerHTML = `
        <h1>🧩 Puzzle</h1>
        ${getButtonHtml("▶ JOGAR", "startBtn", "startGame()")}
        <p style="margin-top:20px; font-size:14px; color:#94a3b8;">Organize os números de 1 a 8</p>
        <p onclick="location.href='index.html'">Voltar ao Menu Principal</p>
    `;
    gameWrapper.appendChild(overlay);
}

function showWin() {
    const overlay = document.createElement("div");
    overlay.className = "overlay";
    overlay.innerHTML = `
        <h1 style="color:#4faaff">RESOLVIDO!</h1>
        <h3 style="color:#fff; margin-bottom:20px;">Movimentos: ${moves}</h3>
        ${getButtonHtml("Jogar Novamente ↺", "restartBtn", "startGame()")}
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
    moves = 0;
    updateStatus();
    shuffleBoard();
    createBoard();
    isGameActive = true;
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