const canvas = document.getElementById("pingpongCanvas");
const ctx = canvas.getContext("2d");
const statusDiv = document.getElementById("status");
const gameWrapper = document.getElementById("game-wrapper");
const btnFullscreen = document.getElementById("btnFullscreen");

/* ================= CONFIG ================= */
let animationId;
let fase = 1;
let isGameOver = false;

const p1 = { x: 20, y: 200, w: 15, h: 100, color: "#22c55e", speed: 8 };
const p2 = { x: 765, y: 200, w: 15, h: 100, color: "#38bdf8", speed: 4 };
let ball = { x: 400, y: 250, r: 10, speed: 6, dx: 6, dy: 6, color: "#ffffff" };

/* ================= CONTROLES ================= */
const keys = { up: false, down: false };
document.addEventListener("keydown", (e) => {
  if (["ArrowUp", "w", "W"].includes(e.key)) keys.up = true;
  if (["ArrowDown", "s", "S"].includes(e.key)) keys.down = true;
});
document.addEventListener("keyup", (e) => {
  if (["ArrowUp", "w", "W"].includes(e.key)) keys.up = false;
  if (["ArrowDown", "s", "S"].includes(e.key)) keys.down = false;
});

/* ================= OVERLAYS ================= */
function getButtonHtml(text, id, onClickAction) {
    // Usa a mesma classe bonita do CSS
    return `<button id="${id}" class="btn-arcade" onclick="${onClickAction}">${text}</button>`;
}

function showMenu() {
  cancelAnimationFrame(animationId);
  closeOverlay();

  const overlay = document.createElement("div");
  overlay.className = "overlay";
  overlay.innerHTML = `
    <h1>🏓 Ping Pong</h1>
    ${getButtonHtml("▶ Jogador vs CPU", "startBtn", "startGame()")}
    <p style="margin-top:20px; font-size:14px; color:#94a3b8;">Use Setas ⬆⬇ ou W/S</p>
    <p onclick="location.href='index.html'">Voltar ao Menu Principal</p>
  `;
  gameWrapper.appendChild(overlay);
}

function showGameOver(text, isWin) {
  isGameOver = true;
  cancelAnimationFrame(animationId);
  closeOverlay();

  const overlay = document.createElement("div");
  overlay.className = "overlay";
  
  let btnText = isWin ? "Próxima Fase ➡" : "Tentar Novamente ↺";
  let titleColor = isWin ? "#22c55e" : "#ef4444";

  overlay.innerHTML = `
    <h1 style="color:${titleColor}">${text}</h1>
    ${getButtonHtml(btnText, "restartBtn", "")}
    <p onclick="showMenu()">Voltar ao Menu</p>
  `;
  
  gameWrapper.appendChild(overlay);

  document.getElementById("restartBtn").onclick = () => {
    if(!isWin) fase = 1;
    resetGame();
  };
}

function closeOverlay() {
  const old = gameWrapper.querySelector(".overlay");
  if(old) old.remove();
}

function startGame() { closeOverlay(); resetGame(); }

function resetGame() {
  isGameOver = false;
  closeOverlay();
  p1.y = 200; p2.y = 200; p2.speed = 4;
  updateStatus();
  resetBall();
  gameLoop();
}

/* ================= LÓGICA DO JOGO ================= */
function update() {
  if (isGameOver) return;
  
  // Movimento
  if (keys.up) p1.y -= p1.speed;
  if (keys.down) p1.y += p1.speed;

  let targetY = ball.y - p2.h / 2;
  let currentCpuSpeed = p2.speed + (fase * 0.5);
  if (p2.y < targetY) p2.y += currentCpuSpeed;
  if (p2.y > targetY) p2.y -= currentCpuSpeed;

  p1.y = Math.max(0, Math.min(canvas.height - p1.h, p1.y));
  p2.y = Math.max(0, Math.min(canvas.height - p2.h, p2.y));

  ball.x += ball.dx; ball.y += ball.dy;

  if (ball.y - ball.r < 0 || ball.y + ball.r > canvas.height) ball.dy *= -1;

  if (ball.x - ball.r < p1.x + p1.w && ball.y > p1.y && ball.y < p1.y + p1.h) {
    ball.dx = Math.abs(ball.dx * 1.05); ball.dy *= 1.05;
  }
  if (ball.x + ball.r > p2.x && ball.y > p2.y && ball.y < p2.y + p2.h) {
    ball.dx = -Math.abs(ball.dx * 1.05); ball.dy *= 1.05;
  }

  if (ball.x < 0) showGameOver("VOCÊ PERDEU!", false);
  if (ball.x > canvas.width) { fase++; resetBall(); updateStatus(); }
}

function resetBall() {
  ball.x = canvas.width / 2; ball.y = canvas.height / 2;
  ball.speed = 6 + (fase * 0.5);
  ball.dx = -ball.speed; ball.dy = Math.random() > 0.5 ? 5 : -5;
}

function updateStatus() { statusDiv.innerText = `Fase ${fase}`; }

function draw() {
  ctx.clearRect(0, 0, canvas.width, canvas.height);
  
  // Linha Central
  ctx.beginPath(); ctx.setLineDash([10, 15]); ctx.moveTo(canvas.width / 2, 0); ctx.lineTo(canvas.width / 2, canvas.height);
  ctx.strokeStyle = "rgba(255, 255, 255, 0.1)"; ctx.lineWidth = 4; ctx.stroke(); ctx.setLineDash([]);

  // Desenhos
  ctx.fillStyle = p1.color; ctx.shadowBlur = 15; ctx.shadowColor = p1.color; ctx.fillRect(p1.x, p1.y, p1.w, p1.h);
  ctx.fillStyle = p2.color; ctx.shadowBlur = 15; ctx.shadowColor = p2.color; ctx.fillRect(p2.x, p2.y, p2.w, p2.h);
  ctx.shadowBlur = 10; ctx.shadowColor = ball.color; ctx.fillStyle = ball.color;
  ctx.beginPath(); ctx.arc(ball.x, ball.y, ball.r, 0, Math.PI * 2); ctx.fill(); ctx.shadowBlur = 0;
}

function gameLoop() {
  if (!isGameOver) { update(); draw(); animationId = requestAnimationFrame(gameLoop); }
}

/* ================= TELA CHEIA INTELIGENTE ================= */
function toggleFullscreen() {
  if (!document.fullscreenElement) {
    gameWrapper.requestFullscreen().catch(err => alert(`Erro: ${err.message}`));
  } else {
    document.exitFullscreen();
  }
}

// Monitora mudança de tela para atualizar o botão
document.addEventListener("fullscreenchange", () => {
  if (document.fullscreenElement) {
    btnFullscreen.innerHTML = "❌ Sair";
  } else {
    btnFullscreen.innerHTML = "⛶ Tela Cheia";
  }
});

// Inicia
showMenu();
