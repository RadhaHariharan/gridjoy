/* Toasts, sounds and haptics. */
/* ---------------- feedback ---------------- */
let actx = null;
function sound(type) {
  if (!S.settings.sound) return;
  try {
    actx = actx || new (window.AudioContext || window.webkitAudioContext)();
    const o = actx.createOscillator(), g = actx.createGain();
    const f = { tap: 660, ok: 880, bad: 220, win: 1046 }[type] || 600;
    o.frequency.value = f; o.type = 'sine'; g.gain.value = .0001;
    o.connect(g); g.connect(actx.destination); o.start();
    g.gain.exponentialRampToValueAtTime(type === 'bad' ? .05 : .03, actx.currentTime + .01);
    g.gain.exponentialRampToValueAtTime(.0001, actx.currentTime + (type === 'win' ? .4 : .12));
    o.stop(actx.currentTime + .45);
  } catch (e) { }
}
function haptic(kind) { if (S.settings.haptics === 'off' || !navigator.vibrate) return; navigator.vibrate(kind === 'bad' ? [18, 40, 18] : S.settings.haptics === 'strong' ? 18 : 8); }
let toastT;
function toast(msg) { const t = $('#toast'); t.textContent = msg; t.classList.add('show'); clearTimeout(toastT); toastT = setTimeout(() => t.classList.remove('show'), 2600); }
