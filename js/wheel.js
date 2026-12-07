/* ════════════════════════════════════════════════════════════════
   wheel.js — the roller.
   Your paragraphs (the text inside <main> in index.html) are cut into lines, every line
   is placed on a cylinder, and the cylinder turns as you scroll.
   ════════════════════════════════════════════════════════════════ */
const WHEEL = {
  radius: 0.5,        // curve strength, as a fraction of the screen height: smaller = tighter bend
  maxRadius: 470,     // px cap so very big screens don't go flat
  fade: 1.25,         // how far round the drum the text stays visible (radians)
  ease: 0.14,         // 0–1: lower = a heavier, floatier wheel
  paragraphGap: 1.6   // empty lines between paragraphs
};

(() => {
  const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const prose  = document.getElementById('prose');
  const wheel  = document.getElementById('wheel');
  const spacer = document.getElementById('spacer');
  const dots   = [...document.querySelectorAll('#rail button')];
  const esc = s => s.replace(/&/g, '&amp;').replace(/</g, '&lt;');

  /* 1 ── read the paragraphs as "atoms": a word (with its punctuation) or a whole link */
  const chunks = p => {
    const out = [];
    const walk = (node, bold) => node.childNodes.forEach(c => {
      if (c.nodeType === 3) c.textContent.split(/(\s+)/).forEach(t => { if (t) out.push(/^\s+$/.test(t) ? { ws: 1 } : { t, bold }); });
      else if (c.nodeName === 'A') out.push({ t: c.textContent.replace(/\s+/g, ' ').trim(), a: c });
      else walk(c, bold || c.nodeName === 'STRONG');
    });
    walk(p, false);
    return out;
  };
  const atomize = list => {
    const out = []; let cur = null;
    list.forEach(c => { if (c.ws) { cur = null; return; } if (!cur) { cur = { parts: [] }; out.push(cur); } cur.parts.push(c); });
    return out;
  };
  const paragraphs = [...prose.querySelectorAll('p')].map(p => atomize(chunks(p)));
  const html = a => a.parts.map(p => p.a ? p.a.outerHTML : p.bold ? `<b>${esc(p.t)}</b>` : esc(p.t)).join('');

  /* 2 ── cut into lines and lay them out along the drum */
  let lines = [], els = [], mids = [], R = 500, S = 0, S0 = 0, range = 0;

  const build = animate => {
    wheel.innerHTML = '';
    wheel.classList.toggle('still', !animate);

    // a hidden copy of the text column, used only to find where lines break
    const probe = document.createElement('div');
    probe.className = 'lc';
    probe.style.cssText = 'position:absolute;left:0;right:0;top:0;visibility:hidden';
    const pp = document.createElement('p'); pp.className = 'lp'; pp.style.whiteSpace = 'normal';
    probe.appendChild(pp); wheel.appendChild(probe);

    const pitch = parseFloat(getComputedStyle(pp).lineHeight);          // height of one line
    R = reduced ? 1e5 : Math.min(innerHeight * WHEEL.radius, WHEEL.maxRadius);

    let cursor = 0, k = 0; lines = []; mids = [];
    paragraphs.forEach(atoms => {
      pp.innerHTML = atoms.map(a => `<span style="display:inline-block">${html(a)}</span>`).join(' ');
      const groups = []; let top = null;
      [...pp.children].forEach((s, i) => {
        if (top === null || Math.abs(s.offsetTop - top) > 4) { groups.push([]); top = s.offsetTop; }
        groups[groups.length - 1].push(atoms[i]);
      });
      const first = cursor;
      groups.forEach(g => { lines.push({ atoms: g, s: cursor }); cursor += pitch; });
      mids.push((first + cursor - pitch) / 2);                           // the middle of this paragraph
      cursor += pitch * WHEEL.paragraphGap;
    });
    probe.remove();

    els = lines.map(L => {
      const el = document.createElement('div');
      el.className = 'ln3d';
      el.style.height = pitch + 'px';
      el.style.marginTop = (-pitch / 2) + 'px';
      const inner = L.atoms.map(a => {
        const i = k++; let h = html(a);
        if (a.parts.some(p => p.a)) h = h.replace('<a ', `<a style="--u:${animate ? (0.2 + i * 0.028 + 0.5).toFixed(2) : 0}s" `);
        return `<span class="w" style="--k:${i}">${h}</span>`;
      }).join(' ');
      el.innerHTML = `<div class="lc"><p class="lp" style="line-height:${pitch}px">${inner}</p></div>`;
      wheel.appendChild(el);
      return el;
    });
    wheel.querySelectorAll('a').forEach(a => a.tabIndex = -1);          // keyboard users use the readable copy in <main>

    S0 = mids[0];
    range = mids[mids.length - 1] - S0;
    spacer.style.height = (range + innerHeight) + 'px';                  // gives the page its scroll length
    spacer.innerHTML = mids.map(m => `<i style="top:${(m - S0).toFixed(0)}px"></i>`).join('');   // snap points
    S = scrollY + S0;
  };

  /* 3 ── turn the drum (the loop sleeps once the drum has stopped, and wakes on scroll) */
  let active = -1, running = false;
  const kick = () => { if (!running) { running = true; requestAnimationFrame(tick); } };
  const tick = () => {
    const target = scrollY + S0;
    S += (target - S) * (reduced ? 1 : WHEEL.ease);
    const settled = Math.abs(target - S) < 0.05;
    if (settled) S = target;
    for (let j = 0; j < lines.length; j++) {
      const th = (lines[j].s - S) / R, ath = Math.abs(th), el = els[j];
      const op = ath > 1.4 ? 0 : Math.max(0, 1 - Math.pow(ath / WHEEL.fade, 1.7));
      if (op < .01) { if (el.style.visibility !== 'hidden') el.style.visibility = 'hidden'; continue; }
      el.style.visibility = 'visible';
      el.style.opacity = op.toFixed(3);
      el.style.transform = `translate3d(0,${(R * Math.sin(th)).toFixed(1)}px,${(R * (Math.cos(th) - 1)).toFixed(1)}px) rotateX(${(-th * 57.2958).toFixed(2)}deg)`;
    }
    let best = 0, bd = 1e9;
    mids.forEach((m, i) => { const d = Math.abs(m - S); if (d < bd) { bd = d; best = i; } });
    if (best !== active) { active = best; dots.forEach((b, i) => b.setAttribute('aria-current', i === best)); }
    if (settled) running = false; else requestAnimationFrame(tick);
  };
  addEventListener('scroll', kick, { passive: true });

  dots.forEach((b, i) => b.addEventListener('click', () => scrollTo({ top: mids[i] - S0, behavior: 'smooth' })));

  // rebuild when the window size changes, keeping your place.
  // on phones the address bar sliding in/out fires "resize" while scrolling, so there only a width change counts
  const coarse = matchMedia('(pointer:coarse)').matches;
  let timer, lastW = innerWidth;
  addEventListener('resize', () => {
    clearTimeout(timer);
    timer = setTimeout(() => {
      if (coarse && innerWidth === lastW) return;
      lastW = innerWidth;
      const f = range ? scrollY / range : 0; build(false); scrollTo(0, f * range); kick();
    }, 200);
  });

  // keyboard: the real links live in the hidden <main>; when one gets focus, bring its twin on the wheel
  // into view and ring it, so tabbing is visible
  let ringed = null;
  prose.addEventListener('focusin', e => {
    const a = e.target.closest && e.target.closest('a');
    if (!a) return;
    const twin = wheel.querySelectorAll('a')[[...prose.querySelectorAll('a')].indexOf(a)];
    if (!twin) return;
    if (ringed) ringed.classList.remove('kf');
    ringed = twin; twin.classList.add('kf');
    const j = els.findIndex(el => el.contains(twin));
    if (j >= 0) scrollTo({ top: lines[j].s - S0 });
  });
  prose.addEventListener('focusout', () => { if (ringed) { ringed.classList.remove('kf'); ringed = null; } });

  // wait for the fonts (max 1.2 s) so the lines break exactly where they will be shown
  const fontsReady = Promise.race([document.fonts ? document.fonts.ready : Promise.resolve(), new Promise(r => setTimeout(r, 1200))]);
  fontsReady.then(() => { build(true); kick(); });
})();
