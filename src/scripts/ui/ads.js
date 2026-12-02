/* Simulated rewarded ad used for hints, second chances and coins. */
/* ---------------- sample rewarded ad ---------------- */
let tapGuardUntil = 0;
function showAd(reward, onDone) {
  if (G) saveGame();
  const v = $('#ad-veil'); let n = 3;
  const paint = () => {
    v.innerHTML = `<div class="chip" style="background:rgba(255,255,255,.12);color:#fff">Sample rewarded ad · prototype</div>
      <div style="width:min(320px,80%);aspect-ratio:16/9;border-radius:16px;background:repeating-linear-gradient(45deg,#1b1f29 0 14px,#20252f 14px 28px);display:grid;place-items:center;font-size:14px;color:#9aa3b2">Ad creative plays here in the app</div>
      <div style="font-size:15px;max-width:320px;line-height:1.45;color:#cfd5df">Reward: <b style="color:#fff">${reward}</b>. The game was saved before the ad, and it closes automatically after 60 seconds if stuck.</div>
      ${n > 0 ? `<div style="font-size:13px;color:#9aa3b2">Reward unlocks in ${n}s</div>` : `<button class="btn primary" id="ad-claim" style="min-width:200px">Claim reward</button>`}`;
    const b = $('#ad-claim'); if (b) { b.focus(); b.onclick = () => { v.classList.remove('show'); tapGuardUntil = Date.now() + 1000; onDone(); }; }
  };
  v.classList.add('show'); paint();
  const t = setInterval(() => { n--; paint(); if (n <= 0) clearInterval(t); }, 1000);
}
