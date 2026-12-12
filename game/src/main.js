// Boot, the fixed-step loop, paper background, and the ?shot= staging that
// poses real mid-round moments for screenshots (same code paths as play:
// routes are walked, parcels delivered, the map inked by walking).

import { VIEW, PALETTE, STEP_SECONDS } from './config-palette.js';
import { createGame, startDistrict, updateGame, say } from './game-state.js';
import { drawCityBoard, drawBoardTitle } from './render-city.js';
import { drawSidePanel, drawMessageBar, drawOverlay } from './render-panel.js';
import { attachInput } from './input-controls.js';
import { findRoute } from './route-finder.js';
import { cellXY } from './maze-generator.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
canvas.width = VIEW.width;
canvas.height = VIEW.height;

const game = createGame();
attachInput(game, canvas, document.getElementById('status'));

function drawPaperBackground() {
  ctx.fillStyle = PALETTE.paper;
  ctx.fillRect(0, 0, VIEW.width, VIEW.height);
  ctx.fillStyle = 'rgba(201,180,126,0.20)';
  for (let i = 0; i < 90; i++) {
    const x = ((i * 197) % VIEW.width) + ((i * 31) % 17);
    const y = ((i * 149) % VIEW.height) + ((i * 13) % 11);
    ctx.fillRect(x, y, 3, 2);
  }
  // Perforated stamp edge down the middle, like a sheet of stamps.
  ctx.fillStyle = PALETTE.paperDeep;
  for (let y = 14; y < VIEW.height; y += 26) {
    ctx.beginPath();
    ctx.arc(852, y, 5, 0, Math.PI * 2);
    ctx.fill();
  }
}

function render(nowMs) {
  const now = nowMs / 1000;
  drawPaperBackground();
  if (game.maze) {
    drawBoardTitle(ctx, game);
    drawCityBoard(ctx, game, now);
    drawSidePanel(ctx, game);
    drawMessageBar(ctx, game);
    drawOverlay(ctx, game);
  }
}

let last = performance.now();
let accumulator = 0;
function frame(nowMs) {
  accumulator += Math.min(0.25, (nowMs - last) / 1000);
  last = nowMs;
  while (accumulator >= STEP_SECONDS) {
    updateGame(game, STEP_SECONDS);
    accumulator -= STEP_SECONDS;
  }
  render(nowMs);
  requestAnimationFrame(frame);
}

// Walk a real route to a target, inking the map and counting steps exactly
// as play does — used to pose screenshot moments mid-round.
function stageWalkTo(target, deliver) {
  const route = findRoute(game.maze, game.player.cell, target, 99);
  if (!route) return;
  for (const cell of route) {
    game.player.cell = cell;
    game.explored.add(cell);
    game.inkedTrail.push(cell);
    game.steps++;
    if (game.maze.stamps.has(cell)) { game.maze.stamps.delete(cell); game.stampsHeld++; }
    if (game.maze.ladders.has(cell)) { game.maze.ladders.delete(cell); game.laddersHeld++; }
  }
  const { x, y } = cellXY(game.maze, target);
  game.player.x = x; game.player.y = y;
  game.player.fromX = x; game.player.fromY = y;
  game.player.toX = x; game.player.toY = y;
  if (deliver && game.maze.parcelHouses.includes(target)) game.delivered.add(target);
}

function stageShot(name) {
  if (name === 'menu') {
    startDistrict(game, 0);
    game.screen = 'menu';
    return;
  }
  if (name === 'play') {
    // Cover: District 3 mid-round — two parcels delivered, map well inked,
    // trams on their avenues, dawn timer and steps counting.
    game.totalScore = 2850;
    game.bestScore = 2850;
    startDistrict(game, 2);
    stageWalkTo(game.maze.parcelHouses[0], true);
    stageWalkTo(game.maze.parcelHouses[1], true);
    const route = findRoute(game.maze, game.player.cell, game.maze.parcelHouses[2], 99) || [];
    const partway = route[Math.floor(route.length * 0.55)] ?? game.player.cell;
    stageWalkTo(partway, false);
    game.elapsed = 74;
    game.timeLeft = 106;
    game.whistlePulse = 0.85;
    game.tramFreeze = 2.4;
    say(game, 'Whistle! Trams hold still — follow the ring to parcel 3.', 30);
    return;
  }
  if (name === 'final') {
    game.totalScore = 7400;
    game.bestScore = 7400;
    startDistrict(game, 4);
    stageWalkTo(game.maze.parcelHouses[0], true);
    stageWalkTo(game.maze.parcelHouses[1], true);
    stageWalkTo(game.maze.parcelHouses[2], true);
    const route = findRoute(game.maze, game.player.cell, game.maze.parcelHouses[3], 99) || [];
    stageWalkTo(route[Math.floor(route.length * 0.4)] ?? game.player.cell, false);
    game.elapsed = 118;
    game.timeLeft = 92;
    say(game, 'District 5 — three delivered, two to go, three trams out.', 30);
    return;
  }
  if (name === 'cleared') {
    game.totalScore = 4300;
    game.bestScore = 4300;
    startDistrict(game, 2);
    game.maze.parcelHouses.forEach((c) => game.delivered.add(c));
    stageWalkTo(game.maze.exit, false);
    game.steps = Math.round(game.parSteps * 1.08);
    game.timeLeft = 58;
    game.elapsed = 122;
    game.grade = 'S';
    game.lastGain = 1580;
    game.screen = 'cleared';
  }
}

const params = new URLSearchParams(location.search);
const seedParam = Number(params.get('seed'));
if (seedParam) game.seedBase = seedParam;
if (params.get('shot')) stageShot(params.get('shot'));
else { startDistrict(game, 0); game.screen = 'menu'; }

// Test/QA handle: lets a browser check drive real play and read state.
window.__postman = { game, startDistrict, stageShot };

requestAnimationFrame(frame);
