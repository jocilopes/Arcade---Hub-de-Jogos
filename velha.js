const board = document.getElementById("board");
const gameStatus = document.getElementById("status"); // Renomeado para evitar conflito

let current = "X";
let cells = Array(9).fill("");
let fase = 1;
let gameOver = false;
let modo = null; // "solo" ou "amigo"

const wins = [
  [0,1,2],[3,4,5],[6,7,8],
  [0,3,6],[1,4,7],[2,5,8],
  [0,4,8],[2,4,6]
];

// ---------- MENU DE MODO ----------
function showMenu() {
  const oldOverlay = document.querySelector(".overlay");
  if(oldOverlay) oldOverlay.remove();

  const overlay = document.createElement("div");
  overlay.className = "overlay";
  overlay.innerHTML = `
    <h1>Jogo da Velha</h1>
    <button onclick="startSolo()">🧠 Jogar com CPU</button>
    <button onclick="startAmigo()">👥 Jogar com Amigo</button>
  `;
  document.body.appendChild(overlay);
}

// ---------- INICIAR MODOS ----------
function startSolo() {
  modo = "solo";
  fase = 1;
  closeOverlay();
  reset();
}

function startAmigo() {
  modo = "amigo";
  closeOverlay();
  reset();
}

function closeOverlay() {
  const overlay = document.querySelector(".overlay");
  if (overlay) overlay.remove();
}

// ---------- DESENHAR TABULEIRO ----------
function draw() {
  board.innerHTML = "";
  cells.forEach((v, i) => {
    const div = document.createElement("div");
    div.className = "cell";
    div.innerText = v;
    
    // Cores
    if(v === "X") div.style.color = "#38bdf8"; 
    if(v === "O") div.style.color = "#fbbf24"; 
    
    div.onclick = () => play(i);
    board.appendChild(div);
  });
}

// ---------- JOGADA ----------
function play(i) {
  if (cells[i] || gameOver) return;
  if (modo === "solo" && current !== "X") return;

  cells[i] = current;
  draw();

  // Verifica Vitória
  if (checkWin(current)) {
    if (modo === "solo" && current === "X") {
      setTimeout(() => showOverlay(`Fase ${fase} Concluída!`, true), 200);
    } else {
      // Modo Amigo ou CPU venceu
      setTimeout(() => showOverlay(`Jogador ${current} Venceu!`, true), 200);
    }
    return;
  }

  // Verifica Empate
  if (isDraw()) {
    setTimeout(() => showOverlay("Empate!", false), 200);
    return;
  }

  // Troca turno
  current = current === "X" ? "O" : "X";
  updateStatus();

  // Jogada da CPU
  if (modo === "solo" && current === "O") {
    setTimeout(cpuPlay, 600);
  }
}

// ---------- IA (Computador) ----------
function cpuPlay() {
  if (gameOver || modo !== "solo") return;

  let move;
  // Dificuldade progressiva
  if (fase >= 3) {
    move = tryWin("O") ?? tryWin("X") ?? randomMove();
  } else {
    move = randomMove();
  }

  if(move === undefined || move === null) return;

  cells[move] = "O";
  draw();

  if (checkWin("O")) {
    setTimeout(() => showOverlay("Game Over", false), 200);
    return;
  }

  if (isDraw()) {
    setTimeout(() => showOverlay("Empate!", false), 200);
    return;
  }

  current = "X";
  updateStatus();
}

// ---------- FUNÇÕES AUXILIARES IA ----------
function randomMove() {
  const free = cells.map((v,i) => v === "" ? i : null).filter(v => v !== null);
  if(free.length === 0) return null;
  return free[Math.floor(Math.random() * free.length)];
}

function tryWin(player) {
  for (let combo of wins) {
    const [a,b,c] = combo;
    const line = [cells[a], cells[b], cells[c]];
    if (line.filter(v => v === player).length === 2 && line.includes("")) {
      return combo[line.indexOf("")];
    }
  }
  return null;
}

// ---------- VERIFICAÇÕES ----------
function checkWin(player) {
  return wins.some(w => w.every(i => cells[i] === player));
}

function isDraw() {
  return cells.every(c => c !== "");
}

// ---------- OVERLAY FINAL (CORRIGIDO) ----------
function showOverlay(text, isWin) {
  gameOver = true;

  const overlay = document.createElement("div");
  overlay.className = "overlay";
  
  // Definição do texto do botão
  let btnText = "Tentar Novamente ↺";
  
  if (modo === "amigo") {
    btnText = "Jogar Novamente ↺";
  } else if (modo === "solo" && isWin) {
    btnText = "Próxima Fase ➡";
  }

  overlay.innerHTML = `
    <h1>${text}</h1>
    <button id="restartBtn">${btnText}</button>
    <p id="menuLink" style="margin-top:15px; cursor:pointer; text-decoration:underline;">Voltar ao Menu</p>
  `;

  document.body.appendChild(overlay);

  // Ação do Botão Principal (Jogar/Próxima Fase)
  document.getElementById("restartBtn").onclick = () => {
    overlay.remove();
    
    if (modo === "solo") {
      if (isWin) {
        fase++; // Avança fase se ganhou no solo
      } else {
        fase = 1; // Reseta fase se perdeu no solo
      }
    }
    // Se for modo "amigo", ele ignora o if acima e só roda o reset()
    reset();
  };

  // Ação do Botão Voltar ao Menu
  document.getElementById("menuLink").onclick = () => {
    overlay.remove();
    showMenu();
  };
}

// ---------- RESET ----------
function reset() {
  cells = Array(9).fill("");
  current = "X";
  gameOver = false;
  updateStatus();
  draw();
}

function updateStatus() {
  if (modo === "solo") {
    gameStatus.innerText = `Fase ${fase} – Sua vez`;
  } else {
    gameStatus.innerText = `Vez do Jogador ${current}`;
  }
}

// ---------- INÍCIO ----------
showMenu();