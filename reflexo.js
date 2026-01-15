const box = document.getElementById("reflexoBox");
const info = document.getElementById("reflexoInfo");
const statusDiv = document.getElementById("status");
const gameWrapper = document.getElementById("game-wrapper");
const btnFullscreen = document.getElementById("btnFullscreen");

/* ================= CONFIGURAÇÕES ================= */
const colors = [
  { name: "VERMELHO", value: "#ef4444", shadow: "0 0 50px #ef4444" },
  { name: "AZUL", value: "#3b82f6", shadow: "0 0 50px #3b82f6" },
  { name: "VERDE", value: "#22c55e", shadow: "0 0 50px #22c55e" },
  { name: "AMARELO", value: "#eab308", shadow: "0 0 50px #eab308" },
  { name: "ROXO", value: "#a855f7", shadow: "0 0 50px #a855f7" },
  { name: "LARANJA", value: "#f97316", shadow: "0 0 50px #f97316" }
];

let level = 1;
let targetColor = null;
let canHit = false;
let startTime = 0;
let interval = null;
let failTimeout = null;
let isGameActive = false;

/* ================= LÓGICA DO JOGO ================= */

function startLevel() {
    closeOverlay();
    canHit = false;
    isGameActive = true;
    
    statusDiv.innerText = `Fase ${level}`;
    resetBoxStyle();

    // Escolhe uma cor alvo
    targetColor = colors[Math.floor(Math.random() * colors.length)];
    info.innerHTML = `Prepare-se! Aperte ESPAÇO no: <strong style="color:${targetColor.value}">${targetColor.name}</strong>`;

    clearInterval(interval);
    clearTimeout(failTimeout);

    // Começa a trocar as cores
    interval = setInterval(changeColor, calculateSpeed());
    
    // Agenda quando a cor correta vai aparecer
    scheduleTarget();
}

function changeColor() {
    // Escolhe uma cor aleatória que NÃO seja a alvo (para evitar falso positivo antes da hora)
    let random;
    do {
        random = colors[Math.floor(Math.random() * colors.length)];
    } while (random.name === targetColor.name);

    applyColor(random);
    canHit = false; // Não pode bater nessas cores
}

function scheduleTarget() {
    // Tempo aleatório para a cor certa aparecer
    const delay = calculateAppearDelay();
    
    setTimeout(() => {
        if(!isGameActive) return;
        
        clearInterval(interval); // Para de trocar aleatoriamente
        applyColor(targetColor); // Mostra a cor certa
        
        canHit = true;
        startTime = Date.now();

        // Se demorar muito, perde
        failTimeout = setTimeout(() => {
            if(isGameActive) gameOver("🐢 Lento demais!");
        }, calculateMaxReaction());
        
    }, delay);
}

function applyColor(colorObj) {
    box.style.background = colorObj.value;
    box.style.boxShadow = colorObj.shadow; // Brilho neon
    box.style.transform = "scale(1.05)";
    setTimeout(() => box.style.transform = "scale(1)", 100);
}

function resetBoxStyle() {
    box.style.background = "#1e293b";
    box.style.boxShadow = "none";
}

function handleInput(e) {
    if (e.code !== "Space" || !isGameActive) return;
    e.preventDefault(); // Evita scroll

    if (!canHit) {
        // Clicou na cor errada ou antes da hora
        gameOver("❌ Cor errada ou cedo demais!");
        return;
    }

    // Sucesso!
    const reactionTime = Date.now() - startTime;
    levelComplete(reactionTime);
}

document.addEventListener("keydown", handleInput);

/* DIFICULDADE (Fica mais rápido a cada fase) */
function calculateSpeed() { return Math.max(100, 450 - level * 30); }
function calculateMaxReaction() { return Math.max(200, 700 - level * 40); }
function calculateAppearDelay() { return Math.max(500, 2000 + Math.random() * 1000); }

/* ================= SISTEMA DE MENUS ================= */
function getButtonHtml(text, id, onClickAction) {
    return `<button id="${id}" class="btn-arcade" onclick="${onClickAction}">${text}</button>`;
}

function showMenu() {
    closeOverlay();
    resetBoxStyle();
    info.innerText = "Teste seus reflexos";
    
    const overlay = document.createElement("div");
    overlay.className = "overlay";
    overlay.innerHTML = `
        <h1>⚡ Teste de Reflexo</h1>
        ${getButtonHtml("▶ JOGAR", "startBtn", "startGame()")}
        <p style="margin-top:20px; font-size:14px; color:#94a3b8;">Aperte <strong>ESPAÇO</strong> na cor certa</p>
        <p onclick="location.href='index.html'">Voltar ao Menu Principal</p>
    `;
    gameWrapper.appendChild(overlay);
}

function levelComplete(time) {
    isGameActive = false;
    clearTimeout(failTimeout);
    level++;
    
    const overlay = document.createElement("div");
    overlay.className = "overlay";
    overlay.innerHTML = `
        <h1 style="color:#22c55e">EXCELENTE!</h1>
        <h2 style="color:#fff; margin-bottom:10px;">Tempo: ${time} ms</h2>
        ${getButtonHtml("Próxima Fase ➡", "nextBtn", "startLevel()")}
    `;
    gameWrapper.appendChild(overlay);
    
    // Atalho de teclado para continuar
    const continueHandler = (e) => {
        if(e.code === "Space" && document.body.contains(overlay)) {
            document.removeEventListener("keydown", continueHandler);
            startLevel();
        }
    };
    document.addEventListener("keydown", continueHandler);
}

function gameOver(msg) {
    isGameActive = false;
    clearInterval(interval);
    clearTimeout(failTimeout);
    
    const overlay = document.createElement("div");
    overlay.className = "overlay";
    overlay.innerHTML = `
        <h1 style="color:#ef4444">FALHOU</h1>
        <p style="font-size:24px; color:#fff; margin-bottom:20px;">${msg}</p>
        <p>Chegou na Fase ${level}</p>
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
    level = 1;
    startLevel();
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