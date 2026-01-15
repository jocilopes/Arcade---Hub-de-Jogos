const statusDiv = document.getElementById("status");
const gameWrapper = document.getElementById("game-wrapper");
const btnFullscreen = document.getElementById("btnFullscreen");
const pads = document.querySelectorAll('.pad');

/* ================= CONFIGURAÇÕES ================= */
let gameSeq = [];
let userSeq = [];
let level = 0;
let isGameActive = false;
let isCPUTurn = false; // Impede clique do jogador enquanto a CPU mostra a cor

/* ================= LÓGICA DO JOGO ================= */

function nextLevel() {
    userSeq = [];
    level++;
    statusDiv.innerText = `Nível ${level}`;
    
    // Escolhe cor aleatória (0 a 3)
    const randomIdx = Math.floor(Math.random() * 4);
    gameSeq.push(randomIdx);
    
    // Toca a sequência
    playSequence();
}

function playSequence() {
    isCPUTurn = true; // Bloqueia jogador
    let i = 0;
    
    const interval = setInterval(() => {
        flash(gameSeq[i]);
        i++;
        if (i >= gameSeq.length) {
            clearInterval(interval);
            isCPUTurn = false; // Libera jogador
        }
    }, 800); // Velocidade entre as cores
}

function flash(idx) {
    const pad = document.getElementById(idx);
    pad.classList.add('active');
    setTimeout(() => pad.classList.remove('active'), 400);
}

// Interação do Jogador
pads.forEach(pad => {
    pad.addEventListener('click', (e) => {
        if (!isGameActive || isCPUTurn) return; // Ignora se não começou ou se é vez da CPU
        
        const id = parseInt(e.target.id);
        flash(id); // Flash visual do clique
        userSeq.push(id);
        
        check(userSeq.length - 1);
    });
});

function check(currentIdx) {
    if (userSeq[currentIdx] === gameSeq[currentIdx]) {
        // Acertou a cor atual
        if (userSeq.length === gameSeq.length) {
            // Terminou a sequência, vai pro próximo nível
            setTimeout(nextLevel, 1000);
        }
    } else {
        // Errou
        showGameOver();
    }
}

/* ================= SISTEMA DE MENUS ================= */
function getButtonHtml(text, id, onClickAction) {
    return `<button id="${id}" class="btn-arcade" onclick="${onClickAction}">${text}</button>`;
}

function showMenu() {
    isGameActive = false;
    closeOverlay();
    
    const overlay = document.createElement("div");
    overlay.className = "overlay";
    overlay.innerHTML = `
        <h1>🧠 Simon Says</h1>
        ${getButtonHtml("▶ JOGAR", "startBtn", "startGame()")}
        <p style="margin-top:20px; font-size:14px; color:#94a3b8;">
            Repita a sequência de cores
        </p>
        <p onclick="location.href='index.html'">Voltar ao Menu Principal</p>
    `;
    gameWrapper.appendChild(overlay);
}

function showGameOver() {
    isGameActive = false;
    
    const overlay = document.createElement("div");
    overlay.className = "overlay";
    overlay.innerHTML = `
        <h1 style="color:#ef4444">GAME OVER</h1>
        <h2 style="color:#fff; margin-bottom:20px;">Você chegou no Nível ${level}</h2>
        ${getButtonHtml("Tentar Novamente ↺", "restartBtn", "startGame()")}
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
    isGameActive = true;
    level = 0;
    gameSeq = [];
    userSeq = [];
    nextLevel();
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