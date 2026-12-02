/* Applies theme, accent, senior mode, board theme and number font. */
/* ---------------- theme / settings application ---------------- */
function applySettings() {
  const st = S.settings, root = document.documentElement;
  let theme = st.theme;
  if (theme === 'system') theme = matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
  root.dataset.theme = theme === 'light' ? '' : theme;
  if (theme === 'light') delete root.dataset.theme;
  if (st.accent === 'blue') delete root.dataset.accent; else root.dataset.accent = st.accent;
  root.dataset.senior = st.senior ? 'on' : 'off';
  root.dataset.motion = st.motion === 'reduce' ? 'reduce' : '';
  const ns = { small: .9, medium: 1, large: 1.12, xl: 1.24 }[st.numSize] * (st.senior ? 1.18 : 1);
  root.style.setProperty('--num-scale-board', ns);
  root.dataset.board = S.equip.theme || 'classic';
  const fonts = { rounded: 'ui-rounded, "SF Pro Rounded", -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif', serif: '"New York", Georgia, "Times New Roman", serif', mono: 'ui-monospace, "SF Mono", Menlo, Consolas, monospace' };
  root.style.setProperty('--font-num', fonts[S.equip.font] || fonts.rounded);
  $('#game').classList.toggle('lefty', !!st.lefty);
  const meta = document.querySelector('meta[name="theme-color"]'); if (meta) meta.content = getComputedStyle(root).getPropertyValue('--bg').trim();
}
matchMedia('(prefers-color-scheme: dark)').addEventListener?.('change', () => { if (S.settings.theme === 'system') applySettings(); });
