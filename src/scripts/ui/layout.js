/* After-render hooks: countdowns, the floating rank row and pinned columns on wide screens. */
/* ---------------- after render hooks ---------------- */
let cdTimer = null;
/* Two-column pages: the shorter column stays pinned under the header while the longer one scrolls.
   If the pinned column is taller than the screen, it scrolls on its own with a fade showing there's more. */
function stickCols(id = curTab) {
  const sc = $(`#tab-${id}`); if (!sc || !sc.offsetHeight) return;
  const ab = sc.querySelector('.appbar'), top = (ab ? ab.offsetHeight : 0) + 12;
  sc.style.setProperty('--stick-top', top + 'px'); sc.style.setProperty('--stick-max', Math.max(200, sc.clientHeight - top - 16) + 'px');
  sc.querySelectorAll('.dl-cols, .lg-cols, .grid2').forEach(g => {
    const cols = [...g.children].filter(c => getComputedStyle(c).display !== 'contents' && c.offsetHeight);
    cols.forEach(c => { c.classList.remove('is-stick', 'more'); c.onscroll = null; c.scrollTop = 0; c.style.maxHeight = ''; });
    if (cols.length !== 2 || Math.abs(cols[0].getBoundingClientRect().top - cols[1].getBoundingClientRect().top) > 2) return; // stacked on phones
    const [a, b] = cols; if (Math.abs(a.scrollHeight - b.scrollHeight) < 40) return;
    const short = a.scrollHeight < b.scrollHeight ? a : b;
    // a sticky column can't extend past its grid, so leave room for anything below the grid (notes, padding)
    const sr = sc.getBoundingClientRect(), k = sr.height / sc.offsetHeight || 1; // preview frame may be scaled
    const trailing = Math.max(0, sc.scrollHeight - ((g.getBoundingClientRect().bottom - sr.top) / k + sc.scrollTop));
    short.style.maxHeight = Math.max(200, sc.clientHeight - top - Math.max(16, trailing + 8)) + 'px';
    short.classList.add('is-stick');
    const fade = () => short.classList.toggle('more', short.scrollTop + short.clientHeight < short.scrollHeight - 2);
    short.onscroll = fade; requestAnimationFrame(fade);
  });
}
addEventListener('resize', () => stickCols());
function afterRender(id) {
  requestAnimationFrame(() => stickCols(id));
  clearInterval(cdTimer);
  if (id === 'leagues') {
    const el = $('#cd'); if (el) cdTimer = setInterval(() => { el.textContent = countdown(+el.dataset.to); }, 1000);
    const row = $('#my-row'), st = $('.me-sticky');
    if (row && st) {
      // Show the floating row only while your real row is still below the visible area.
      // Checked from positions on every scroll frame, so fast flings and jumps can't skip it.
      const sc = $('#tab-leagues'); let raf = 0;
      const check = () => {
        raf = 0; if (!row.isConnected) { sc.removeEventListener('scroll', onScroll); return; }
        const below = row.getBoundingClientRect().top >= sc.getBoundingClientRect().bottom - 1;
        const was = !st.classList.contains('hide');
        if (below !== was) { st.classList.toggle('hide', !below); if (below) { st.classList.remove('pop'); void st.offsetWidth; st.classList.add('pop'); } }
      };
      const onScroll = () => { if (!raf) raf = requestAnimationFrame(check); };
      if (sc._lgScroll) sc.removeEventListener('scroll', sc._lgScroll);
      sc._lgScroll = onScroll; sc.addEventListener('scroll', onScroll, { passive: true });
      requestAnimationFrame(check);
    }
  }
}
