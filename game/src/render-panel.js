// The paper panel beside the city: dawn timer and step count big enough to
// read shrunk, the parcel checklist, tools, the ink-filling minimap, a
// legend, and the menu / pause / cleared / lost overlays.

import { PANEL, BOARD, PALETTE, FONT_DISPLAY, FONT_UI } from './config-palette.js';
import { cellXY } from './maze-generator.js';
import { DISTRICTS } from './districts.js';

function roundedRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

export function formatClock(seconds) {
  const s = Math.max(0, Math.ceil(seconds));
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
}

function label(ctx, text, x, y, colour = PALETTE.muted) {
  ctx.fillStyle = colour;
  ctx.font = `700 13px ${FONT_UI}`;
  ctx.textAlign = 'left'; ctx.textBaseline = 'middle';
  ctx.fillText(text, x, y);
}

function drawMinimap(ctx, game, x, y, w, h) {
  const { maze } = game;
  const cw = w / maze.cols, ch = h / maze.rows;
  ctx.fillStyle = PALETTE.roof;
  roundedRect(ctx, x - 4, y - 4, w + 8, h + 8, 8);
  ctx.fill();
  for (let i = 0; i < maze.cells.length; i++) {
    const { x: cx, y: cy } = cellXY(maze, i);
    ctx.fillStyle = game.explored.has(i) ? '#f7e8bd' : 'rgba(244,234,210,0.16)';
    ctx.fillRect(x + cx * cw + 0.5, y + cy * ch + 0.5, cw - 1, ch - 1);
  }
  const dot = (cell, colour, r) => {
    const { x: cx, y: cy } = cellXY(maze, cell);
    ctx.fillStyle = colour;
    ctx.beginPath();
    ctx.arc(x + (cx + 0.5) * cw, y + (cy + 0.5) * ch, r, 0, Math.PI * 2);
    ctx.fill();
  };
  maze.parcelHouses.forEach((cell) => { if (!game.delivered.has(cell)) dot(cell, PALETTE.parcel, 4.5); });
  dot(maze.exit, PALETTE.exit, 5.5);
  dot(game.player.cell, PALETTE.stampBlue, 5);
  ctx.strokeStyle = '#fdfaf0';
  ctx.lineWidth = 1.6;
  const p = cellXY(maze, game.player.cell);
  ctx.beginPath();
  ctx.arc(x + (p.x + 0.5) * cw, y + (p.y + 0.5) * ch, 5, 0, Math.PI * 2);
  ctx.stroke();
}

export function drawSidePanel(ctx, game) {
  const x = PANEL.x, y = PANEL.y, w = PANEL.width;
  ctx.fillStyle = PALETTE.paperPanel;
  roundedRect(ctx, x, y, w, PANEL.height, 16);
  ctx.fill();
  ctx.strokeStyle = PALETTE.streetLine;
  ctx.lineWidth = 2;
  ctx.stroke();
  const inner = x + 22;
  let cy = y + 30;

  label(ctx, 'DAWN IN', inner, cy);
  label(ctx, 'STEPS / PAR', inner + 168, cy);
  cy += 34;
  ctx.font = `bold 52px ${FONT_DISPLAY}`;
  ctx.textAlign = 'left'; ctx.textBaseline = 'middle';
  ctx.fillStyle = game.timeLeft < 30 ? PALETTE.bad : PALETTE.ink;
  ctx.fillText(formatClock(game.timeLeft), inner, cy);
  ctx.fillStyle = PALETTE.ink;
  ctx.fillText(`${game.steps}`, inner + 168, cy);
  ctx.font = `600 24px ${FONT_UI}`;
  ctx.fillStyle = PALETTE.muted;
  ctx.fillText(`/ ${game.parSteps}`, inner + 168 + ctx.measureText(`${game.steps}`).width + 52, cy + 8);
  cy += 36;
  // Dawn bar: the sun eats the bar from the left.
  ctx.fillStyle = PALETTE.paperDeep;
  roundedRect(ctx, inner, cy, w - 44, 12, 6); ctx.fill();
  const fraction = game.district ? game.timeLeft / game.district.seconds : 1;
  ctx.fillStyle = game.timeLeft < 30 ? PALETTE.bad : PALETTE.parcel;
  roundedRect(ctx, inner, cy, Math.max(8, (w - 44) * fraction), 12, 6); ctx.fill();
  cy += 34;

  label(ctx, 'SCORE', inner, cy);
  label(ctx, 'BEST', inner + 168, cy);
  cy += 26;
  ctx.font = `bold 30px ${FONT_UI}`;
  ctx.fillStyle = PALETTE.ink;
  ctx.fillText(game.totalScore.toLocaleString('en-US'), inner, cy);
  ctx.fillStyle = PALETTE.inkSoft;
  ctx.fillText(game.bestScore.toLocaleString('en-US'), inner + 168, cy);
  cy += 36;

  label(ctx, `PARCELS — DELIVER ALL, THEN THE POST OFFICE`, inner, cy);
  cy += 26;
  game.maze.parcelHouses.forEach((cell, n) => {
    const done = game.delivered.has(cell);
    const bx = inner + n * 52;
    ctx.fillStyle = done ? PALETTE.good : PALETTE.parcel;
    roundedRect(ctx, bx, cy - 17, 40, 34, 6); ctx.fill();
    ctx.fillStyle = '#fff7e0';
    ctx.font = `bold 19px ${FONT_UI}`;
    ctx.textAlign = 'center';
    ctx.fillText(done ? '✓' : String(n + 1), bx + 20, cy + 1);
    ctx.textAlign = 'left';
  });
  const open = game.delivered.size >= game.maze.parcelHouses.length;
  ctx.fillStyle = open ? PALETTE.good : PALETTE.exit;
  roundedRect(ctx, inner + game.maze.parcelHouses.length * 52 + 6, cy - 17, 74, 34, 6); ctx.fill();
  ctx.fillStyle = '#fff3e2';
  ctx.font = `bold 16px ${FONT_UI}`;
  ctx.textAlign = 'center';
  ctx.fillText(open ? 'OPEN!' : 'EXIT', inner + game.maze.parcelHouses.length * 52 + 43, cy + 1);
  ctx.textAlign = 'left';
  cy += 44;

  label(ctx, 'MAP — INKS IN AS YOU WALK', inner, cy);
  cy += 16;
  drawMinimap(ctx, game, inner, cy, w - 44, 112);
  cy += 132;

  label(ctx, 'TOOLS', inner, cy);
  cy += 28;
  ctx.font = `600 18px ${FONT_UI}`;
  ctx.fillStyle = PALETTE.ink;
  ctx.fillText(`Stamps ×${game.stampsHeld}  — toll gates take 2`, inner, cy);
  cy += 28;
  ctx.fillText(`Ladders ×${game.laddersHeld}  — walk into a wall to climb`, inner, cy);
  cy += 28;
  ctx.fillText(`Whistles ×${game.whistlesHeld}  — Space freezes trams`, inner, cy);
  cy += 40;

  label(ctx, 'LEGEND', inner, cy);
  cy += 24;
  ctx.font = `600 15.5px ${FONT_UI}`;
  const legend = [
    [PALETTE.parcel, 'parcel house'], [PALETTE.exit, 'post office exit'],
    [PALETTE.tram, 'tram — clip costs 8s'], [PALETTE.oneWay, 'one-way lane'],
    [PALETTE.toll, 'toll gate — 2 stamps'], [PALETTE.stampBlue, 'stamp / you'],
  ];
  legend.forEach(([colour, text], i) => {
    const lx = inner + (i % 2) * 178;
    const ly = cy + Math.floor(i / 2) * 24;
    ctx.fillStyle = colour;
    roundedRect(ctx, lx, ly - 8, 16, 16, 4); ctx.fill();
    ctx.fillStyle = PALETTE.inkSoft;
    ctx.fillText(text, lx + 23, ly + 1);
  });
  cy += 80;

  // District pips.
  DISTRICTS.forEach((_, i) => {
    ctx.fillStyle = i < game.districtIndex ? PALETTE.good
      : i === game.districtIndex ? PALETTE.exit : PALETTE.paperDeep;
    ctx.beginPath();
    ctx.arc(inner + 10 + i * 30, cy, 9, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#fff7e0';
    ctx.font = `bold 11px ${FONT_UI}`;
    ctx.textAlign = 'center';
    ctx.fillText(String(i + 1), inner + 10 + i * 30, cy + 1);
    ctx.textAlign = 'left';
  });
  ctx.font = `600 15px ${FONT_UI}`;
  ctx.fillStyle = PALETTE.muted;
  ctx.fillText('WASD / arrows · click a street · P pause · M mute', inner, cy + 30);
}

export function drawMessageBar(ctx, game) {
  if (!game.message || game.elapsed > game.messageUntil) return;
  const w = BOARD.width - 40;
  ctx.fillStyle = 'rgba(34,48,74,0.92)';
  roundedRect(ctx, BOARD.x + 20, BOARD.y + BOARD.height - 52, w, 40, 10);
  ctx.fill();
  ctx.fillStyle = '#f7e8bd';
  ctx.font = `600 19px ${FONT_UI}`;
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.fillText(game.message, BOARD.x + BOARD.width / 2, BOARD.y + BOARD.height - 31);
}

function overlayCard(ctx, title, lines, footer) {
  ctx.fillStyle = 'rgba(34,48,74,0.55)';
  ctx.fillRect(BOARD.x - 6, BOARD.y - 6, BOARD.width + 12, BOARD.height + 12);
  const w = 620, h = 120 + lines.length * 34 + 70;
  const x = BOARD.x + (BOARD.width - w) / 2;
  const y = BOARD.y + (BOARD.height - h) / 2;
  ctx.fillStyle = PALETTE.paperPanel;
  roundedRect(ctx, x, y, w, h, 18); ctx.fill();
  ctx.strokeStyle = PALETTE.exit;
  ctx.lineWidth = 3; ctx.stroke();
  ctx.fillStyle = PALETTE.ink;
  ctx.font = `bold 42px ${FONT_DISPLAY}`;
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.fillText(title, x + w / 2, y + 56);
  ctx.font = `500 20px ${FONT_UI}`;
  ctx.fillStyle = PALETTE.inkSoft;
  lines.forEach((line, i) => ctx.fillText(line, x + w / 2, y + 112 + i * 34));
  ctx.font = `700 21px ${FONT_UI}`;
  ctx.fillStyle = PALETTE.exit;
  ctx.fillText(footer, x + w / 2, y + h - 42);
}

export function drawOverlay(ctx, game) {
  if (game.screen === 'menu') {
    overlayCard(ctx, 'The Postman\'s Last Round', [
      'Dawn is coming and the parcels are not delivered.',
      'Carry every parcel to its numbered house, then reach',
      'the vermilion post office before the sun is up.',
      'Trams clip you for 8s · dead ends stamp WRONG ADDRESS −5s',
      'One-way lanes, toll gates, ladders and a whistle decide routes.',
      'WASD / arrows or click a street · Space whistle · P pause',
    ], 'Press Enter or click to start District 1');
  } else if (game.screen === 'paused') {
    overlayCard(ctx, 'Paused for tea', [
      `${game.district.name}`,
      `${formatClock(game.timeLeft)} of dawn left · ${game.steps} steps · score ${game.totalScore}`,
    ], 'Press P or Enter to keep walking');
  } else if (game.screen === 'cleared') {
    overlayCard(ctx, `${game.district.name.split(' — ')[0]} cleared!`, [
      `Grade ${game.grade} · ${game.steps} steps (par ${game.parSteps}) · ${formatClock(game.timeLeft)} to spare`,
      `District bonus +${game.lastGain.toLocaleString('en-US')} · total ${game.totalScore.toLocaleString('en-US')}`,
      'The next district is bigger, tighter and tram-richer.',
    ], 'Press Enter for the next district');
  } else if (game.screen === 'lost') {
    overlayCard(ctx, 'The sun beat you', [
      `${game.delivered.size} of ${game.maze.parcelHouses.length} parcels delivered in ${game.steps} steps.`,
      `Score ${game.totalScore.toLocaleString('en-US')} · best ${game.bestScore.toLocaleString('en-US')}`,
      'Whistle the trams still, ladder the long way round,',
      'and never trust a quiet dead end.',
    ], 'Press Enter to walk this district again');
  } else if (game.screen === 'finished') {
    overlayCard(ctx, 'Last round complete!', [
      `Every district delivered. Final score ${game.totalScore.toLocaleString('en-US')}.`,
      `Best ${game.bestScore.toLocaleString('en-US')} · final grade ${game.grade}`,
      'The sorting office can open. Kettle on.',
    ], 'Press Enter to walk the round again');
  }
}
