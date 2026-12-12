// Draws the dawn city board: ink-navy rooftops, cream streets that ink in
// as the postman walks them, parcel houses, the vermilion post office,
// one-way arrows, toll gates and teal trams on their avenues.

import { BOARD, PALETTE, FONT_DISPLAY, FONT_UI } from './config-palette.js';
import { cellXY, edgeKey, DIRS } from './maze-generator.js';

export function boardGeometry(maze) {
  const cell = Math.min(BOARD.width / maze.cols, BOARD.height / maze.rows);
  return {
    cell,
    ox: BOARD.x + (BOARD.width - cell * maze.cols) / 2,
    oy: BOARD.y + (BOARD.height - cell * maze.rows) / 2,
  };
}

export function cellCentre(geo, x, y) {
  return { px: geo.ox + (x + 0.5) * geo.cell, py: geo.oy + (y + 0.5) * geo.cell };
}

function roundedRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function drawStreets(ctx, game, geo) {
  const { maze } = game;
  const inset = geo.cell * 0.10;
  for (let i = 0; i < maze.cells.length; i++) {
    const { x, y } = cellXY(maze, i);
    const px = geo.ox + x * geo.cell, py = geo.oy + y * geo.cell;
    const explored = game.explored.has(i);
    ctx.fillStyle = explored ? PALETTE.streetInked : PALETTE.streetPale;
    ctx.fillRect(px + inset, py + inset, geo.cell - inset * 2, geo.cell - inset * 2);
    // Corridors to open neighbours, so streets read as one network.
    DIRS.forEach((dir, d) => {
      if (maze.cells[i].walls[d]) return;
      const nx = x + dir.dx, ny = y + dir.dy;
      if (nx < 0 || ny < 0 || nx >= maze.cols || ny >= maze.rows) return;
      ctx.fillRect(
        Math.min(px, px + dir.dx * geo.cell) + (dir.dx === 0 ? inset : geo.cell - inset),
        Math.min(py, py + dir.dy * geo.cell) + (dir.dy === 0 ? inset : geo.cell - inset),
        dir.dx === 0 ? geo.cell - inset * 2 : inset * 2,
        dir.dy === 0 ? geo.cell - inset * 2 : inset * 2,
      );
    });
  }
  // Cobble speckle on inked streets: the map literally fills as you go.
  ctx.fillStyle = PALETTE.streetLine;
  for (const i of game.explored) {
    const { x, y } = cellXY(maze, i);
    const { px, py } = cellCentre(geo, x, y);
    ctx.beginPath();
    ctx.arc(px, py, Math.max(1.6, geo.cell * 0.045), 0, Math.PI * 2);
    ctx.fill();
  }
  // The inked route already walked, as a postman's pencil line.
  if (game.inkedTrail.length > 1) {
    ctx.strokeStyle = 'rgba(49,84,158,0.55)';
    ctx.lineWidth = Math.max(2, geo.cell * 0.07);
    ctx.setLineDash([geo.cell * 0.16, geo.cell * 0.12]);
    ctx.beginPath();
    game.inkedTrail.forEach((cell, n) => {
      const { x, y } = cellXY(maze, cell);
      const { px, py } = cellCentre(geo, x, y);
      if (n === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
    });
    ctx.stroke();
    ctx.setLineDash([]);
  }
}

function drawRooftopTexture(ctx, game, geo) {
  // Chimneys and skylights on the blocks between streets, seeded by cell so
  // the city is stable frame to frame.
  const { maze } = game;
  for (let i = 0; i < maze.cells.length; i++) {
    const { x, y } = cellXY(maze, i);
    const px = geo.ox + x * geo.cell, py = geo.oy + y * geo.cell;
    const hash = ((i * 2654435761) >>> 0) / 4294967296;
    ctx.fillStyle = hash > 0.5 ? PALETTE.roofLight : PALETTE.roof;
    const s = geo.cell * 0.16;
    if (hash > 0.35) ctx.fillRect(px + geo.cell * 0.06, py + geo.cell * 0.06, s, s);
    if (hash < 0.65) ctx.fillRect(px + geo.cell * 0.78, py + geo.cell * 0.78, s, s);
    ctx.fillStyle = 'rgba(244,234,210,0.20)';
    if (hash > 0.55) ctx.fillRect(px + geo.cell * 0.80, py + geo.cell * 0.08, s * 0.7, s * 0.7);
  }
}

function drawOneWaysAndTolls(ctx, game, geo) {
  const { maze } = game;
  for (const [key, from] of maze.oneWays) {
    const [a, b] = key.split(':').map(Number);
    const pa = cellXY(maze, a), pb = cellXY(maze, b);
    const mid = cellCentre(geo, (pa.x + pb.x) / 2, (pa.y + pb.y) / 2);
    const dirx = Math.sign((from === a ? pb.x - pa.x : pa.x - pb.x));
    const diry = Math.sign((from === a ? pb.y - pa.y : pa.y - pb.y));
    const s = geo.cell * 0.30;
    ctx.save();
    ctx.translate(mid.px, mid.py);
    ctx.rotate(Math.atan2(diry, dirx));
    ctx.fillStyle = PALETTE.oneWay;
    ctx.beginPath();
    ctx.moveTo(s, 0); ctx.lineTo(-s * 0.5, -s * 0.62); ctx.lineTo(-s * 0.15, 0); ctx.lineTo(-s * 0.5, s * 0.62);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }
  for (const key of maze.tolls) {
    if (game.tollsOpened.has(key)) continue;
    const [a, b] = key.split(':').map(Number);
    const pa = cellXY(maze, a), pb = cellXY(maze, b);
    const mid = cellCentre(geo, (pa.x + pb.x) / 2, (pa.y + pb.y) / 2);
    const horizontal = pa.y === pb.y;
    const w = horizontal ? geo.cell * 0.20 : geo.cell * 0.86;
    const h = horizontal ? geo.cell * 0.86 : geo.cell * 0.20;
    ctx.fillStyle = PALETTE.toll;
    roundedRect(ctx, mid.px - w / 2, mid.py - h / 2, w, h, 3);
    ctx.fill();
    ctx.fillStyle = '#fff7e0';
    ctx.font = `bold ${Math.max(11, geo.cell * 0.34)}px ${FONT_UI}`;
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillText('2', mid.px, mid.py + 1);
  }
}

function drawParcelHouses(ctx, game, geo, now) {
  game.maze.parcelHouses.forEach((cell, n) => {
    const { x, y } = cellXY(game.maze, cell);
    const { px, py } = cellCentre(geo, x, y);
    const done = game.delivered.has(cell);
    const s = geo.cell * 0.72;
    if (!done) {
      const pulse = 1 + Math.sin(now * 3.2 + n) * 0.08;
      ctx.strokeStyle = PALETTE.parcel;
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(px, py, s * 0.72 * pulse, 0, Math.PI * 2);
      ctx.stroke();
    }
    ctx.fillStyle = done ? PALETTE.good : PALETTE.parcel;
    roundedRect(ctx, px - s / 2, py - s / 2, s, s, 5);
    ctx.fill();
    ctx.strokeStyle = done ? '#1f5c39' : PALETTE.parcelDark;
    ctx.lineWidth = 2;
    ctx.stroke();
    ctx.strokeStyle = 'rgba(90,55,0,0.65)';
    ctx.beginPath();
    ctx.moveTo(px - s / 2, py); ctx.lineTo(px + s / 2, py);
    ctx.moveTo(px, py - s / 2); ctx.lineTo(px, py + s / 2);
    ctx.stroke();
    ctx.fillStyle = '#fff7e0';
    ctx.font = `bold ${Math.max(12, geo.cell * 0.40)}px ${FONT_UI}`;
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillText(done ? '✓' : String(n + 1), px, py + 1);
  });
}

function drawExitPostOffice(ctx, game, geo, now) {
  const { x, y } = cellXY(game.maze, game.maze.exit);
  const { px, py } = cellCentre(geo, x, y);
  const open = game.delivered.size >= game.maze.parcelHouses.length;
  const s = geo.cell * 0.92;
  if (open) {
    for (let ring = 0; ring < 3; ring++) {
      const r = s * (0.75 + ring * 0.34) + Math.sin(now * 4 - ring) * 3;
      ctx.strokeStyle = `rgba(217,58,34,${0.75 - ring * 0.22})`;
      ctx.lineWidth = 3.5;
      ctx.beginPath();
      ctx.arc(px, py, r, 0, Math.PI * 2);
      ctx.stroke();
    }
  }
  ctx.fillStyle = PALETTE.exit;
  roundedRect(ctx, px - s / 2, py - s / 2, s, s, 6);
  ctx.fill();
  ctx.strokeStyle = '#8f1f0e';
  ctx.lineWidth = 2.5;
  ctx.stroke();
  // Envelope flap: the post office reads at any size.
  ctx.strokeStyle = '#fff3e2';
  ctx.lineWidth = Math.max(2.5, geo.cell * 0.08);
  ctx.beginPath();
  ctx.moveTo(px - s * 0.34, py - s * 0.22);
  ctx.lineTo(px, py + s * 0.10);
  ctx.lineTo(px + s * 0.34, py - s * 0.22);
  ctx.stroke();
  ctx.fillStyle = '#fff3e2';
  ctx.font = `bold ${Math.max(10, geo.cell * 0.30)}px ${FONT_UI}`;
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.fillText(open ? 'OPEN' : 'EXIT', px, py + s * 0.30);
  // Flag on a pole, waving over the rooftops.
  ctx.strokeStyle = PALETTE.ink;
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(px, py - s / 2);
  ctx.lineTo(px, py - s * 1.15);
  ctx.stroke();
  ctx.fillStyle = open ? PALETTE.good : PALETTE.exitGlow;
  ctx.beginPath();
  ctx.moveTo(px, py - s * 1.15);
  ctx.quadraticCurveTo(px + s * 0.42, py - s * 1.05 + Math.sin(now * 6) * 3, px + s * 0.62, py - s * 0.92);
  ctx.lineTo(px, py - s * 0.82);
  ctx.closePath();
  ctx.fill();
}

function drawPickups(ctx, game, geo) {
  for (const cell of game.maze.stamps) {
    const { x, y } = cellXY(game.maze, cell);
    const { px, py } = cellCentre(geo, x, y);
    const s = geo.cell * 0.44;
    ctx.fillStyle = '#fdfaf0';
    ctx.fillRect(px - s / 2, py - s / 2, s, s);
    ctx.fillStyle = PALETTE.stampBlue;
    ctx.fillRect(px - s / 2 + 3, py - s / 2 + 3, s - 6, s - 6);
    ctx.fillStyle = '#fdfaf0';
    ctx.font = `bold ${Math.max(9, geo.cell * 0.26)}px ${FONT_UI}`;
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillText('✉', px, py + 1);
  }
  for (const cell of game.maze.ladders) {
    const { x, y } = cellXY(game.maze, cell);
    const { px, py } = cellCentre(geo, x, y);
    const w = geo.cell * 0.42, h = geo.cell * 0.66;
    ctx.strokeStyle = PALETTE.toll;
    ctx.lineWidth = Math.max(2.5, geo.cell * 0.08);
    ctx.beginPath();
    ctx.moveTo(px - w / 2, py - h / 2); ctx.lineTo(px - w / 2, py + h / 2);
    ctx.moveTo(px + w / 2, py - h / 2); ctx.lineTo(px + w / 2, py + h / 2);
    for (let rung = 0; rung < 4; rung++) {
      const ry = py - h / 2 + (rung + 0.5) * (h / 4);
      ctx.moveTo(px - w / 2, ry); ctx.lineTo(px + w / 2, ry);
    }
    ctx.stroke();
  }
  for (const cell of game.wrongStamped) {
    const { x, y } = cellXY(game.maze, cell);
    const { px, py } = cellCentre(geo, x, y);
    ctx.strokeStyle = PALETTE.bad;
    ctx.lineWidth = 3;
    const s = geo.cell * 0.26;
    ctx.beginPath();
    ctx.moveTo(px - s, py - s); ctx.lineTo(px + s, py + s);
    ctx.moveTo(px + s, py - s); ctx.lineTo(px - s, py + s);
    ctx.stroke();
  }
}

function drawTrams(ctx, game, geo) {
  for (const tram of game.maze.trams) {
    if (tram.x === undefined) continue;
    const { px, py } = cellCentre(geo, tram.x, tram.y);
    const horizontal = tram.cells.length > 1 &&
      cellXY(game.maze, tram.cells[0]).y === cellXY(game.maze, tram.cells[1]).y;
    const len = geo.cell * 1.25, wid = geo.cell * 0.62;
    const w = horizontal ? len : wid, h = horizontal ? wid : len;
    ctx.fillStyle = 'rgba(27,39,64,0.35)';
    roundedRect(ctx, px - w / 2 + 3, py - h / 2 + 5, w, h, 9);
    ctx.fill();
    ctx.fillStyle = game.tramFreeze > 0 ? '#5aa39e' : PALETTE.tram;
    roundedRect(ctx, px - w / 2, py - h / 2, w, h, 9);
    ctx.fill();
    ctx.strokeStyle = PALETTE.tramDark;
    ctx.lineWidth = 2.5;
    ctx.stroke();
    ctx.fillStyle = '#eaf6ef';
    const windows = 4;
    for (let i = 0; i < windows; i++) {
      const t = (i + 0.5) / windows - 0.5;
      const wx = horizontal ? px + t * (len - 14) : px;
      const wy = horizontal ? py : py + t * (len - 14);
      const ws = geo.cell * 0.20;
      ctx.fillRect(wx - ws / 2, wy - ws / 2, ws, ws);
    }
    ctx.fillStyle = '#fff3c4';
    ctx.beginPath();
    ctx.arc(px + (horizontal ? tram.dir * len * 0.42 : 0), py + (horizontal ? 0 : tram.dir * len * 0.42),
      Math.max(3, geo.cell * 0.09), 0, Math.PI * 2);
    ctx.fill();
  }
}

function drawPostman(ctx, game, geo, now) {
  const p = game.player;
  const { px, py } = cellCentre(geo, p.x, p.y);
  const bob = p.walking ? Math.abs(Math.sin(now * 16)) * geo.cell * 0.06 : 0;
  const blink = game.invulnerable > 0 && Math.floor(now * 12) % 2 === 0;
  ctx.save();
  if (blink) ctx.globalAlpha = 0.45;
  ctx.fillStyle = 'rgba(27,39,64,0.35)';
  ctx.beginPath();
  ctx.ellipse(px, py + geo.cell * 0.30, geo.cell * 0.30, geo.cell * 0.12, 0, 0, Math.PI * 2);
  ctx.fill();
  // Coat, satchel, cap: a postman readable from across the room.
  ctx.fillStyle = PALETTE.stampBlue;
  roundedRect(ctx, px - geo.cell * 0.24, py - geo.cell * 0.18 - bob, geo.cell * 0.48, geo.cell * 0.52, 8);
  ctx.fill();
  ctx.fillStyle = PALETTE.toll;
  roundedRect(ctx, px + p.facing * geo.cell * 0.16 - geo.cell * 0.13, py - geo.cell * 0.02 - bob,
    geo.cell * 0.26, geo.cell * 0.26, 4);
  ctx.fill();
  ctx.fillStyle = '#f2c79b';
  ctx.beginPath();
  ctx.arc(px, py - geo.cell * 0.34 - bob, geo.cell * 0.21, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = PALETTE.exit;
  ctx.beginPath();
  ctx.arc(px, py - geo.cell * 0.40 - bob, geo.cell * 0.22, Math.PI, Math.PI * 2);
  ctx.fill();
  ctx.fillRect(px + (p.facing > 0 ? 0 : -geo.cell * 0.34), py - geo.cell * 0.42 - bob, geo.cell * 0.34, geo.cell * 0.07);
  // Parcels still on his back, stacked mustard squares.
  const carrying = game.maze.parcelHouses.length - game.delivered.size;
  for (let i = 0; i < carrying; i++) {
    const s = geo.cell * 0.20;
    ctx.fillStyle = PALETTE.parcel;
    ctx.fillRect(px - p.facing * geo.cell * 0.34 - s / 2, py - geo.cell * 0.16 - bob - i * s * 0.92, s, s);
    ctx.strokeStyle = PALETTE.parcelDark;
    ctx.lineWidth = 1.5;
    ctx.strokeRect(px - p.facing * geo.cell * 0.34 - s / 2, py - geo.cell * 0.16 - bob - i * s * 0.92, s, s);
  }
  ctx.restore();
}

function drawRouteAndPulse(ctx, game, geo) {
  ctx.fillStyle = PALETTE.stampBlue;
  for (const cell of game.route) {
    const { x, y } = cellXY(game.maze, cell);
    const { px, py } = cellCentre(geo, x, y);
    ctx.beginPath();
    ctx.arc(px, py, Math.max(3, geo.cell * 0.10), 0, Math.PI * 2);
    ctx.fill();
  }
  if (game.whistlePulse > 0) {
    const target = game.maze.parcelHouses.find((c) => !game.delivered.has(c)) ?? game.maze.exit;
    const tp = cellXY(game.maze, target);
    const { px, py } = cellCentre(geo, tp.x, tp.y);
    const pp = cellCentre(geo, game.player.x, game.player.y);
    ctx.strokeStyle = `rgba(217,58,34,${game.whistlePulse})`;
    ctx.lineWidth = 4;
    ctx.setLineDash([10, 8]);
    ctx.beginPath();
    ctx.moveTo(pp.px, pp.py);
    ctx.lineTo(px, py);
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.beginPath();
    ctx.arc(px, py, geo.cell * (1.6 - game.whistlePulse), 0, Math.PI * 2);
    ctx.stroke();
  }
}

export function drawCityBoard(ctx, game, now) {
  const geo = boardGeometry(game.maze);
  ctx.save();
  if (game.shake > 0) {
    ctx.translate((Math.random() - 0.5) * game.shake * 22, (Math.random() - 0.5) * game.shake * 22);
  }
  // Board frame and rooftop field.
  ctx.fillStyle = PALETTE.ink;
  roundedRect(ctx, BOARD.x - 6, BOARD.y - 6, BOARD.width + 12, BOARD.height + 12, 14);
  ctx.fill();
  ctx.fillStyle = PALETTE.roof;
  ctx.fillRect(geo.ox, geo.oy, geo.cell * game.maze.cols, geo.cell * game.maze.rows);
  drawRooftopTexture(ctx, game, geo);
  drawStreets(ctx, game, geo);
  drawOneWaysAndTolls(ctx, game, geo);
  drawPickups(ctx, game, geo);
  drawParcelHouses(ctx, game, geo, now);
  drawExitPostOffice(ctx, game, geo, now);
  drawRouteAndPulse(ctx, game, geo);
  drawTrams(ctx, game, geo);
  drawPostman(ctx, game, geo, now);
  for (const particle of game.particles) {
    const { px, py } = cellCentre(geo, particle.x - 0.5, particle.y - 0.5);
    ctx.globalAlpha = Math.max(0, 1 - particle.age / particle.life);
    ctx.fillStyle = particle.colour;
    ctx.fillRect(px - 3, py - 3, 6, 6);
  }
  ctx.globalAlpha = 1;
  ctx.restore();
  return geo;
}

export function drawBoardTitle(ctx, game) {
  ctx.fillStyle = PALETTE.ink;
  ctx.font = `bold 40px ${FONT_DISPLAY}`;
  ctx.textAlign = 'left'; ctx.textBaseline = 'middle';
  ctx.fillText('The Postman\'s Last Round', BOARD.x, 44);
  ctx.font = `600 17px ${FONT_UI}`;
  ctx.fillStyle = PALETTE.inkSoft;
  ctx.fillText(game.district ? game.district.name : '', BOARD.x + 2, 74);
  // Dawn sun rising over the title, filling as time runs out.
  const sunX = BOARD.x + BOARD.width - 34, sunY = 46;
  ctx.strokeStyle = PALETTE.parcelDark;
  ctx.lineWidth = 3;
  ctx.beginPath(); ctx.arc(sunX, sunY, 20, 0, Math.PI * 2); ctx.stroke();
  const fraction = game.district ? 1 - game.timeLeft / game.district.seconds : 0;
  ctx.fillStyle = PALETTE.parcel;
  ctx.beginPath();
  ctx.arc(sunX, sunY, 17, -Math.PI / 2, -Math.PI / 2 + fraction * Math.PI * 2);
  ctx.lineTo(sunX, sunY);
  ctx.closePath();
  ctx.fill();
}
