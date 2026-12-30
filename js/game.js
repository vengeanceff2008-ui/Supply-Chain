// Supply Chain - Phase 2: Game Background
// Colorful 2D factory environment with roads, factory spaces, and warehouse spaces

const canvas = document.getElementById("gameCanvas");
const ctx = canvas.getContext("2d");

// Draw the 2D background environment
function drawBackground() {
  // Base grass / ground
  ctx.fillStyle = "#bbf7d0";
  ctx.fillRect(0, 0, canvas.width, canvas.height);

  // Subtle grid pattern for a clean strategy-game look
  ctx.strokeStyle = "rgba(22, 163, 74, 0.12)";
  ctx.lineWidth = 1;
  for (let x = 0; x < canvas.width; x += 40) {
    ctx.beginPath();
    ctx.moveTo(x, 0);
    ctx.lineTo(x, canvas.height);
    ctx.stroke();
  }
  for (let y = 0; y < canvas.height; y += 40) {
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(canvas.width, y);
    ctx.stroke();
  }

  // Draw horizontal roads connecting zones
  drawRoad(110, 175, 740, 46);
  drawRoad(110, 365, 740, 46);

  // Draw vertical connecting road in the middle
  drawRoad(457, 175, 46, 236);

  // Draw Factory Zone (Left)
  drawZonePad(60, 100, 180, 380, "#fef3c7", "#d97706", "FACTORY ZONE");

  // Draw Warehouse Zone (Center)
  drawZonePad(390, 100, 180, 380, "#dbeafe", "#2563eb", "WAREHOUSE ZONE");

  // Draw Delivery Zone (Right)
  drawZonePad(720, 100, 180, 380, "#fce7f3", "#db2777", "DELIVERY ZONE");
}

// Helper to draw a paved road with dashed center line
function drawRoad(x, y, width, height) {
  ctx.fillStyle = "#475569";
  ctx.fillRect(x, y, width, height);

  ctx.strokeStyle = "#cbd5e1";
  ctx.lineWidth = 2;
  ctx.strokeRect(x, y, width, height);

  // Dashed center line
  ctx.save();
  ctx.strokeStyle = "#facc15";
  ctx.lineWidth = 3;
  ctx.setLineDash([14, 12]);
  ctx.beginPath();
  if (width > height) {
    ctx.moveTo(x + 10, y + height / 2);
    ctx.lineTo(x + width - 10, y + height / 2);
  } else {
    ctx.moveTo(x + width / 2, y + 10);
    ctx.lineTo(x + width / 2, y + height - 10);
  }
  ctx.stroke();
  ctx.restore();
}

// Helper to draw a labeled zone pad
function drawZonePad(x, y, width, height, fillColor, borderColor, label) {
  ctx.fillStyle = fillColor;
  ctx.strokeStyle = borderColor;
  ctx.lineWidth = 3;

  ctx.beginPath();
  ctx.roundRect(x, y, width, height, 14);
  ctx.fill();
  ctx.stroke();

  // Zone title
  ctx.fillStyle = borderColor;
  ctx.font = "bold 14px Segoe UI, sans-serif";
  ctx.textAlign = "center";
  ctx.fillText(label, x + width / 2, y + 26);
}

// Main draw function
function draw() {
  ctx.clearRect(0, 0, canvas.width, canvas.height);
  drawBackground();
}

// Main game loop
function gameLoop() {
  draw();
  requestAnimationFrame(gameLoop);
}

// Start the game loop
gameLoop();
