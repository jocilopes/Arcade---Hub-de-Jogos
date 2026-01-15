const board = document.getElementById("memoryBoard");
const statusDiv = document.getElementById("status");
const gameWrapper = document.getElementById("game-wrapper");
const btnFullscreen = document.getElementById("btnFullscreen");

/* ================= CONFIGURAÇÕES ================= */
let level = 1;
let moves = 0;
let firstCard = null;
let lock = false; // Bloqueia cliques enquanto verifica par
let matchedCount = 0;

const MAX_LEVEL = 10;
// Banco de emojis
const allEmojis = ["🍎","🍌","🍇","🍓","🍒","🥝","🍍","🍑","🥥","🍉","🍋","🍐","🥑","🌽","🥕","🥦"];

/* ================= LÓGICA DO TABULEIRO ================= */
function createBoard() {
  board.innerHTML = "";
  
  // Define quantos pares baseado na fase (mínimo 3, máximo todos os emojis)
  const numPairs = Math.min(2 + level, allEmojis.length); 
  
  // Pega os emojis e duplica
  let gameCards = allEmojis.slice(0, numPairs);
  gameCards = [...gameCards, ...gameCards];
  
  // Embaralha
  gameCards.sort(() => Math.random() - 0.5);

  // Define colunas do Grid dinamicamente (para ficar bonito)
  const cols = Math.ceil(Math.sqrt(gameCards.length));
  board.style.gridTemplateColumns = `repeat(${cols}, 80px)`; // 80px é o tamanho da carta no CSS

  // Cria as cartas no HTML
  gameCards.forEach(symbol => {
    const card = document.createElement("div");
    card.classList.add("memory-card");
    card.dataset.symbol = symbol; // Guarda o emoji num atributo de dados
    
    // O clique
    card.addEventListener("click", () => flipCard(card));
    
    board.appendChild(card);
  });
}

function flipCard(card) {
  // Impede virar se: bloqueado, já virada ou já encontrada
  if (lock || card.classList.contains("revealed") || card.classList.contains("matched")) return;

  // Vira a carta
  card.classList.add("revealed");

  if (!firstCard) {
    // É a primeira carta do par
    firstCard = card;
    return;
  }

  // É a segunda carta -> Verifica Par
  moves++;
  updateStatus();
  
  checkForMatch(card);
}

function checkForMatch(secondCard) {
  let isMatch = firstCard.dataset.symbol === secondCard.dataset.symbol;

  if (isMatch) {
    disableCards(secondCard);
  } else {
    unflipCards(secondCard);
  }
}

function disableCards(secondCard) {
  // Adiciona classe de sucesso
  firstCard.classList.add("matched");
  secondCard.classList.add("matched");
  
  matchedCount += 2;
  firstCard = null;

  // Verifica se acabou a fase
  if (matchedCount === board.children.length) {
    setTimeout(() => {
        showLevelComplete();
    }, 800);
  }
}

function unflipCards(secondCard) {
  lock = true; // Bloqueia o tabuleiro para não virar uma terceira carta

  setTimeout(() => {
    firstCard.classList.remove("revealed");
    secondCard.classList.remove("revealed");
    
    firstCard = null;
    lock = false; // Desbloqueia
  }, 1000);
}

function updateStatus() {
  statusDiv.innerText = `Fase ${level} | Movimentos: ${moves}`;
}

/* ================= SISTEMA DE MENUS (PADRÃO ARCADE) ================= */
function getButtonHtml(text, id, onClickAction) {
    return `<button id="${id}" class="btn-arcade" onclick="${onClickAction}">${text}</button>`;
}

function showMenu() {
    closeOverlay();
    const overlay = document.createElement("div");
    overlay.className = "overlay";
    overlay.innerHTML = `
        <h1>🧠 Jogo da Memória</h1>
        ${getButtonHtml("▶ JOGAR", "startBtn", "startGame()")}
        <p style="margin-top:20px; font-size:14px; color:#94a3b8;">Encontre os pares</p>
        <p onclick="location.href='index.html'">Voltar ao Menu Principal</p>
    `;
    gameWrapper.appendChild(overlay);
}

function showLevelComplete() {
    closeOverlay();
    const overlay = document.createElement("div");
    overlay.className = "overlay";

    let title = `Fase ${level} Concluída!`;
    let btnText = "Próxima Fase ➡";
    let action = "nextLevel()";

    if (level >= MAX_LEVEL) {
        title = "🎉 PARABÉNS! VOCÊ ZEROU!";
        btnText = "Jogar Novamente ↺";
        action = "startGame()"; // Volta pro inicio
    }

    overlay.innerHTML = `
        <h1 style="color:#4faaff">${title}</h1>
        <h3 style="color:#fff; margin-bottom:20px;">Movimentos: ${moves}</h3>
        ${getButtonHtml(btnText, "nextBtn", action)}
        <p onclick="showMenu()">Voltar ao Menu</p>
    `;
    gameWrapper.appendChild(overlay);
}

function closeOverlay() {
    const old = gameWrapper.querySelector(".overlay");
    if(old) old.remove();
}

/* ================= CONTROLES DE JOGO ================= */
function startGame() {
    level = 1;
    startLevel();
}

function nextLevel() {
    level++;
    startLevel();
}

function startLevel() {
    closeOverlay();
    moves = 0;
    matchedCount = 0;
    firstCard = null;
    lock = false;
    updateStatus();
    createBoard();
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