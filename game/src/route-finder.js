// Route finding for click-to-walk and for the par-step count. A toll gate
// costs extra in the search, so a clicked route prefers the free street
// unless the player is carrying stamps and the shortcut is much shorter.

import { openNeighbours, bfsDistances } from './maze-generator.js';

export function findRoute(maze, from, to, stampsHeld) {
  if (from === to) return [];
  const cost = new Map([[from, 0]]);
  const cameFrom = new Map();
  const frontier = [{ index: from, cost: 0 }];
  while (frontier.length) {
    frontier.sort((a, b) => a.cost - b.cost);
    const current = frontier.shift();
    if (current.index === to) break;
    if (current.cost > (cost.get(current.index) ?? Infinity)) continue;
    for (const step of openNeighbours(maze, current.index, true)) {
      const tollCost = step.toll ? (stampsHeld >= 2 ? 3 : 999) : 1;
      const nextCost = current.cost + tollCost;
      if (nextCost < (cost.get(step.index) ?? Infinity)) {
        cost.set(step.index, nextCost);
        cameFrom.set(step.index, current.index);
        frontier.push({ index: step.index, cost: nextCost });
      }
    }
  }
  if (!cameFrom.has(to)) return null;
  const route = [];
  let at = to;
  while (at !== from) { route.unshift(at); at = cameFrom.get(at); }
  return route;
}

export function parStepsForRound(maze) {
  // The honest yardstick: shortest legal walk start -> parcels -> exit,
  // parcels taken in their best order (few enough to try every order).
  // Distances between the key points are measured once, then permuted.
  const points = [maze.start, ...maze.parcelHouses, maze.exit];
  const leg = points.map((from) => {
    const dist = bfsDistances(maze, from, true);
    return points.map((to) => dist[to]);
  });
  const parcelIdx = maze.parcelHouses.map((_, i) => i + 1);
  let best = Infinity;
  for (const order of permutations(parcelIdx)) {
    let from = 0, total = 0, ok = true;
    for (const target of [...order, points.length - 1]) {
      const d = leg[from][target];
      if (d === -1) { ok = false; break; }
      total += d;
      from = target;
    }
    if (ok) best = Math.min(best, total);
  }
  return best === Infinity ? 0 : best;
}

function permutations(list) {
  if (list.length <= 1) return [list];
  const result = [];
  list.forEach((item, i) => {
    const rest = [...list.slice(0, i), ...list.slice(i + 1)];
    for (const tail of permutations(rest)) result.push([item, ...tail]);
  });
  return result;
}
