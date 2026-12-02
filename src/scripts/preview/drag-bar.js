/* Makes the preview bar draggable and remembers its position. */
/* ---------------- draggable preview bar ---------------- */
(() => {
  const bar = $('#preview-bar'), grip = $('#pv-grip'); if (!bar || !grip) return;
  const clampPos = (x, y) => { const r = bar.getBoundingClientRect(); return [Math.max(8, Math.min(innerWidth - r.width - 8, x)), Math.max(8, Math.min(innerHeight - r.height - 8, y))]; };
  const put = (x, y) => { bar.classList.add('placed'); Object.assign(bar.style, { right: 'auto', bottom: 'auto' }); const [cx, cy] = clampPos(x, y); bar.style.left = cx + 'px'; bar.style.top = cy + 'px'; return [cx, cy]; };
  let drag = null;
  grip.addEventListener('pointerdown', e => { const r = bar.getBoundingClientRect(); drag = { dx: e.clientX - r.left, dy: e.clientY - r.top }; grip.setPointerCapture(e.pointerId); bar.classList.add('dragging'); put(r.left, r.top); e.preventDefault(); });
  grip.addEventListener('pointermove', e => { if (drag) put(e.clientX - drag.dx, e.clientY - drag.dy); });
  const end = () => { if (!drag) return; drag = null; bar.classList.remove('dragging'); const r = bar.getBoundingClientRect(); try { localStorage.setItem('gridjoy.pvpos', JSON.stringify([Math.round(r.left), Math.round(r.top)])); } catch (e) { } };
  grip.addEventListener('pointerup', end); grip.addEventListener('pointercancel', end);
  grip.addEventListener('dblclick', () => { bar.classList.remove('placed'); ['left', 'top', 'right', 'bottom'].forEach(p => bar.style[p] = ''); try { localStorage.removeItem('gridjoy.pvpos'); } catch (e) { } });
  addEventListener('resize', () => { if (bar.classList.contains('placed')) { const r = bar.getBoundingClientRect(); put(r.left, r.top); } });
  try { const p = JSON.parse(localStorage.getItem('gridjoy.pvpos') || 'null'); if (p) requestAnimationFrame(() => put(p[0], p[1])); } catch (e) { }
})();
