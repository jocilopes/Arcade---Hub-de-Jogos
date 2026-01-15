const canvas = document.getElementById('gameCanvas');
const ctx = canvas.getContext('2d');
const scoreEl = document.getElementById('scoreDisplay');
const levelEl = document.getElementById('levelDisplay');
const livesEl = document.getElementById('livesDisplay');
const gameWrapper = document.getElementById("game-wrapper");
const btnFullscreen = document.getElementById("btnFullscreen");

canvas.width = 600;
canvas.height = 600;

/* ================= PIXEL ART (SPRITES) ================= */
const PIXEL_SIZE = 4;

const SPRITE_PLAYER = [
    [0,0,0,0,1,0,0,0,0], [0,0,0,0,1,0,0,0,0], [0,0,0,0,2,0,0,0,0],
    [0,0,0,1,2,1,0,0,0], [0,0,1,1,2,1,1,0,0], [0,1,1,1,2,1,1,1,0],
    [1,1,0,1,1,1,0,1,1], [1,0,0,1,1,1,0,0,1], [1,0,0,1,0,1,0,0,1]
];

const SPRITE_ENEMY = [
    [0,0,1,0,0,0,1,0,0], [0,0,0,1,1,1,0,0,0], [0,0,1,1,1,1,1,0,0],
    [0,1,1,2,1,2,1,1,0], [1,1,1,1,1,1,1,1,1], [1,0,1,1,1,1,1,0,1],
    [1,0,1,0,0,0,1,0,1], [0,0,0,1,0,1,0,0,0]
];

// Novo Inimigo: Hunter (Formato de Drone/Triângulo Invertido)
const SPRITE_HUNTER = [
    [1,0,0,0,0,0,0,0,1], [1,1,0,0,2,0,0,1,1], [1,1,1,0,2,0,1,1,1],
    [0,1,1,1,2,1,1,1,0], [0,0,1,1,1,1,1,0,0], [0,0,0,1,1,1,0,0,0],
    [0,0,0,0,1,0,0,0,0], [0,0,0,0,2,0,0,0,0], [0,0,0,0,0,0,0,0,0]
];

function drawSprite(ctx, map, x, y, size, c1, c2) {
    for (let r = 0; r < map.length; r++) {
        for (let c = 0; c < map[r].length; c++) {
            if (map[r][c] === 1) { ctx.fillStyle = c1; ctx.fillRect(x + c*size, y + r*size, size, size); }
            else if (map[r][c] === 2) { ctx.fillStyle = c2; ctx.fillRect(x + c*size, y + r*size, size, size); }
        }
    }
}

/* ================= ESTADO DO JOGO ================= */
let animationId;
let isGameActive = false;
let score = 0;
let level = 1;
let playerLives = 3;

// Upgrade Stats
let fireRate = 500; 
let lastShotTime = 0;
let weaponLevel = 1; 
let speedLevel = 0;

// Entidades
let player = {
    x: canvas.width/2, y: 530, w: 9*PIXEL_SIZE, h: 9*PIXEL_SIZE,
    speed: 5, color1: "#3b82f6", color2: "#fbbf24"
};
let bullets = [];
let enemyBullets = [];
let enemies = [];
let enemySpeed = 1;
let enemyDirection = 1; 
let enemyShootChance = 0;

const keys = { ArrowLeft: false, ArrowRight: false, Space: false };

/* ================= LÓGICA DE NÍVEL E UPGRADES ================= */

function initLevel() {
    bullets = [];
    enemyBullets = [];
    enemies = [];
    
    // Balanceamento
    enemySpeed = 1.2 + (level * 0.15); 
    enemyShootChance = 0.0003 + (level * 0.0001); // Chance base baixa, pois agora a mira é letal
    
    // Limite de balas globais para não virar o caos
    const maxBulletsOnScreen = 4 + Math.floor(level * 1.5);

    // Criar Inimigos (Grid)
    const rows = Math.min(3 + Math.floor(level/2), 6); 
    const cols = 8;
    
    for(let i=0; i<cols; i++) {
        for(let j=0; j<rows; j++) {
            let type = 'grunt';
            let sprite = SPRITE_ENEMY;
            let c1 = "#ef4444"; // Vermelho Padrão
            let c2 = "#fbbf24";
            
            // Lógica de Tipos de Inimigo baseada na linha e nível
            if (level >= 2 && j === 0) {
                // Linha de cima vira HUNTERS (Teleguiados) a partir do nível 2
                type = 'hunter';
                sprite = SPRITE_HUNTER;
                c1 = "#22d3ee"; // Ciano Neon
                c2 = "#ffffff";
            } else if (level >= 1 && j % 2 !== 0) {
                // Linhas ímpares são SNIPERS (Mira direta)
                type = 'sniper';
                c1 = "#a855f7"; // Roxo Neon
            }

            enemies.push({
                x: 60 + i * 55,
                y: 50 + j * 45,
                w: 9*PIXEL_SIZE, h: 9*PIXEL_SIZE,
                alive: true,
                type: type,
                sprite: sprite,
                c1: c1, c2: c2,
                maxBullets: maxBulletsOnScreen 
            });
        }
    }
    
    updateHUD();
    isGameActive = true;
    loop();
}

function updateHUD() {
    scoreEl.innerText = `Score: ${score}`;
    levelEl.innerText = `Nível: ${level}`;
    livesEl.innerText = "❤️".repeat(Math.max(0, playerLives));
}

function playerShoot() {
    const now = Date.now();
    if (now - lastShotTime < fireRate) return;
    
    lastShotTime = now;
    
    if (weaponLevel === 1) {
        bullets.push({ x: player.x + player.w/2 - 2, y: player.y, w: 4, h: 10 });
    } else {
        bullets.push({ x: player.x, y: player.y, w: 4, h: 10 });
        bullets.push({ x: player.x + player.w - 4, y: player.y, w: 4, h: 10 });
    }
}

/* ================= LOOP DO JOGO ================= */
function update() {
    // Player
    if (keys.ArrowLeft && player.x > 0) player.x -= player.speed;
    if (keys.ArrowRight && player.x + player.w < canvas.width) player.x += player.speed;
    if (keys.Space) playerShoot();

    // === BALAS DO JOGADOR ===
    for (let i = bullets.length-1; i >= 0; i--) {
        let b = bullets[i];
        b.y -= 7;
        if (b.y < 0) bullets.splice(i, 1);
        
        enemies.forEach(e => {
            if (e.alive && b.x > e.x && b.x < e.x + e.w && b.y > e.y && b.y < e.y + e.h) {
                e.alive = false;
                bullets.splice(i, 1);
                score += 10;
                updateHUD();
            }
        });
    }

    // === MOVIMENTO INIMIGO ===
    let hitEdge = false;
    let bottomMost = 0;
    let activeEnemies = 0;

    enemies.forEach(e => {
        if (!e.alive) return;
        activeEnemies++;
        e.x += enemySpeed * enemyDirection;
        
        // --- IA DE TIRO ---
        // Verifica limite global de balas para não ficar impossível
        if (Math.random() < enemyShootChance && enemyBullets.length < e.maxBullets) {
            shootEnemyBullet(e);
        }

        if (e.x + e.w > canvas.width - 10 || e.x < 10) hitEdge = true;
        if (e.y + e.h > bottomMost) bottomMost = e.y + e.h;
    });

    if (hitEdge) {
        enemyDirection *= -1;
        enemies.forEach(e => { if(e.alive) e.y += 20; });
    }

    // === BALAS INIMIGAS (FÍSICA AVANÇADA) ===
    for (let i = enemyBullets.length-1; i >= 0; i--) {
        let b = enemyBullets[i];
        
        // Lógica Teleguiada (Hunter)
        if (b.homing) {
            // Calcula vetor até o jogador
            let dx = (player.x + player.w/2) - b.x;
            let dy = (player.y + player.h/2) - b.y;
            let distance = Math.sqrt(dx*dx + dy*dy);
            
            if (distance > 0) {
                // "Steering" (Curva): Ajusta a velocidade atual em direção ao jogador
                // 0.15 é a força da curva. Quanto maior, mais impossível de desviar.
                b.vx += (dx / distance) * 0.15; 
                b.vy += (dy / distance) * 0.15;
                
                // Normaliza para manter velocidade constante (não acelerar infinitamente)
                let speed = Math.sqrt(b.vx*b.vx + b.vy*b.vy);
                b.vx = (b.vx / speed) * 3.5; // Velocidade do míssil
                b.vy = (b.vy / speed) * 3.5;
            }
        }

        // Aplica velocidade
        b.x += b.vx;
        b.y += b.vy;

        // Remove se sair da tela
        if (b.y > canvas.height || b.x < 0 || b.x > canvas.width || b.y < 0) {
            enemyBullets.splice(i, 1);
            continue;
        }
        
        // Colisão com Jogador
        if (b.x > player.x + 4 && b.x < player.x + player.w - 4 &&
            b.y > player.y + 4 && b.y < player.y + player.h - 4) {
            
            enemyBullets.splice(i, 1);
            playerHit();
        }
    }

    if (activeEnemies === 0) {
        levelComplete();
        return;
    }
    if (bottomMost > player.y) {
        playerLives = 0;
        playerHit();
    }
}

// Função auxiliar para criar balas com base no tipo de inimigo
function shootEnemyBullet(enemy) {
    let startX = enemy.x + enemy.w/2;
    let startY = enemy.y + enemy.h;
    let vx = 0;
    let vy = 0;
    let isHoming = false;
    let color = "#ef4444"; // Vermelho padrão

    if (enemy.type === 'sniper') {
        // SNIPER: Calcula ângulo direto para o jogador agora (Tiro Reto Mirado)
        let angle = Math.atan2(player.y - startY, (player.x + player.w/2) - startX);
        let speed = 4;
        vx = Math.cos(angle) * speed;
        vy = Math.sin(angle) * speed;
        color = "#a855f7"; // Roxo
    } 
    else if (enemy.type === 'hunter') {
        // HUNTER: Míssil Teleguiado
        vx = 0; 
        vy = 2; // Começa devagar pra baixo
        isHoming = true;
        color = "#22d3ee"; // Ciano
    } 
    else {
        // GRUNT: Tiro reto pra baixo (clássico)
        vx = 0;
        vy = 4;
    }

    enemyBullets.push({ 
        x: startX, 
        y: startY, 
        vx: vx, 
        vy: vy, 
        w: isHoming ? 6 : 4, 
        h: isHoming ? 6 : 10,
        homing: isHoming,
        color: color
    });
}

function playerHit() {
    playerLives--;
    updateHUD();
    ctx.fillStyle = "rgba(255,0,0,0.5)";
    ctx.fillRect(0,0,canvas.width,canvas.height);

    if (playerLives <= 0) {
        gameOver();
    }
}

function draw() {
    ctx.clearRect(0, 0, canvas.width, canvas.height);

    drawSprite(ctx, SPRITE_PLAYER, player.x, player.y, PIXEL_SIZE, player.color1, player.color2);

    enemies.forEach(e => {
        if (e.alive) drawSprite(ctx, e.sprite, e.x, e.y, PIXEL_SIZE, e.c1, e.c2);
    });

    // Tiros Player
    ctx.shadowBlur = 10; ctx.shadowColor = "#facc15"; ctx.fillStyle = "#facc15";
    bullets.forEach(b => ctx.fillRect(b.x, b.y, b.w, b.h));
    
    // Tiros Inimigo
    enemyBullets.forEach(b => {
        ctx.shadowColor = b.color; 
        ctx.fillStyle = b.color;
        // Desenha míssil como um quadrado maior, tiros normais como retângulos
        ctx.fillRect(b.x, b.y, b.w, b.h);
    });
    
    ctx.shadowBlur = 0;
}

function loop() {
    if (isGameActive) {
        update();
        draw();
        animationId = requestAnimationFrame(loop);
    }
}

/* ================= MENUS ================= */
function showMenu() {
    isGameActive = false;
    cancelAnimationFrame(animationId);
    closeOverlay();
    ctx.clearRect(0,0,canvas.width,canvas.height);
    
    const overlay = document.createElement("div");
    overlay.className = "overlay";
    overlay.innerHTML = `
        <h1>👾 Combate Espacial</h1>
        <div style="text-align:left; font-size:14px; color:#ccc; margin-bottom:20px;">
            <p><span style="color:#ef4444">■</span> Grunt: Tiro Reto</p>
            <p><span style="color:#a855f7">■</span> Sniper: Tiro Mirado</p>
            <p><span style="color:#22d3ee">■</span> Hunter: Míssil Teleguiado</p>
        </div>
        <button class="btn-arcade" onclick="startGame()">▶ INICIAR MISSÃO</button>
        <p style="margin-top:20px;">Setas: Mover • Espaço: Atirar</p>
        <p onclick="location.href='index.html'">Voltar ao Menu</p>
    `;
    gameWrapper.appendChild(overlay);
}

function levelComplete() {
    isGameActive = false;
    cancelAnimationFrame(animationId);
    
    const overlay = document.createElement("div");
    overlay.className = "overlay";
    
    let doubleShotText = weaponLevel >= 2 ? "MÁXIMO ALCANÇADO" : "🔫 Tiro Duplo";
    let doubleShotAction = weaponLevel >= 2 ? "" : "applyUpgrade('double')";
    let doubleStyle = weaponLevel >= 2 ? "opacity:0.5; cursor:default;" : "";

    let speedText = speedLevel >= 5 ? "MÁXIMO ALCANÇADO" : "⚡ Tiro Rápido <span>+20%</span>";
    let speedAction = speedLevel >= 5 ? "" : "applyUpgrade('speed')";
    let speedStyle = speedLevel >= 5 ? "opacity:0.5; cursor:default;" : "";

    overlay.innerHTML = `
        <h1>VITÓRIA!</h1>
        <h2>Nível ${level} Concluído</h2>
        <p style="margin-bottom:20px; color:#fff;">Escolha uma melhoria:</p>
        
        <div class="upgrade-grid">
            <div class="upgrade-btn" style="${speedStyle}" onclick="${speedAction}">
                ${speedText}
            </div>
            <div class="upgrade-btn" style="${doubleStyle}" onclick="${doubleShotAction}">
                ${doubleShotText}
            </div>
            <div class="upgrade-btn" onclick="applyUpgrade('heal')">
                ❤️ Recuperar Vida <span>+1</span>
            </div>
        </div>
    `;
    gameWrapper.appendChild(overlay);
}

function applyUpgrade(type) {
    if (type === 'speed') {
        speedLevel++;
        fireRate = Math.max(100, fireRate - 80);
    }
    if (type === 'double') weaponLevel = 2;
    if (type === 'heal') playerLives = Math.min(3, playerLives + 1);
    
    level++;
    closeOverlay();
    initLevel();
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
    playerLives = 3;
    fireRate = 500;
    weaponLevel = 1;
    speedLevel = 0;
    closeOverlay();
    initLevel();
}

/* ================= CONTROLES ================= */
window.addEventListener('keydown', e => {
    if(["ArrowLeft","ArrowRight"," "].includes(e.key)) e.preventDefault();
    if(e.key in keys) keys[e.key] = true;
    if(e.code === "Space") keys.Space = true;
});
window.addEventListener('keyup', e => {
    if(e.key in keys) keys[e.key] = false;
    if(e.code === "Space") keys.Space = false;
});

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