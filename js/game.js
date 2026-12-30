// Supply Chain - Phase 1: Project Setup
// Basic HTML5 Canvas setup and main game loop

const canvas = document.getElementById("gameCanvas");
const ctx = canvas.getContext("2d");

// Main draw function
function draw() {
  // Clear the canvas
  ctx.clearRect(0, 0, canvas.width, canvas.height);

  // Simple welcome background for Phase 1
  ctx.fillStyle = "#dcfce7";
  ctx.fillRect(0, 0, canvas.width, canvas.height);

  ctx.fillStyle = "#1e293b";
  ctx.font = "bold 28px Segoe UI, sans-serif";
  ctx.textAlign = "center";
  ctx.fillText("Supply Chain - Canvas Ready!", canvas.width / 2, canvas.height / 2 - 10);

  ctx.font = "16px Segoe UI, sans-serif";
  ctx.fillStyle = "#475569";
  ctx.fillText("Phase 1: Project Setup Complete", canvas.width / 2, canvas.height / 2 + 25);
}

// Main game loop
function gameLoop() {
  draw();
  requestAnimationFrame(gameLoop);
}

// Start the game loop
gameLoop();
