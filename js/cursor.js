/* cursor.js — custom cursor, hover label and the soft glow, all eased */
(() => {
  const root = document.documentElement;
  const cur = document.getElementById('cur');
  const tip = document.getElementById('tip');
  const glow = document.getElementById('glow');
  const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const fine = matchMedia('(hover:hover) and (pointer:fine)').matches;   // mouse/trackpad only

  /* touch screens have no hover, so a first tap on a project shows its description,
     a second tap opens it */
  if (!fine) {
    let armed = null, timer;
    const hide = () => { armed = null; clearTimeout(timer); tip.classList.remove('on'); };
    document.addEventListener('click', e => {
      const a = e.target.closest && e.target.closest('a[data-tip]');
      if (!a) return hide();
      if (armed === a) return hide();                   // second tap: let the link open
      e.preventDefault();
      armed = a;
      tip.textContent = a.dataset.tip;
      tip.classList.add('on');
      clearTimeout(timer);
      timer = setTimeout(hide, 3500);
    });
    addEventListener('scroll', hide, { passive: true });
    return;
  }

  let mx = innerWidth / 2, my = innerHeight / 3;        // real pointer
  let gx = mx, gy = my;                                 // glow (slow)
  let cx = mx, cy = my;                                 // cursor (fast)
  let off = 16, seen = false;                           // label offset, "has the mouse moved yet"

  root.classList.add('cur-on');                         // hides the system cursor

  // the animation loop only runs while something is still moving, then goes to sleep
  let running = false;
  const kick = () => { if (!running) { running = true; requestAnimationFrame(loop); } };

  addEventListener('pointermove', e => {
    mx = e.clientX; my = e.clientY;
    if (!seen) { seen = true; cx = mx; cy = my; }
    cur.classList.add('on');
    if (!reduced) kick();
  }, { passive: true });

  document.addEventListener('pointerleave', () => { cur.classList.remove('on'); tip.classList.remove('on'); });
  document.addEventListener('pointerdown',  () => cur.classList.add('down'));
  document.addEventListener('pointerup',    () => cur.classList.remove('down'));

  // what is under the pointer decides the cursor shape and the label
  document.addEventListener('pointerover', e => {
    const hint = e.target.closest('[data-tip]');
    if (hint) { tip.textContent = hint.dataset.tip; tip.classList.add('on'); } else tip.classList.remove('on');
    const isLink = !!e.target.closest('a'), isBtn = !!e.target.closest('button');
    cur.classList.toggle('link', isLink);
    cur.classList.toggle('btn', isBtn);
    off = isLink ? 34 : isBtn ? 28 : 16;
    if (!reduced) kick();
  });

  if (reduced) {                                        // no easing for people who turned motion off
    addEventListener('pointermove', () => cur.style.transform = `translate(${mx}px,${my}px)`);
    return;
  }

  function loop() {
    gx += (mx - gx) * .06; gy += (my - gy) * .06;
    cx += (mx - cx) * .3;  cy += (my - cy) * .3;
    glow.style.transform = `translate(${gx}px,${gy}px)`;
    cur.style.transform  = `translate(${cx}px,${cy}px)`;
    tip.style.transform  = `translate(${cx + off}px,${cy + off}px)`;
    const moving = Math.abs(mx - gx) + Math.abs(my - gy) + Math.abs(mx - cx) + Math.abs(my - cy) > .2;
    if (moving) requestAnimationFrame(loop); else running = false;
  }
  kick();
})();
