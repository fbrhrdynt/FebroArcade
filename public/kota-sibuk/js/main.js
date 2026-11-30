import { G, init, addScene, startScene, loadSave } from './core.js';
import { unlock } from './audio.js';
import title from './scenes/title.js';
import map from './scenes/map.js';
import build from './scenes/build.js';
import fire from './scenes/fire.js';
import police from './scenes/police.js';
import ambulance from './scenes/ambulance.js';
import garage from './scenes/garage.js';
import reward from './scenes/reward.js';

loadSave();
addScene('title', title); addScene('map', map); addScene('build', build); addScene('fire', fire);
addScene('police', police); addScene('ambulance', ambulance); addScene('garage', garage); addScene('reward', reward);

const start = () => {
  init(document.getElementById('game'));
  G.onFirstInput = () => { unlock(); G.onFirstInput = null; };
  startScene('title');
  document.getElementById('loading')?.remove();
  window.__kota = G; // handy for debugging and automated checks
  window.__kotaScene = (n, p) => startScene(n, p);
};
const fonts = document.fonts && document.fonts.load ? Promise.race([document.fonts.load('800 40px "Baloo 2"'), new Promise((r) => setTimeout(r, 1500))]) : Promise.resolve();
fonts.then(start, start);

document.addEventListener('visibilitychange', () => {
  if (document.hidden && window.speechSynthesis) speechSynthesis.cancel();
});
document.addEventListener('contextmenu', (e) => e.preventDefault());
if ('serviceWorker' in navigator && location.protocol === 'https:') {
  navigator.serviceWorker.register('./sw.js', { scope: './' }).catch(() => {});
}
