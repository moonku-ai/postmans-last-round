// Builds one district: a braided maze of streets between rooftop blocks,
// then layers the systems that change the route — one-way lanes, toll gates,
// tram avenues, parcel houses, stamps and ladders. Every placement is
// checked so the round is always finishable: start to each parcel house to
// the post office, following one-way arrows.

import { makeSeededRandom, shuffleInPlace, randomInt } from './seeded-random.js';

export const DIRS = [
  { name: 'north', dx: 0, dy: -1, opposite: 2 },
  { name: 'east', dx: 1, dy: 0, opposite: 3 },
  { name: 'south', dx: 0, dy: 1, opposite: 0 },
  { name: 'west', dx: -1, dy: 0, opposite: 1 },
];

export function cellIndex(maze, x, y) { return y * maze.cols + x; }
export function cellXY(maze, index) { return { x: index % maze.cols, y: Math.floor(index / maze.cols) }; }
export function edgeKey(a, b) { return a < b ? `${a}:${b}` : `${b}:${a}`; }

function carveMaze(random, cols, rows, braid) {
  const cells = [];
  for (let i = 0; i < cols * rows; i++) cells.push({ walls: [true, true, true, true], visited: false });
  const stack = [0];
  cells[0].visited = true;
  while (stack.length) {
    const current = stack[stack.length - 1];
    const { x, y } = { x: current % cols, y: Math.floor(current / cols) };
    const options = [];
    DIRS.forEach((dir, d) => {
      const nx = x + dir.dx, ny = y + dir.dy;
      if (nx >= 0 && ny >= 0 && nx < cols && ny < rows && !cells[ny * cols + nx].visited) {
        options.push({ d, next: ny * cols + nx });
      }
    });
    if (!options.length) { stack.pop(); continue; }
    const { d, next } = options[Math.floor(random() * options.length)];
    cells[current].walls[d] = false;
    cells[next].walls[DIRS[d].opposite] = false;
    cells[next].visited = true;
    stack.push(next);
  }
  // Braid: knock through a few extra walls so loops exist and a wrong turn
  // is a detour with a price, not always a dead stop.
  for (let i = 0; i < cells.length; i++) {
    const { x, y } = { x: i % cols, y: Math.floor(i / cols) };
    DIRS.forEach((dir, d) => {
      const nx = x + dir.dx, ny = y + dir.dy;
      if (nx < 0 || ny < 0 || nx >= cols || ny >= rows) return;
      if (cells[i].walls[d] && random() < braid) {
        cells[i].walls[d] = false;
        cells[ny * cols + nx].walls[dir.opposite] = false;
      }
    });
  }
  return cells;
}

export function openNeighbours(maze, index, respectOneWay = true) {
  const { x, y } = cellXY(maze, index);
  const result = [];
  DIRS.forEach((dir, d) => {
    if (maze.cells[index].walls[d]) return;
    const nx = x + dir.dx, ny = y + dir.dy;
    if (nx < 0 || ny < 0 || nx >= maze.cols || ny >= maze.rows) return;
    const next = cellIndex(maze, nx, ny);
    const oneWay = maze.oneWays.get(edgeKey(index, next));
    if (respectOneWay && oneWay !== undefined && oneWay !== index) return;
    result.push({ index: next, dir: d, toll: maze.tolls.has(edgeKey(index, next)) });
  });
  return result;
}

export function bfsDistances(maze, from, respectOneWay = true) {
  const dist = new Array(maze.cols * maze.rows).fill(-1);
  dist[from] = 0;
  const queue = [from];
  while (queue.length) {
    const current = queue.shift();
    for (const step of openNeighbours(maze, current, respectOneWay)) {
      if (dist[step.index] === -1) { dist[step.index] = dist[current] + 1; queue.push(step.index); }
    }
  }
  return dist;
}

function farCells(maze, from, count, random, taken) {
  const dist = bfsDistances(maze, from, false);
  const ranked = dist.map((d, i) => ({ d, i }))
    .filter((c) => c.d > 4 && !taken.has(c.i))
    .sort((a, b) => b.d - a.d);
  const chosen = [];
  for (const candidate of ranked) {
    if (chosen.length >= count) break;
    const { x, y } = cellXY(maze, candidate.i);
    const crowded = chosen.some((c) => {
      const p = cellXY(maze, c);
      return Math.abs(p.x - x) + Math.abs(p.y - y) < 5;
    });
    if (!crowded || ranked.length - chosen.length <= count) chosen.push(candidate.i);
  }
  while (chosen.length < count && ranked.length) chosen.push(ranked.pop().i);
  return chosen;
}

function findTramAvenues(maze, random, wanted) {
  const avenues = [];
  for (let y = 0; y < maze.rows; y++) {
    let run = [cellIndex(maze, 0, y)];
    for (let x = 1; x < maze.cols; x++) {
      const prev = cellIndex(maze, x - 1, y);
      if (!maze.cells[prev].walls[1]) run.push(cellIndex(maze, x, y));
      else { if (run.length >= 7) avenues.push(run); run = [cellIndex(maze, x, y)]; }
    }
    if (run.length >= 7) avenues.push(run);
  }
  for (let x = 0; x < maze.cols; x++) {
    let run = [cellIndex(maze, x, 0)];
    for (let y = 1; y < maze.rows; y++) {
      const prev = cellIndex(maze, x, y - 1);
      if (!maze.cells[prev].walls[2]) run.push(cellIndex(maze, x, y));
      else { if (run.length >= 7) avenues.push(run); run = [cellIndex(maze, x, y)]; }
    }
    if (run.length >= 7) avenues.push(run);
  }
  shuffleInPlace(random, avenues);
  const picked = [];
  for (const avenue of avenues) {
    if (picked.length >= wanted) break;
    const overlaps = picked.some((p) => p.some((c) => avenue.includes(c)));
    if (!overlaps) picked.push(avenue);
  }
  return picked.map((cells, i) => ({
    cells, at: randomInt(random, 1, Math.max(1, cells.length - 2)),
    dir: i % 2 === 0 ? 1 : -1, progress: random(),
  }));
}

export function generateDistrict(district, seed) {
  const random = makeSeededRandom(seed);
  const maze = {
    cols: district.cols, rows: district.rows,
    cells: carveMaze(random, district.cols, district.rows, district.braid),
    oneWays: new Map(), tolls: new Set(),
  };
  const start = cellIndex(maze, 0, maze.rows - 1);
  const taken = new Set([start]);
  const exit = farCells(maze, start, 1, random, taken)[0];
  taken.add(exit);
  const parcelHouses = farCells(maze, start, district.parcels, random, taken);
  parcelHouses.forEach((c) => taken.add(c));

  // Open edges that are not on the critical spine become one-ways and tolls.
  const openEdges = [];
  for (let i = 0; i < maze.cells.length; i++) {
    for (const step of openNeighbours(maze, i, false)) {
      if (i < step.index) openEdges.push([i, step.index]);
    }
  }
  shuffleInPlace(random, openEdges);
  let cursor = 0;
  for (let n = 0; n < district.oneWays && cursor < openEdges.length; n++, cursor++) {
    const [a, b] = openEdges[cursor];
    maze.oneWays.set(edgeKey(a, b), random() < 0.5 ? a : b);
  }
  for (let n = 0; n < district.tolls && cursor < openEdges.length; n++, cursor++) {
    const [a, b] = openEdges[cursor];
    maze.tolls.add(edgeKey(a, b));
  }
  // Guarantee the round can be finished following the arrows: drop one-ways
  // until every parcel house and the exit are reachable in sequence.
  const targets = [...parcelHouses, exit];
  let guard = 0;
  while (guard++ < 200) {
    let from = start, ok = true;
    for (const target of targets) {
      if (bfsDistances(maze, from, true)[target] === -1) { ok = false; break; }
      from = target;
    }
    if (ok || maze.oneWays.size === 0) break;
    const keys = [...maze.oneWays.keys()];
    maze.oneWays.delete(keys[Math.floor(random() * keys.length)]);
  }

  const deadEnds = new Set();
  maze.cells.forEach((cell, i) => {
    if (cell.walls.filter((w) => !w).length === 1 && !taken.has(i)) deadEnds.add(i);
  });

  const scatter = (count) => {
    const spots = [];
    let tries = 0;
    while (spots.length < count && tries++ < 600) {
      const i = randomInt(random, 0, maze.cells.length - 1);
      if (!taken.has(i) && !spots.includes(i)) spots.push(i);
    }
    spots.forEach((s) => taken.add(s));
    return spots;
  };

  return {
    ...maze, start, exit, parcelHouses, deadEnds,
    stamps: new Set(scatter(district.stamps)),
    ladders: new Set(scatter(district.ladders)),
    trams: findTramAvenues(maze, random, district.trams),
    seed,
  };
}
