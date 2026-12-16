// Phone features: beep, vibration on key presses, keeping the screen awake during a run.

let ac = null;
function unlockAudio() {
  try {
    if (!ac) ac = new (window.AudioContext || window.webkitAudioContext)();
    if (ac.state === 'suspended') ac.resume();
  } catch (e) {
    ac = null;
  }
}
function beep() {
  if (!S.settings.beep) return;
  try {
    if (navigator.vibrate) navigator.vibrate([180, 80, 180]);
  } catch (e) {}
  if (!ac) return;
  try {
    [0, 0.22].forEach(d => {
      const o = ac.createOscillator(),
        g = ac.createGain();
      o.frequency.value = 1046;
      g.gain.setValueAtTime(0.0001, ac.currentTime + d);
      g.gain.exponentialRampToValueAtTime(0.4, ac.currentTime + d + 0.02);
      g.gain.exponentialRampToValueAtTime(0.0001, ac.currentTime + d + 0.16);
      o.connect(g);
      g.connect(ac.destination);
      o.start(ac.currentTime + d);
      o.stop(ac.currentTime + d + 0.18);
    });
  } catch (e) {}
}
let wl = null;
// keep the screen on while something is being timed (a gas run, or a soak test when called with true)
async function wake(force) {
  try {
    if ((force || liveRun()) && navigator.wakeLock && !wl) {
      wl = await navigator.wakeLock.request('screen');
      wl.addEventListener('release', () => (wl = null));
    }
  } catch (e) {
    wl = null;
  }
}
function unwake() {
  try {
    if (wl) wl.release();
  } catch (e) {}
  wl = null;
}
function buzz() {
  if (S.settings.tapBuzz === false) return;
  try {
    if (navigator.vibrate) navigator.vibrate(12);
  } catch (e) {}
}
