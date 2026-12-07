/* theme.js — the one colour button (and keyboard shortcuts) */
(() => {
  const root = document.documentElement;
  const themes = SITE.themes;
  const btn = document.getElementById('sw');
  const label = document.getElementById('tn');
  const meta = document.getElementById('tc');           // <meta name="theme-color">
  const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;

  // save = true only when the visitor actually picks a colour (so the default can still change later)
  const apply = (name, save) => {
    root.dataset.theme = name;
    label.textContent = name;
    meta.content = getComputedStyle(root).getPropertyValue('--bg').trim();
    if (save) { try { localStorage.setItem('theme', name); } catch (e) {} }
  };

  // switch scheme; the new colours grow as a circle from (x, y) where supported
  const change = (name, x, y) => {
    if (name === root.dataset.theme) return;
    if (!document.startViewTransition || reduced) return apply(name, true);
    root.style.setProperty('--vx', x + 'px');
    root.style.setProperty('--vy', y + 'px');
    root.classList.add('vt');
    document.startViewTransition(() => apply(name, true)).finished.finally(() => root.classList.remove('vt'));
  };

  const next = (x, y) => change(themes[(themes.indexOf(root.dataset.theme) + 1) % themes.length], x, y);

  apply(themes.includes(root.dataset.theme) ? root.dataset.theme : SITE.defaultTheme, false);

  btn.addEventListener('click', () => {
    const r = btn.getBoundingClientRect();
    next(r.right - 20, r.top + r.height / 2);
  });

  addEventListener('keydown', e => {
    if (e.metaKey || e.ctrlKey || e.altKey) return;
    if (e.key === 't' || e.key === 'T') next(innerWidth - 40, 24);
    else if (/^[1-9]$/.test(e.key) && themes[+e.key - 1]) change(themes[+e.key - 1], innerWidth - 40, 24);
  });
})();
