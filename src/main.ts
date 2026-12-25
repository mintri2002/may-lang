import './style.css';
import { SoundEngine } from './audio/SoundEngine';
import { GameEngine } from './game/GameEngine';
import { loadSave } from './game/save';
import { HudController } from './ui/HudController';

const canvas = document.getElementById('game-canvas') as HTMLCanvasElement | null;
if (!canvas) {
  throw new Error('Missing #game-canvas element');
}

const save = loadSave();
const sound = new SoundEngine(save.muted);

let hud: HudController;

const engine = new GameEngine(canvas, save, sound, {
  onHudUpdate: (snapshot) => hud?.updateHud(snapshot),
  onStratumEnter: (stratum) => hud?.showStratumBanner(stratum),
  onSpecialNotice: (def) => hud?.showSpecialNotice(def),
  onSummary: (summary) => hud?.showSummary(summary),
  onSaveChanged: () => hud?.refreshOpenSheets(),
});

hud = new HudController(save, engine);
engine.start();

// Register Service Worker only on top-level HTTPS origins (Cloudflare Pages),
// skipping itch.io iframes and local HTTP dev servers.
if (
  'serviceWorker' in navigator &&
  window.self === window.top &&
  window.location.protocol === 'https:'
) {
  window.addEventListener('load', () => {
    navigator.serviceWorker.register('./sw.js').catch(() => {});
  });
}
