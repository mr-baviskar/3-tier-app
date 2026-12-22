// Apply the persisted theme before first paint to avoid a flash of the wrong
// theme. Kept as an external, same-origin script (rather than inline) so it is
// allowed by the strict `script-src 'self'` Content Security Policy.
(function () {
  try {
    var stored = null;
    var raw = localStorage.getItem('t3.app');
    if (raw) {
      try {
        stored = JSON.parse(raw).state.theme;
      } catch (e) {
        /* ignore malformed state */
      }
    }
    if (!stored) stored = localStorage.getItem('t3.theme');
    var prefersDark = window.matchMedia('(prefers-color-scheme: dark)').matches;
    var theme = stored === 'light' || stored === 'dark' ? stored : prefersDark ? 'dark' : 'light';
    document.documentElement.dataset.theme = theme;
    document.documentElement.style.colorScheme = theme;
    var meta = document.querySelector('meta[name="theme-color"]');
    if (meta) meta.setAttribute('content', theme === 'dark' ? '#0a0b0e' : '#f7f8fa');
  } catch (e) {
    /* no-op */
  }
})();
