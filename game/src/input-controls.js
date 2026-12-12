// Keyboard and mouse: WASD/arrows walk, click inks a route to that street,
// Space blows the whistle, P pauses, M mutes, Enter advances screens.

import { pressDirection, clickToWalk, blowWhistle, startDistrict } from './game-state.js';
import { boardGeometry } from './render-city.js';
import { unlockAudio, toggleMute } from './audio-sfx.js';

const KEY_DIRS = {
  ArrowUp: 0, KeyW: 0, ArrowRight: 1, KeyD: 1,
  ArrowDown: 2, KeyS: 2, ArrowLeft: 3, KeyA: 3,
};

export function advanceScreen(game) {
  if (game.screen === 'menu') { game.totalScore = 0; startDistrict(game, 0); }
  else if (game.screen === 'paused') game.screen = 'playing';
  else if (game.screen === 'cleared') startDistrict(game, game.districtIndex + 1);
  else if (game.screen === 'lost') startDistrict(game, game.districtIndex);
  else if (game.screen === 'finished') { game.totalScore = 0; startDistrict(game, 0); }
}

export function attachInput(game, canvas, statusEl) {
  window.addEventListener('keydown', (event) => {
    unlockAudio();
    if (event.code in KEY_DIRS) {
      event.preventDefault();
      pressDirection(game, KEY_DIRS[event.code]);
    } else if (event.code === 'Space') {
      event.preventDefault();
      blowWhistle(game);
    } else if (event.code === 'KeyP' || event.code === 'Escape') {
      if (game.screen === 'playing') game.screen = 'paused';
      else if (game.screen === 'paused') game.screen = 'playing';
    } else if (event.code === 'KeyM') {
      const muted = toggleMute();
      if (statusEl) statusEl.textContent = muted ? 'Sound off' : 'Sound on';
    } else if (event.code === 'Enter') {
      advanceScreen(game);
    } else if (event.code === 'KeyR' && (game.screen === 'playing' || game.screen === 'paused')) {
      startDistrict(game, game.districtIndex);
    }
  });
  window.addEventListener('keyup', (event) => {
    if (event.code in KEY_DIRS && game.heldDir === KEY_DIRS[event.code]) game.heldDir = null;
  });
  canvas.addEventListener('pointerdown', (event) => {
    unlockAudio();
    if (game.screen !== 'playing') { advanceScreen(game); return; }
    const rect = canvas.getBoundingClientRect();
    const px = (event.clientX - rect.left) * (canvas.width / rect.width);
    const py = (event.clientY - rect.top) * (canvas.height / rect.height);
    const geo = boardGeometry(game.maze);
    const cx = Math.floor((px - geo.ox) / geo.cell);
    const cy = Math.floor((py - geo.oy) / geo.cell);
    if (cx >= 0 && cy >= 0 && cx < game.maze.cols && cy < game.maze.rows) {
      clickToWalk(game, cy * game.maze.cols + cx);
    }
  });
  document.addEventListener('visibilitychange', () => {
    if (document.hidden && game.screen === 'playing') game.screen = 'paused';
  });
}
