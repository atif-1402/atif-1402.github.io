window.SITE = {
  defaultTheme: 'midnight',
  rememberChoice: true,

  themes: ['paper', 'ink', 'mono', 'midnight', 'moss'],

  githubUser: 'atif-1402',
  showLastPush: true
};

document.documentElement.classList.add('js');

(function () {
  var t = null;
  try { if (SITE.rememberChoice) t = localStorage.getItem('theme'); } catch (e) {}
  if (SITE.themes.indexOf(t) < 0) t = SITE.defaultTheme;
  document.documentElement.dataset.theme = t;
})();
