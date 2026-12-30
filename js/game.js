// Supply Chain - Phase 4: Mouse Controls
// Allow players to select factories and warehouses using mouse clicks and highlight them

const canvas = document.getElementById("gameCanvas");
const ctx = canvas.getContext("2d");

// Selection state
let selectedFactory = null;
let selectedWarehouse = null;
let currentLevel = 1;
let level2Unlocked = false;
let productionLeft = 10; // Limited production actions per level
let timeLeft = 120;
let timerInterval = null;
let gameState = "playing"; // "playing" | "won" | "lost"
let score = 0;

// Connected supply routes: { from: factory, to: warehouse }
let routes = [];

// Moving road blockers (active in Level 2)
let roadBlockers = [];

// Floating text effects for production and delivery animations
let effects = [];
let truckProgress = 0;

// Player resource quantities
const resources = {
  metal: 10,
  wood: 10,
  plastic: 10
};

// Update resource quantities and HUD in the UI
function updateResourceDisplay() {
  document.getElementById("metalCount").textContent = resources.metal;
  document.getElementById("woodCount").textContent = resources.wood;
  document.getElementById("plasticCount").textContent = resources.plastic;
  document.getElementById("levelDisplay").textContent = currentLevel;
  document.getElementById("scoreDisplay").textContent = score;
  document.getElementById("timerDisplay").textContent = `${timeLeft}s`;

  const completedCount = deliveryPoints.filter(isDeliveryComplete).length;
  document.getElementById("progressDisplay").textContent = `${completedCount}/${deliveryPoints.length}`;
}

// Helper to show a short status message to the player
function setStatus(message) {
  const statusEl = document.getElementById("statusMessage");
  if (statusEl) {
    statusEl.textContent = message;
  }
}

// Produce resources at the currently selected factory
function produceResources() {
  if (gameState !== "playing") return;
  if (!selectedFactory) {
    setStatus("Please select a factory first!");
    return;
  }

  if (productionLeft <= 0) {
    setStatus("No production actions left! Use your stored resources wisely.");
    return;
  }

  const resourceType = document.getElementById("resourceSelect").value;
  const amountProduced = 5;

  resources[resourceType] += amountProduced;
  productionLeft -= 1;
  effects.push({
    x: selectedFactory.x + selectedFactory.width / 2,
    y: selectedFactory.y - 10,
    text: `+${amountProduced} ${resourceType}`,
    color: "#d97706",
    alpha: 1
  });
  updateResourceDisplay();
  setStatus(`${selectedFactory.name} produced +${amountProduced} ${resourceType}. (${productionLeft} productions left)`);
}

document.getElementById("produceBtn").addEventListener("click", produceResources);

// Calculate total units currently stored in a warehouse
function getWarehouseTotalStock(warehouse) {
  return warehouse.stock.metal + warehouse.stock.wood + warehouse.stock.plastic;
}

// Store resources into the currently selected warehouse
function storeInWarehouse() {
  if (gameState !== "playing") return;
  if (!selectedWarehouse) {
    setStatus("Please select a warehouse first!");
    return;
  }

  const resourceType = document.getElementById("resourceSelect").value;
  const amountToStore = 5;

  if (resources[resourceType] < amountToStore) {
    setStatus(`Not enough ${resourceType} to store!`);
    return;
  }

  const currentTotal = getWarehouseTotalStock(selectedWarehouse);
  if (currentTotal + amountToStore > selectedWarehouse.maxCapacity) {
    setStatus(`${selectedWarehouse.name} is full! (${currentTotal}/${selectedWarehouse.maxCapacity})`);
    return;
  }

  resources[resourceType] -= amountToStore;
  selectedWarehouse.stock[resourceType] += amountToStore;
  updateResourceDisplay();
  setStatus(`Stored +${amountToStore} ${resourceType} in ${selectedWarehouse.name}.`);
}

document.getElementById("storeBtn").addEventListener("click", storeInWarehouse);

// Connect selected factory and selected warehouse
function connectRoute() {
  if (!selectedFactory || !selectedWarehouse) {
    setStatus("Select both a factory and a warehouse to connect.");
    return;
  }

  const exists = routes.some(
    (r) => r.from.id === selectedFactory.id && r.to.id === selectedWarehouse.id
  );
  if (exists) {
    setStatus(`Route already exists between ${selectedFactory.name} and ${selectedWarehouse.name}.`);
    return;
  }

  routes.push({ from: selectedFactory, to: selectedWarehouse });
  setStatus(`Connected ${selectedFactory.name} -> ${selectedWarehouse.name}.`);
}

// Disconnect route between selected factory and warehouse
function disconnectRoute() {
  if (!selectedFactory || !selectedWarehouse) {
    setStatus("Select both a factory and a warehouse to disconnect.");
    return;
  }

  const beforeCount = routes.length;
  routes = routes.filter(
    (r) => !(r.from.id === selectedFactory.id && r.to.id === selectedWarehouse.id)
  );

  if (routes.length < beforeCount) {
    setStatus(`Disconnected ${selectedFactory.name} from ${selectedWarehouse.name}.`);
  } else {
    setStatus("No route found between the selected factory and warehouse.");
  }
}

document.getElementById("connectBtn").addEventListener("click", connectRoute);
document.getElementById("disconnectBtn").addEventListener("click", disconnectRoute);

// Check if a single delivery point has received all required resources
function isDeliveryComplete(dp) {
  return (
    dp.delivered.metal >= dp.required.metal &&
    dp.delivered.wood >= dp.required.wood &&
    dp.delivered.plastic >= dp.required.plastic
  );
}

// Check if all delivery points in the current level are complete
function checkLevelComplete() {
  if (deliveryPoints.every(isDeliveryComplete)) {
    if (currentLevel === 1 && !level2Unlocked) {
      level2Unlocked = true;
      score += 200;
      const nextBtn = document.getElementById("nextLevelBtn");
      nextBtn.disabled = false;
      nextBtn.textContent = "Play Level 2";
      setStatus("Level 1 Complete! Click 'Play Level 2' to continue!");
    } else if (currentLevel === 2) {
      score += 500;
      gameState = "won";
      stopTimer();
      setStatus("Level 2 Complete! You won the game!");
      showOverlay("Victory!", `You completed all deliveries! Final Score: ${score}`);
    }
  }
}

// Deliver resources from the selected warehouse to a delivery point
function deliverResources() {
  if (gameState !== "playing") return;
  if (!selectedWarehouse) {
    setStatus("Select a warehouse with stock to deliver!");
    return;
  }

  const resourceType = document.getElementById("resourceSelect").value;
  const amount = 5;

  if (selectedWarehouse.stock[resourceType] < amount) {
    setStatus(`${selectedWarehouse.name} needs at least ${amount} ${resourceType} to deliver.`);
    return;
  }

  // Find a delivery point that still needs this resource
  const target = deliveryPoints.find(
    (dp) => dp.delivered[resourceType] < dp.required[resourceType]
  );

  if (!target) {
    setStatus(`All delivery points already have enough ${resourceType}!`);
    return;
  }

  // Check if a moving road blocker is currently blocking the delivery path
  if (isDeliveryBlocked(target)) {
    setStatus(`Route to ${target.name} is temporarily blocked by a road barrier! Wait a moment.`);
    return;
  }

  selectedWarehouse.stock[resourceType] -= amount;
  target.delivered[resourceType] += amount;
  score += 50;
  effects.push({
    x: target.x + target.width / 2,
    y: target.y - 10,
    text: `Delivered +${amount}!`,
    color: "#16a34a",
    alpha: 1
  });
  setStatus(`Delivered +${amount} ${resourceType} from ${selectedWarehouse.name} to ${target.name}.`);
  checkLevelComplete();
}

document.getElementById("deliverBtn").addEventListener("click", deliverResources);
document.getElementById("nextLevelBtn").addEventListener("click", () => {
  if (level2Unlocked) {
    loadLevel(2);
  }
});

// Game objects (populated by loadLevel)
let factories = [];
let warehouses = [];
let deliveryPoints = [];

// Start or restart the countdown timer
function startTimer() {
  stopTimer();
  timerInterval = setInterval(() => {
    if (gameState !== "playing") return;
    timeLeft -= 1;
    if (timeLeft <= 0) {
      timeLeft = 0;
      gameState = "lost";
      stopTimer();
      setStatus("Time's up! Game Over.");
      showOverlay("Game Over", `Time ran out! Final Score: ${score}`);
    }
  }, 1000);
}

// Show victory or game-over overlay
function showOverlay(title, message) {
  document.getElementById("overlayTitle").textContent = title;
  document.getElementById("overlayMessage").textContent = message;
  document.getElementById("gameOverlay").classList.remove("hidden");
}

// Restart the game from Level 1
function restartGame() {
  document.getElementById("gameOverlay").classList.add("hidden");
  score = 0;
  level2Unlocked = false;
  resources.metal = 10;
  resources.wood = 10;
  resources.plastic = 10;
  const nextBtn = document.getElementById("nextLevelBtn");
  nextBtn.disabled = true;
  nextBtn.textContent = "Level 2 (Locked)";
  loadLevel(1);
}

document.getElementById("restartBtn").addEventListener("click", restartGame);

// Stop the countdown timer
function stopTimer() {
  if (timerInterval !== null) {
    clearInterval(timerInterval);
    timerInterval = null;
  }
}

// Load Level 1 or Level 2 layout
function loadLevel(levelNumber) {
  currentLevel = levelNumber;
  gameState = "playing";
  selectedFactory = null;
  selectedWarehouse = null;
  routes = [];
  effects = [];
  timeLeft = levelNumber === 1 ? 120 : 150;
  startTimer();

  if (levelNumber === 1) {
    productionLeft = 12;
    roadBlockers = [];
    factories = [
      { id: "F1", name: "Factory 1", x: 110, y: 155, width: 80, height: 70, color: "#f59e0b" },
      { id: "F2", name: "Factory 2", x: 110, y: 345, width: 80, height: 70, color: "#ea580c" }
    ];
    warehouses = [
      { id: "W1", name: "Warehouse 1", x: 440, y: 155, width: 80, height: 70, color: "#3b82f6", maxCapacity: 30, stock: { metal: 0, wood: 0, plastic: 0 } },
      { id: "W2", name: "Warehouse 2", x: 440, y: 345, width: 80, height: 70, color: "#2563eb", maxCapacity: 30, stock: { metal: 0, wood: 0, plastic: 0 } }
    ];
    deliveryPoints = [
      { id: "D1", name: "Delivery 1", x: 770, y: 155, width: 80, height: 70, color: "#ec4899", required: { metal: 10, wood: 5, plastic: 0 }, delivered: { metal: 0, wood: 0, plastic: 0 } },
      { id: "D2", name: "Delivery 2", x: 770, y: 345, width: 80, height: 70, color: "#db2777", required: { metal: 0, wood: 5, plastic: 10 }, delivered: { metal: 0, wood: 0, plastic: 0 } }
    ];
    setStatus("Level 1: Produce, store, and deliver resources!");
  } else {
    productionLeft = 12;
    resources.metal = 5;
    resources.wood = 5;
    resources.plastic = 5;
    updateResourceDisplay();
    roadBlockers = [
      { x: 640, y: 120, width: 18, height: 70, speed: 2.2, minY: 105, maxY: 410 }
    ];
    factories = [
      { id: "F1", name: "Factory 1", x: 110, y: 120, width: 80, height: 65, color: "#f59e0b" },
      { id: "F2", name: "Factory 2", x: 110, y: 255, width: 80, height: 65, color: "#ea580c" },
      { id: "F3", name: "Factory 3", x: 110, y: 390, width: 80, height: 65, color: "#d97706" }
    ];
    warehouses = [
      { id: "W1", name: "Warehouse 1", x: 440, y: 120, width: 80, height: 65, color: "#3b82f6", maxCapacity: 30, stock: { metal: 0, wood: 0, plastic: 0 } },
      { id: "W2", name: "Warehouse 2", x: 440, y: 255, width: 80, height: 65, color: "#2563eb", maxCapacity: 30, stock: { metal: 0, wood: 0, plastic: 0 } },
      { id: "W3", name: "Warehouse 3", x: 440, y: 390, width: 80, height: 65, color: "#1d4ed8", maxCapacity: 30, stock: { metal: 0, wood: 0, plastic: 0 } }
    ];
    deliveryPoints = [
      { id: "D1", name: "Delivery 1", x: 770, y: 120, width: 80, height: 65, color: "#ec4899", required: { metal: 15, wood: 5, plastic: 0 }, delivered: { metal: 0, wood: 0, plastic: 0 } },
      { id: "D2", name: "Delivery 2", x: 770, y: 255, width: 80, height: 65, color: "#db2777", required: { metal: 5, wood: 10, plastic: 5 }, delivered: { metal: 0, wood: 0, plastic: 0 } },
      { id: "D3", name: "Delivery 3", x: 770, y: 390, width: 80, height: 65, color: "#be185d", required: { metal: 0, wood: 5, plastic: 15 }, delivered: { metal: 0, wood: 0, plastic: 0 } }
    ];
    setStatus("Level 2: Manage 3 factories, 3 warehouses, and 3 delivery targets!");
  }
}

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

// Draw a factory sprite with roof and smokestack
function drawFactory(factory) {
  const { x, y, width, height, color, name } = factory;

  // Smokestack
  ctx.fillStyle = "#64748b";
  ctx.fillRect(x + 12, y - 16, 12, 18);
  ctx.fillStyle = "#cbd5e1";
  ctx.beginPath();
  ctx.arc(x + 18, y - 22, 6, 0, Math.PI * 2);
  ctx.fill();

  // Main building
  ctx.fillStyle = color;
  ctx.strokeStyle = "#78350f";
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.roundRect(x, y, width, height, 8);
  ctx.fill();
  ctx.stroke();

  // Sawtooth roof accent
  ctx.fillStyle = "#fef3c7";
  ctx.fillRect(x + 10, y + 16, 22, 16);
  ctx.fillRect(x + 44, y + 16, 22, 16);

  // Label
  ctx.fillStyle = "#1e293b";
  ctx.font = "bold 12px Segoe UI, sans-serif";
  ctx.textAlign = "center";
  ctx.fillText(name, x + width / 2, y + height + 18);

  // Highlight if selected
  if (selectedFactory && selectedFactory.id === factory.id) {
    drawSelectionHighlight(x, y, width, height, "#facc15");
  }
}

// Draw a warehouse sprite with loading bay door
function drawWarehouse(warehouse) {
  const { x, y, width, height, color, name } = warehouse;

  // Main building
  ctx.fillStyle = color;
  ctx.strokeStyle = "#1e3a8a";
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.roundRect(x, y, width, height, 8);
  ctx.fill();
  ctx.stroke();

  // Loading bay door
  ctx.fillStyle = "#e2e8f0";
  ctx.fillRect(x + 18, y + 24, width - 36, height - 28);
  ctx.strokeStyle = "#94a3b8";
  ctx.strokeRect(x + 18, y + 24, width - 36, height - 28);

  // Label
  ctx.fillStyle = "#1e293b";
  ctx.font = "bold 12px Segoe UI, sans-serif";
  ctx.textAlign = "center";
  ctx.fillText(name, x + width / 2, y + height + 18);

  // Stock & capacity label
  const totalStock = getWarehouseTotalStock(warehouse);
  ctx.fillStyle = "#1e40af";
  ctx.font = "11px Segoe UI, sans-serif";
  ctx.fillText(`Stock: ${totalStock}/${warehouse.maxCapacity}`, x + width / 2, y + height + 33);

  // Highlight if selected
  if (selectedWarehouse && selectedWarehouse.id === warehouse.id) {
    drawSelectionHighlight(x, y, width, height, "#38bdf8");
  }
}

// Draw a delivery point sprite with target icon
function drawDeliveryPoint(dp) {
  const { x, y, width, height, color, name } = dp;

  // Base platform
  ctx.fillStyle = color;
  ctx.strokeStyle = "#831843";
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.roundRect(x, y, width, height, 10);
  ctx.fill();
  ctx.stroke();

  // Target circle
  ctx.fillStyle = "#ffffff";
  ctx.beginPath();
  ctx.arc(x + width / 2, y + height / 2, 16, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.arc(x + width / 2, y + height / 2, 8, 0, Math.PI * 2);
  ctx.fill();

  // Label
  ctx.fillStyle = "#1e293b";
  ctx.font = "bold 12px Segoe UI, sans-serif";
  ctx.textAlign = "center";
  ctx.fillText(name, x + width / 2, y + height + 18);

  // Show delivery target requirements
  const reqParts = [];
  if (dp.required.metal > 0) reqParts.push(`M:${dp.delivered.metal}/${dp.required.metal}`);
  if (dp.required.wood > 0) reqParts.push(`W:${dp.delivered.wood}/${dp.required.wood}`);
  if (dp.required.plastic > 0) reqParts.push(`P:${dp.delivered.plastic}/${dp.required.plastic}`);
  ctx.fillStyle = "#9d174d";
  ctx.font = "11px Segoe UI, sans-serif";
  ctx.fillText(reqParts.join(" "), x + width / 2, y + height + 33);

  // Show checkmark badge when delivery target is complete
  if (isDeliveryComplete(dp)) {
    ctx.fillStyle = "#16a34a";
    ctx.beginPath();
    ctx.arc(x + width - 10, y + 10, 10, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = "#ffffff";
    ctx.font = "bold 12px Segoe UI, sans-serif";
    ctx.fillText("✓", x + width - 10, y + 14);
  }
}

// Helper to draw a highlight ring around a selected building
function drawSelectionHighlight(x, y, width, height, color) {
  ctx.save();
  ctx.strokeStyle = color;
  ctx.lineWidth = 4;
  ctx.setLineDash([6, 4]);
  ctx.beginPath();
  ctx.roundRect(x - 6, y - 6, width + 12, height + 12, 12);
  ctx.stroke();
  ctx.restore();
}

// Check if a point (mx, my) is inside a building's bounding box
function isPointInside(mx, my, obj) {
  return mx >= obj.x && mx <= obj.x + obj.width && my >= obj.y && my <= obj.y + obj.height;
}

// Handle mouse clicks to select factories and warehouses
canvas.addEventListener("click", (event) => {
  const rect = canvas.getBoundingClientRect();
  const mx = event.clientX - rect.left;
  const my = event.clientY - rect.top;

  // Check factories
  for (const factory of factories) {
    if (isPointInside(mx, my, factory)) {
      selectedFactory = (selectedFactory && selectedFactory.id === factory.id) ? null : factory;
      return;
    }
  }

  // Check warehouses
  for (const warehouse of warehouses) {
    if (isPointInside(mx, my, warehouse)) {
      selectedWarehouse = (selectedWarehouse && selectedWarehouse.id === warehouse.id) ? null : warehouse;
      return;
    }
  }
});

// Draw all connected supply routes
function drawRoutes() {
  routes.forEach((route) => {
    const startX = route.from.x + route.from.width;
    const startY = route.from.y + route.from.height / 2;
    const endX = route.to.x;
    const endY = route.to.y + route.to.height / 2;

    ctx.save();
    ctx.strokeStyle = "#16a34a";
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(startX, startY);
    ctx.lineTo(endX, endY);
    ctx.stroke();

    // Draw direction dot at warehouse end
    ctx.fillStyle = "#15803d";
    ctx.beginPath();
    ctx.arc(endX - 4, endY, 5, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  });
}

// Update moving road blockers
function updateBlockers() {
  roadBlockers.forEach((blocker) => {
    blocker.y += blocker.speed;
    if (blocker.y <= blocker.minY || blocker.y + blocker.height >= blocker.maxY) {
      blocker.speed *= -1;
    }
  });
}

// Check if a road blocker overlaps the Y-range of a delivery target
function isDeliveryBlocked(target) {
  return roadBlockers.some(
    (b) => b.y < target.y + target.height && b.y + b.height > target.y
  );
}

// Draw moving road blockers
function drawBlockers() {
  roadBlockers.forEach((blocker) => {
    ctx.fillStyle = "#ef4444";
    ctx.strokeStyle = "#7f1d1d";
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.roundRect(blocker.x, blocker.y, blocker.width, blocker.height, 4);
    ctx.fill();
    ctx.stroke();

    // Caution stripes
    ctx.fillStyle = "#fef08a";
    ctx.fillRect(blocker.x + 3, blocker.y + 10, blocker.width - 6, 10);
    ctx.fillRect(blocker.x + 3, blocker.y + 30, blocker.width - 6, 10);
    ctx.fillRect(blocker.x + 3, blocker.y + 50, blocker.width - 6, 10);
  });
}

// Update truck and floating text animations
function updateAnimations() {
  truckProgress = (truckProgress + 0.006) % 1;
  effects.forEach((ef) => {
    ef.y -= 0.7;
    ef.alpha -= 0.015;
  });
  effects = effects.filter((ef) => ef.alpha > 0);
}

// Draw animated trucks along connected routes and floating effects
function drawAnimations() {
  // Draw a small truck moving along each connected route
  routes.forEach((route) => {
    const startX = route.from.x + route.from.width;
    const startY = route.from.y + route.from.height / 2;
    const endX = route.to.x;
    const endY = route.to.y + route.to.height / 2;

    const tx = startX + (endX - startX) * truckProgress;
    const ty = startY + (endY - startY) * truckProgress;

    ctx.fillStyle = "#f59e0b";
    ctx.strokeStyle = "#78350f";
    ctx.lineWidth = 1.5;
    ctx.fillRect(tx - 10, ty - 7, 20, 14);
    ctx.strokeRect(tx - 10, ty - 7, 20, 14);
  });

  // Draw floating text effects
  effects.forEach((ef) => {
    ctx.save();
    ctx.globalAlpha = ef.alpha;
    ctx.fillStyle = ef.color;
    ctx.font = "bold 14px Segoe UI, sans-serif";
    ctx.textAlign = "center";
    ctx.fillText(ef.text, ef.x, ef.y);
    ctx.restore();
  });
}

// Main draw function
function draw() {
  ctx.clearRect(0, 0, canvas.width, canvas.height);
  drawBackground();
  drawRoutes();
  drawBlockers();

  factories.forEach(drawFactory);
  warehouses.forEach(drawWarehouse);
  deliveryPoints.forEach(drawDeliveryPoint);
  drawAnimations();
}

// Main game loop
function gameLoop() {
  updateBlockers();
  updateAnimations();
  updateResourceDisplay();
  draw();
  requestAnimationFrame(gameLoop);
}

// Initialize Level 1, UI, and start the game loop
loadLevel(1);
updateResourceDisplay();
gameLoop();
