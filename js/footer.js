/* footer.js — the year, and the live "last push" line (fails quietly if GitHub is unreachable) */
(() => {
  document.getElementById('yr').textContent = new Date().getFullYear();

  if (!SITE.showLastPush) return;

  const ago = iso => {
    const s = (Date.now() - new Date(iso)) / 1000;
    return s < 3600 ? Math.max(1, Math.floor(s / 60)) + 'm ago'
         : s < 86400 ? Math.floor(s / 3600) + 'h ago'
         : Math.floor(s / 86400) + 'd ago';
  };

  (async () => {
    try {
      let c = null;
      try { c = JSON.parse(sessionStorage.getItem('push')); } catch (e) {}
      if (!c || Date.now() - c.t > 5 * 60 * 1000) {     // cache for 5 minutes (GitHub rate limit)
        const r = await fetch(`https://api.github.com/users/${SITE.githubUser}/events/public?per_page=30`);
        if (!r.ok) return;
        const ev = (await r.json()).find(e => e.type === 'PushEvent');
        if (!ev) return;
        c = { t: Date.now(), repo: ev.repo.name.split('/').pop(), at: ev.created_at };
        try { sessionStorage.setItem('push', JSON.stringify(c)); } catch (e) {}
      }
      const a = document.getElementById('liveA');
      a.textContent = `last push · ${c.repo} · ${ago(c.at)}`;
      a.href = `https://github.com/${SITE.githubUser}/${c.repo}`;
      document.getElementById('live').classList.add('on');
    } catch (e) {}
  })();
})();
