// The round itself: screens, the postman's walk, tram traffic, tools,
// penalties and scoring. Rendering reads this state; input writes intentions
// into it. One fixed-step update keeps the walk identical on any display.

import { COSTS, SCORES, PLAYER_CELLS_PER_SECOND, TRAM_CELLS_PER_SECOND, BEST_KEY } from './config-palette.js';
import { districtByIndex, DISTRICTS } from './districts.js';
import { generateDistrict, cellXY, cellIndex, edgeKey, DIRS } from './maze-generator.js';
import { findRoute, parStepsForRound } from './route-finder.js';
import { sfx } from './audio-sfx.js';

export function createGame() {
  return {
    screen: 'menu', // menu | playing | paused | cleared | lost | finished
    districtIndex: 0,
    totalScore: 0,
    bestScore: loadBestScore(),
    maze: null,
    district: null,
    player: null,
    timeLeft: 0, elapsed: 0, steps: 0, parSteps: 0,
    stampsHeld: 0, laddersHeld: 0, whistlesHeld: 0,
    delivered: new Set(), explored: new Set(), inkedTrail: [],
    wrongStamped: new Set(), tollsOpened: new Set(),
    route: [], queuedDir: null, heldDir: null,
    message: '', messageUntil: 0, toast: null,
    particles: [], shake: 0, whistlePulse: 0, tramFreeze: 0,
    invulnerable: 0, grade: '', lastGain: 0, seedBase: 20261213,
  };
}

function loadBestScore() {
  try { return Number(localStorage.getItem(BEST_KEY)) || 0; } catch { return 0; }
}
function saveBestScore(score) {
  try { localStorage.setItem(BEST_KEY, String(score)); } catch { /* private mode */ }
}

export function startDistrict(game, index) {
  game.districtIndex = index;
  game.district = districtByIndex(index);
  game.maze = generateDistrict(game.district, game.seedBase + index * 7919);
  const start = cellXY(game.maze, game.maze.start);
  game.player = { cell: game.maze.start, x: start.x, y: start.y, fromX: start.x, fromY: start.y, toX: start.x, toY: start.y, moveT: 1, facing: 1, walking: false };
  game.timeLeft = game.district.seconds;
  game.elapsed = 0;
  game.steps = 0;
  game.parSteps = parStepsForRound(game.maze);
  game.stampsHeld = 2;
  game.laddersHeld = 0;
  game.whistlesHeld = game.district.whistles;
  game.delivered = new Set();
  game.explored = new Set([game.maze.start]);
  game.inkedTrail = [game.maze.start];
  game.wrongStamped = new Set();
  game.tollsOpened = new Set();
  game.route = [];
  game.queuedDir = null;
  game.heldDir = null;
  game.particles = [];
  game.tramFreeze = 0;
  game.invulnerable = 0;
  game.screen = 'playing';
  say(game, `${game.district.name} — ${game.district.note}`, 4.5);
}

export function say(game, text, seconds = 2.6) {
  game.message = text;
  game.messageUntil = game.elapsed + seconds;
}

function burst(game, cell, colour, count = 14) {
  const { x, y } = cellXY(game.maze, cell);
  for (let i = 0; i < count; i++) {
    const angle = Math.random() * Math.PI * 2;
    const speed = 0.6 + Math.random() * 1.6;
    game.particles.push({
      x: x + 0.5, y: y + 0.5,
      vx: Math.cos(angle) * speed, vy: Math.sin(angle) * speed - 0.8,
      life: 0.7 + Math.random() * 0.5, age: 0, colour,
    });
  }
}

function tryStep(game, dirIndex) {
  const player = game.player;
  if (player.walking) { game.queuedDir = dirIndex; return; }
  const dir = DIRS[dirIndex];
  const { x, y } = cellXY(game.maze, player.cell);
  const nx = x + dir.dx, ny = y + dir.dy;
  if (nx < 0 || ny < 0 || nx >= game.maze.cols || ny >= game.maze.rows) { sfx.bumpWall(); return; }
  const next = cellIndex(game.maze, nx, ny);
  const key = edgeKey(player.cell, next);
  if (game.maze.cells[player.cell].walls[dirIndex]) {
    // A ladder turns one rooftop wall into a route — the tool that changes
    // the map. It is spent, and the climb is counted like any step.
    if (game.laddersHeld > 0) {
      game.laddersHeld--;
      sfx.ladderClimb();
      say(game, 'Ladder up and over the rooftops!', 2);
      beginWalk(game, next, dirIndex);
    } else {
      sfx.bumpWall();
      game.shake = Math.max(game.shake, 0.08);
    }
    return;
  }
  const oneWay = game.maze.oneWays.get(key);
  if (oneWay !== undefined && oneWay !== player.cell) {
    sfx.tollRefused();
    say(game, 'One-way lane — the arrow points the other way.', 2.2);
    game.route = [];
    return;
  }
  if (game.maze.tolls.has(key) && !game.tollsOpened.has(key)) {
    if (game.stampsHeld >= COSTS.tollStamps) {
      game.stampsHeld -= COSTS.tollStamps;
      game.tollsOpened.add(key);
      sfx.tollPaid();
      say(game, `Toll gate: ${COSTS.tollStamps} stamps for the short cut.`, 2.2);
    } else {
      sfx.tollRefused();
      say(game, `Toll gate needs ${COSTS.tollStamps} stamps — find stamps or walk around.`, 2.6);
      game.route = [];
      return;
    }
  }
  beginWalk(game, next, dirIndex);
}

function beginWalk(game, next, dirIndex) {
  const player = game.player;
  const from = cellXY(game.maze, player.cell);
  const to = cellXY(game.maze, next);
  player.fromX = from.x; player.fromY = from.y;
  player.toX = to.x; player.toY = to.y;
  player.moveT = 0;
  player.walking = true;
  player.facing = dirIndex === 3 ? -1 : dirIndex === 1 ? 1 : player.facing;
  player.pendingCell = next;
  game.steps++;
  sfx.footstep();
}

function arriveAtCell(game, cell) {
  game.explored.add(cell);
  game.inkedTrail.push(cell);
  if (game.maze.stamps.has(cell)) {
    game.maze.stamps.delete(cell);
    game.stampsHeld++;
    game.totalScore += SCORES.stamp;
    sfx.stampPickup();
    burst(game, cell, '#31549e', 8);
    say(game, 'Stamp collected — toll gates take two.', 1.6);
  }
  if (game.maze.ladders.has(cell)) {
    game.maze.ladders.delete(cell);
    game.laddersHeld++;
    sfx.ladderPickup();
    burst(game, cell, '#8a5a2b', 10);
    say(game, 'Ladder! Press into a wall to climb over it.', 2.4);
  }
  if (game.maze.parcelHouses.includes(cell) && !game.delivered.has(cell)) {
    game.delivered.add(cell);
    game.totalScore += SCORES.parcelDelivered;
    sfx.parcelDelivered();
    burst(game, cell, '#e8a812', 22);
    const left = game.maze.parcelHouses.length - game.delivered.size;
    if (left === 0) {
      sfx.exitOpen();
      say(game, 'Every parcel delivered — the post office gate is OPEN!', 3.6);
    } else {
      say(game, `Parcel delivered! ${left} to go, then the post office.`, 2.6);
    }
  }
  if (game.maze.deadEnds.has(cell) && !game.wrongStamped.has(cell)) {
    game.wrongStamped.add(cell);
    game.timeLeft -= COSTS.wrongAddressSeconds;
    sfx.wrongAddress();
    game.shake = Math.max(game.shake, 0.22);
    say(game, `WRONG ADDRESS — dead end, −${COSTS.wrongAddressSeconds}s of dawn.`, 2.6);
  }
  if (cell === game.maze.exit) {
    if (game.delivered.size >= game.maze.parcelHouses.length) {
      clearDistrict(game);
    } else {
      say(game, 'The post office gate is shut until every parcel is delivered.', 2.8);
    }
  }
}

function clearDistrict(game) {
  const timeBonus = Math.max(0, Math.floor(game.timeLeft)) * SCORES.secondLeft;
  const stepBonus = Math.max(0, game.parSteps - game.steps) * SCORES.stepUnderPar;
  game.lastGain = SCORES.districtCleared + timeBonus + stepBonus;
  game.totalScore += game.lastGain;
  const ratio = game.parSteps ? game.steps / game.parSteps : 1;
  game.grade = ratio <= 1.15 && game.timeLeft > 40 ? 'S' : ratio <= 1.45 ? 'A' : ratio <= 1.9 ? 'B' : 'C';
  sfx.districtCleared();
  burst(game, game.maze.exit, '#d93a22', 36);
  burst(game, game.maze.exit, '#e8a812', 24);
  if (game.totalScore > game.bestScore) { game.bestScore = game.totalScore; saveBestScore(game.bestScore); }
  game.screen = game.districtIndex >= DISTRICTS.length - 1 ? 'finished' : 'cleared';
}

export function blowWhistle(game) {
  if (game.screen !== 'playing' || game.whistlesHeld <= 0) return;
  game.whistlesHeld--;
  game.tramFreeze = COSTS.whistleFreezeSeconds;
  game.whistlePulse = 1;
  sfx.whistle();
  say(game, 'Whistle! Trams hold still — follow the ring to your next parcel.', 3);
}

export function clickToWalk(game, cell) {
  if (game.screen !== 'playing') return;
  const route = findRoute(game.maze, game.player.pendingCell ?? game.player.cell, cell, game.stampsHeld);
  if (route && route.length) {
    game.route = route;
    say(game, `Route inked: ${route.length} streets. Any key takes back control.`, 1.8);
  } else if (route) {
    game.route = [];
  } else {
    say(game, 'No legal route there — one-way lanes and tolls apply.', 2.4);
  }
}

export function pressDirection(game, dirIndex) {
  if (game.screen !== 'playing') return;
  game.route = [];
  game.heldDir = dirIndex;
  tryStep(game, dirIndex);
}

function updateTrams(game, dt) {
  const frozen = game.tramFreeze > 0;
  if (frozen) game.tramFreeze -= dt;
  for (const tram of game.maze.trams) {
    if (!frozen) tram.progress += dt * TRAM_CELLS_PER_SECOND;
    while (!frozen && tram.progress >= 1) {
      tram.progress -= 1;
      tram.at += tram.dir;
      if (tram.at >= tram.cells.length - 1) { tram.at = tram.cells.length - 1; tram.dir = -1; sfx.tramBell(); }
      if (tram.at <= 0) { tram.at = 0; tram.dir = 1; sfx.tramBell(); }
    }
    const here = cellXY(game.maze, tram.cells[tram.at]);
    const next = cellXY(game.maze, tram.cells[tram.at + tram.dir] ?? tram.cells[tram.at]);
    tram.x = here.x + (next.x - here.x) * tram.progress;
    tram.y = here.y + (next.y - here.y) * tram.progress;
  }
  // A clip costs dawn and knocks the postman back to the last junction.
  if (frozen) return;
  if (game.invulnerable > 0) { game.invulnerable -= dt; return; }
  const p = game.player;
  for (const tram of game.maze.trams) {
    if (tram.x === undefined) continue;
    if (Math.abs(tram.x - p.x) < 0.55 && Math.abs(tram.y - p.y) < 0.55) {
      game.timeLeft -= COSTS.tramHitSeconds;
      game.invulnerable = COSTS.invulnerableSeconds;
      game.shake = Math.max(game.shake, 0.4);
      game.route = [];
      sfx.tramHit();
      burst(game, p.cell, '#177e7a', 18);
      say(game, `Clipped by a tram! −${COSTS.tramHitSeconds}s. Mind the avenues.`, 2.8);
      break;
    }
  }
}

export function updateGame(game, dt) {
  for (const particle of game.particles) {
    particle.age += dt;
    particle.x += particle.vx * dt;
    particle.y += particle.vy * dt;
    particle.vy += 2.4 * dt;
  }
  game.particles = game.particles.filter((p) => p.age < p.life);
  if (game.shake > 0) game.shake = Math.max(0, game.shake - dt * 1.8);
  if (game.whistlePulse > 0) game.whistlePulse = Math.max(0, game.whistlePulse - dt * 0.45);
  if (game.screen !== 'playing') return;

  game.elapsed += dt;
  game.timeLeft -= dt;
  if (game.timeLeft <= 0) {
    game.timeLeft = 0;
    game.screen = 'lost';
    sfx.dawnLost();
    if (game.totalScore > game.bestScore) { game.bestScore = game.totalScore; saveBestScore(game.bestScore); }
    return;
  }

  const player = game.player;
  if (player.walking) {
    player.moveT += dt * PLAYER_CELLS_PER_SECOND;
    const t = Math.min(1, player.moveT);
    const ease = t * t * (3 - 2 * t);
    player.x = player.fromX + (player.toX - player.fromX) * ease;
    player.y = player.fromY + (player.toY - player.fromY) * ease;
    if (t >= 1) {
      player.walking = false;
      player.cell = player.pendingCell;
      player.x = player.toX; player.y = player.toY;
      arriveAtCell(game, player.cell);
      if (game.screen !== 'playing') return;
      if (game.route.length) {
        const next = game.route.shift();
        const a = cellXY(game.maze, player.cell);
        const b = cellXY(game.maze, next);
        const dirIndex = DIRS.findIndex((d) => d.dx === b.x - a.x && d.dy === b.y - a.y);
        if (dirIndex >= 0) tryStep(game, dirIndex);
      } else if (game.queuedDir !== null) {
        const dir = game.queuedDir;
        game.queuedDir = null;
        tryStep(game, dir);
      } else if (game.heldDir !== null) {
        tryStep(game, game.heldDir);
      }
    }
  } else if (game.heldDir !== null) {
    tryStep(game, game.heldDir);
  } else if (game.route.length) {
    const next = game.route.shift();
    const a = cellXY(game.maze, player.cell);
    const b = cellXY(game.maze, next);
    const dirIndex = DIRS.findIndex((d) => d.dx === b.x - a.x && d.dy === b.y - a.y);
    if (dirIndex >= 0) tryStep(game, dirIndex);
  }

  updateTrams(game, dt);
}
