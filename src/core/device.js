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
// iPhones have no vibrate() for web pages, but Safari (iOS 18 and later) gives a light tap of the haptic
// engine when an on/off switch is flipped. So on iPhone, buzz() flips a hidden switch. Nothing is saved.
let hapticSw = null;
function buzz() {
  if (S.settings.tapBuzz === false) return;
  try {
    if (navigator.vibrate) return void navigator.vibrate(12);
    if (
      !/iP(hone|ad|od)/.test(navigator.userAgent) &&
      !(navigator.maxTouchPoints > 1 && /Mac/.test(navigator.platform))
    )
      return;
    if (!hapticSw) {
      hapticSw = document.createElement('label');
      hapticSw.setAttribute('aria-hidden', 'true');
      hapticSw.style.cssText =
        'position:fixed;left:-99px;top:0;width:1px;height:1px;overflow:hidden;opacity:0';
      hapticSw.innerHTML = '<input type="checkbox" switch tabindex="-1">';
      document.body.appendChild(hapticSw);
    }
    hapticSw.click();
  } catch (e) {}
}
