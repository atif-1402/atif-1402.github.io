/* reveal.js — the text fades in word by word, then each link draws its underline */
(() => {
  let k = 0;                                            // running word number (drives the delay)

  const wrap = node => [...node.childNodes].forEach(child => {
    if (child.nodeType === 3) {                         // text → one <span class="w"> per word
      const frag = document.createDocumentFragment();
      child.textContent.split(/(\s+)/).forEach(part => {
        if (!part.trim()) return frag.appendChild(document.createTextNode(part));
        const s = document.createElement('span');
        s.className = 'w';
        s.textContent = part;
        s.style.setProperty('--k', k++);
        frag.appendChild(s);
      });
      child.replaceWith(frag);
    } else if (child.nodeType === 1) wrap(child);       // elements (links, bold) → go inside
  });

  const prose = document.getElementById('prose');
  wrap(prose);

  // a link's underline starts just after its own last word has appeared
  prose.querySelectorAll('a').forEach(a => {
    const words = a.querySelectorAll('.w');
    if (!words.length) return;
    const last = +words[words.length - 1].style.getPropertyValue('--k');
    a.style.setProperty('--u', (0.2 + last * 0.028 + 0.5).toFixed(2) + 's');
  });
})();
