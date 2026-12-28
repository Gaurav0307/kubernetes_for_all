'use strict';

(function initThemeBeforePaint() {
  try {
    var saved = localStorage.getItem('k8s4all_theme');
    var theme = saved || (window.matchMedia && window.matchMedia('(prefers-color-scheme: light)').matches ? 'light' : 'dark');
    document.documentElement.setAttribute('data-theme', theme);
    var meta = document.querySelector('meta[name="theme-color"]');
    if (meta) {
      meta.setAttribute('content', theme === 'light' ? '#f8fafc' : '#0b1120');
    }
    var contrast = localStorage.getItem('k8s4all_hc_code');
    if (contrast === '1') {
      document.documentElement.setAttribute('data-code-contrast', 'high');
    }
    var fs = localStorage.getItem('k8s4all_font_scale');
    if (fs) {
      document.documentElement.style.setProperty('--reading-scale', fs);
    }
  } catch (e) {
    document.documentElement.setAttribute('data-theme', 'dark');
  }
})();
