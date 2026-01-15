const canvas = document.getElementById('typingCanvas');
const ctx = canvas.getContext('2d');
const scoreDiv = document.getElementById("scoreDisplay");
const livesDiv = document.getElementById("livesDisplay");
const gameWrapper = document.getElementById("game-wrapper");
const btnFullscreen = document.getElementById("btnFullscreen");
const keyboardContainer = document.getElementById("virtual-keyboard");

/* ================= CONFIGURAÇÕES ================= */
let animationId;
let score = 0;
let lives = 3;
let isGameOver = false;
let frameCount = 0;
let spawnRate = 120; 
let fallSpeedBase = 0.5;

// === LISTAS DE PALAVRAS ===
const wordsEasy = [
    "SOL", "LUZ", "MAR", "CÉU", "PÃO", "MÃE", "PÉ", "NÓ", "GATO", "CASA",
    "BOLA", "VIDA", "ARTE", "FOTO", "JOGO", "REDE", "CAFÉ", "TREM", "PATO", "MESA",
    "ANEL", "DADO", "FOGO", "GELO", "LUA", "MÃO", "RUA", "UVA", "ZERO", "SIM"
];

const wordsMedium = [
    "JARDIM", "ÁRVORE", "FÁCIL", "NUVEM", "TEMPO", "SONHO", "MUNDO", "PLANTA",
    "ESCOLA", "AMIGOS", "CIDADE", "VIAGEM", "MÚSICA", "FUTURO", "BONITO", "ALMOÇO",
    "QUARTO", "JANELA", "ESPELHO", "ÍNDIO", "ÓRGÃO", "POESIA", "OCEANO", "PLANETA",
    "ESTRELA", "RÁPIDO", "CÓDIGO", "SISTEMA", "VISUAL", "DIGITAL", "VENCER"
];

const wordsHard = [
    "HORIZONTE", "LIBERDADE", "FELICIDADE", "ESPERANÇA", "TECNOLOGIA", "VELOCIDADE",
    "SOCIEDADE", "PROFESSOR", "INTELIGENTE", "COMPUTADOR", "IMPORTANTE", "BRASILEIRO",
    "ELETRÔNICA", "RESISTÊNCIA", "CURIOSIDADE", "IMAGINAÇÃO", "TRANSPORTE", "CONSTRUÇÃO",
    "LITERATURA", "ANIVERSÁRIO", "BRINCADEIRA", "SENTIMENTO", "DESCOBERTA", "UNIVERSIDADE",
    "PROGRAMAÇÃO", "DESENVOLVER", "CIBERNÉTICA", "CONHECIMENTO", "EXPERIÊNCIA"
];

let activeWords = []; 
let targetWordIndex = -1; 

// Mapa de contagem de teclas
const keyCounts = {};

/* ================= TECLADO VIRTUAL ================= */
const keysLayout = [
    "QWERTYUIOP",
    "ASDFGHJKLÇ",
    "ZXCVBNM"
];

function initKeyboard() {
    keyboardContainer.innerHTML = "";
    
    keysLayout.forEach(row => {
        const rowDiv = document.createElement("div");
        rowDiv.className = "kb-row";
        
        for (let char of row) {
            // Inicializa contador
            if (!keyCounts[char]) keyCounts[char] = 0;

            const keyCap = document.createElement("div");
            keyCap.className = "key-cap";
            keyCap.id = `key-${char}`;
            keyCap.innerHTML = `
                ${char}
                <span class="key-count" id="count-${char}">0</span>
            `;
            rowDiv.appendChild(keyCap);
        }
        keyboardContainer.appendChild(rowDiv);
    });
}

function highlightKey(char) {
    // Normaliza (remove acentos para iluminar a tecla base)
    // Ex: Se digitar 'Á', ilumina 'A'
    const baseChar = char.normalize("NFD").replace(/[\u0300-\u036f]/g, "");
    
    // Atualiza contador se a tecla existir no layout visual
    if (document.getElementById(`key-${baseChar}`)) {
        keyCounts[baseChar]++;
        
        // Atualiza numero
        document.getElementById(`count-${baseChar}`).innerText = keyCounts[baseChar];
        
        // Efeito Visual
        const keyEl = document.getElementById(`key-${baseChar}`);
        keyEl.classList.add("active");
        setTimeout(() => keyEl.classList.remove("active"), 150);
    }
}

/* ================= LÓGICA DO JOGO ================= */

class FallingWord {
    constructor() {
        let currentList = wordsEasy;
        if (score >= 30) {
            currentList = Math.random() > 0.3 ? wordsHard : wordsMedium;
        } else if (score >= 10) {
            currentList = Math.random() > 0.3 ? wordsMedium : wordsEasy;
        }
        
        this.text = currentList[Math.floor(Math.random() * currentList.length)];
        const margin = this.text.length * 15; 
        this.x = Math.random() * (canvas.width - margin - 50) + 20;
        this.y = -40; 
        this.completedIndex = 0;
        let lengthFactor = this.text.length > 8 ? 0.8 : 1;
        this.speed = (fallSpeedBase + Math.random() * 0.5) * lengthFactor;
    }

    draw() {
        ctx.font = "bold 24px 'Manrope', sans-serif";
        const completedPart = this.text.substring(0, this.completedIndex);
        const remainingPart = this.text.substring(this.completedIndex);
        const completedWidth = ctx.measureText(completedPart).width;
        
        ctx.fillStyle = "#22c55e";
        ctx.shadowBlur = 15; ctx.shadowColor = "#22c55e";
        ctx.fillText(completedPart, this.x, this.y);

        if (targetWordIndex !== -1 && activeWords[targetWordIndex] === this) {
            ctx.fillStyle = "#4faaff"; 
            ctx.shadowColor = "#4faaff";
        } else {
            ctx.fillStyle = "#ffffff";
            ctx.shadowBlur = 0;
        }
        
        ctx.fillText(remainingPart, this.x + completedWidth, this.y);
        ctx.shadowBlur = 0; 
    }

    update() {
        this.y += this.speed;
    }
}

function spawnWord() {
    activeWords.push(new FallingWord());
}

function updateGame() {
    if (isGameOver) return;

    frameCount++;

    if (frameCount % spawnRate === 0) {
        spawnWord();
    }

    if (frameCount % 600 === 0) {
        if (spawnRate > 50) spawnRate -= 5; 
        if (fallSpeedBase < 2.5) fallSpeedBase += 0.2; 
    }

    for (let i = activeWords.length - 1; i >= 0; i--) {
        let word = activeWords[i];
        word.update();

        if (word.y > canvas.height) {
            lives--;
            updateStatus();
            if (i === targetWordIndex) targetWordIndex = -1;
            else if (i < targetWordIndex) targetWordIndex--; 
            activeWords.splice(i, 1);
            
            ctx.fillStyle = "rgba(239, 68, 68, 0.3)";
            ctx.fillRect(0, 0, canvas.width, canvas.height);

            if (lives <= 0) endGame();
        }
    }
}

function draw() {
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    activeWords.forEach(word => word.draw());
}

function updateStatus() {
    scoreDiv.innerText = `Score: ${score}`;
    livesDiv.innerText = "❤️".repeat(Math.max(0, lives));
}

function gameLoop() {
    if (!isGameOver) {
        updateGame();
        draw();
        animationId = requestAnimationFrame(gameLoop);
    }
}

/* ================= CONTROLES ================= */
window.addEventListener('keydown', (e) => {
    if (isGameOver) return;
    if (e.ctrlKey || e.altKey || e.metaKey) return;

    const key = e.key.toUpperCase();
    if (key.length !== 1) return;

    // ILUMINA O TECLADO
    highlightKey(key);

    if (targetWordIndex === -1) {
        let bestIndex = -1;
        let maxY = -100;

        for (let i = 0; i < activeWords.length; i++) {
            if (activeWords[i].text.charAt(0) === key) {
                if (activeWords[i].y > maxY) {
                    maxY = activeWords[i].y;
                    bestIndex = i;
                }
            }
        }

        if (bestIndex !== -1) {
            targetWordIndex = bestIndex;
            processKeyForTarget(key);
        }
    } else {
        processKeyForTarget(key);
    }
});

function processKeyForTarget(key) {
    if (targetWordIndex === -1) return;

    const word = activeWords[targetWordIndex];
    
    if (word.text.charAt(word.completedIndex) === key) {
        word.completedIndex++;
        
        if (word.completedIndex === word.text.length) {
            activeWords.splice(targetWordIndex, 1);
            targetWordIndex = -1;
            score++;
            updateStatus();
        }
    }
}


/* ================= MENUS ================= */
function getButtonHtml(text, id, onClickAction) {
    return `<button id="${id}" class="btn-arcade" onclick="${onClickAction}">${text}</button>`;
}

function showMenu() {
    cancelAnimationFrame(animationId);
    closeOverlay();
    
    ctx.clearRect(0, 0, canvas.width, canvas.height);

    const overlay = document.createElement("div");
    overlay.className = "overlay";
    overlay.innerHTML = `
        <h1>⌨️ Typing Master</h1>
        ${getButtonHtml("▶ JOGAR", "startBtn", "startGame()")}
        <p style="margin-top:20px; font-size:14px; color:#94a3b8;">
            Digite para destruir as palavras!
        </p>
        <p onclick="location.href='index.html'">Voltar ao Menu Principal</p>
    `;
    gameWrapper.appendChild(overlay);
}

function showGameOver() {
    isGameOver = true;
    cancelAnimationFrame(animationId);
    
    const overlay = document.createElement("div");
    overlay.className = "overlay";
    overlay.innerHTML = `
        <h1 style="color:#ef4444">GAME OVER</h1>
        <h2 style="color:#fff; margin-bottom:20px;">Score Final: ${score}</h2>
        ${getButtonHtml("Tentar Novamente ↺", "restartBtn", "startGame()")}
        <p onclick="showMenu()">Voltar ao Menu</p>
    `;
    gameWrapper.appendChild(overlay);
}

function endGame() { if(!isGameOver) showGameOver(); }

function closeOverlay() {
    const old = gameWrapper.querySelector(".overlay");
    if(old) old.remove();
}

function startGame() {
    closeOverlay();
    isGameOver = false;
    score = 0;
    lives = 3;
    frameCount = 0;
    spawnRate = 120;
    fallSpeedBase = 0.5;
    activeWords = [];
    targetWordIndex = -1;
    
    // Zera contadores visuais (mas mantem a contagem no objeto se quiser persistencia na sessão)
    // Para zerar tudo: for(let k in keyCounts) keyCounts[k] = 0; initKeyboard();
    
    updateStatus();
    gameLoop();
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

// Inicializa
initKeyboard();
showMenu();