'use strict';

(function (global) {
  const STORE_KEY = 'k8s4all_state_v1';

  const RANKS = [
    { minXp: 0, title: 'Pod Explorer', badge: 'Explorer', color: '#10b981' },
    { minXp: 400, title: 'Cluster Builder', badge: 'Builder', color: '#3b82f6' },
    { minXp: 1000, title: 'Rollout Captain', badge: 'Captain', color: '#0ea5e9' },
    { minXp: 2000, title: 'YAML Architect', badge: 'Architect', color: '#8b5cf6' },
    { minXp: 3200, title: 'Production SRE', badge: 'SRE', color: '#f59e0b' },
    { minXp: 4500, title: 'Kubernetes Master', badge: 'Master', color: '#ec4899' },
  ];

  function escapeHtml(value) {
    return String(value == null ? '' : value)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  /**
   * Parses inline markdown (`code`, **bold**, *italic*) safely.
   * Code spans are extracted first so asterisks inside code are never touched.
   */
  function renderInlineMd(raw) {
    if (raw == null) return '';
    const tokens = [];
    let safe = escapeHtml(raw);

    // Protect inline code spans first
    safe = safe.replace(/`([^`]+)`/g, (_, code) => {
      const idx = tokens.length;
      tokens.push(`<code class="inline-code">${code}</code>`);
      return `\u0000CODE${idx}\u0000`;
    });

    // Bold (**text**)
    safe = safe.replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>');

    // Italic (*text*) - avoid matching empty or spaces on edges
    safe = safe.replace(/(^|[^*\w])\*([^\s*](?:[^*]*?[^\s*])?)\*(?=[^*\w]|$)/g, '$1<em>$2</em>');

    // Restore code tokens
    safe = safe.replace(/\u0000CODE(\d+)\u0000/g, (_, i) => tokens[Number(i)] || '');
    return safe;
  }

  function highlightCode(code, lang) {
    const escaped = escapeHtml(code || '');
    if (lang === 'yaml' || lang === 'yml') {
      return escaped
        .split('\n')
        .map((line) => {
          if (/^\s*#/.test(line)) return `<span class="tok-comment">${line}</span>`;
          if (/^\s*---\s*$/.test(line)) return `<span class="tok-sep">${line}</span>`;
          return line
            .replace(/^(\s*-\s+)?([A-Za-z0-9_./-]+)(:)(\s*)(.*)$/, (m, dash, key, colon, sp, val) => {
              const d = dash ? `<span class="tok-punct">${dash}</span>` : '';
              let v = val;
              if (/^&quot;.*&quot;$/.test(val) || /^&#39;.*&#39;$/.test(val)) {
                v = `<span class="tok-str">${val}</span>`;
              } else if (/^(true|false|null|None|\d+)$/.test(val.trim())) {
                v = `<span class="tok-num">${val}</span>`;
              } else if (val.trim()) {
                v = `<span class="tok-val">${val}</span>`;
              }
              return `${d}<span class="tok-key">${key}</span><span class="tok-punct">${colon}</span>${sp}${v}`;
            });
        })
        .join('\n');
    }

    if (lang === 'bash' || lang === 'sh') {
      return escaped
        .split('\n')
        .map((line) => {
          if (/^\s*#/.test(line)) return `<span class="tok-comment">${line}</span>`;
          return line
            .replace(/\b(kubectl|helm|k3s|docker|git|curl|nslookup|base64|echo)\b/g, '<span class="tok-cmd">$1</span>')
            .replace(/(\s)(--?[a-zA-Z0-9-]+(?:=[^\s]+)?)/g, '$1<span class="tok-flag">$2</span>');
        })
        .join('\n');
    }
    return escaped;
  }

  function todayISO() {
    const d = new Date();
    const y = d.getFullYear();
    const m = String(d.getMonth() + 1).padStart(2, '0');
    const day = String(d.getDate()).padStart(2, '0');
    return `${y}-${m}-${day}`;
  }

  function defaultState() {
    return {
      learnerName: 'Kubernetes Learner',
      xp: 0,
      completedLessons: [],
      bookmarks: [],
      completedProjects: [],
      completedLabs: [],
      completedDebug: [],
      streakDays: [],
      missedQuizIds: [],
      quizStats: { attempted: 0, correct: 0, bestExam: null },
      readingScale: 1,
      highContrastCode: false,
    };
  }

  function loadState() {
    try {
      const raw = global.localStorage && global.localStorage.getItem(STORE_KEY);
      if (!raw) return defaultState();
      const parsed = JSON.parse(raw);
      return { ...defaultState(), ...parsed, quizStats: { ...defaultState().quizStats, ...(parsed.quizStats || {}) } };
    } catch {
      return defaultState();
    }
  }

  let state = loadState();

  function saveState() {
    try {
      if (global.localStorage) {
        global.localStorage.setItem(STORE_KEY, JSON.stringify(state));
      }
    } catch {
      // Storage quota or privacy mode fallback
    }
    updateHeaderXp();
  }

  function recordActivityDay() {
    const today = todayISO();
    if (!state.streakDays.includes(today)) {
      state.streakDays.push(today);
      if (state.streakDays.length > 90) {
        state.streakDays = state.streakDays.slice(-90);
      }
    }
  }

  function getRank(xp) {
    let current = RANKS[0];
    let next = RANKS[1] || null;
    for (let i = 0; i < RANKS.length; i++) {
      if (xp >= RANKS[i].minXp) {
        current = RANKS[i];
        next = RANKS[i + 1] || null;
      }
    }
    const pct = next ? Math.min(100, Math.round(((xp - current.minXp) / (next.minXp - current.minXp)) * 100)) : 100;
    return { ...current, next, progressPct: pct };
  }

  function computeStreak() {
    const set = new Set(state.streakDays);
    let streak = 0;
    const d = new Date();
    // Allow today or yesterday as start
    if (!set.has(todayISO())) {
      d.setDate(d.getDate() - 1);
    }
    for (let i = 0; i < 90; i++) {
      const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
      if (set.has(key)) {
        streak++;
        d.setDate(d.getDate() - 1);
      } else {
        break;
      }
    }
    return streak;
  }

  function updateHeaderXp() {
    if (typeof document === 'undefined') return;
    const el = document.getElementById('header-xp-value');
    if (el) el.textContent = `${state.xp} XP`;
  }

  const Store = {
    get: () => state,
    save: saveState,
    reset() {
      state = defaultState();
      saveState();
      return state;
    },
    exportJSON() {
      return JSON.stringify({ app: 'Kubernetes for All', version: '1.0.0', exportedAt: new Date().toISOString(), state }, null, 2);
    },
    importJSON(raw) {
      const parsed = JSON.parse(raw);
      const incoming = parsed && parsed.state ? parsed.state : parsed;
      if (!incoming || typeof incoming !== 'object') throw new Error('Invalid backup file format');
      state = {
        ...defaultState(),
        ...incoming,
        completedLessons: Array.isArray(incoming.completedLessons) ? incoming.completedLessons : [],
        bookmarks: Array.isArray(incoming.bookmarks) ? incoming.bookmarks : [],
        completedProjects: Array.isArray(incoming.completedProjects) ? incoming.completedProjects : [],
        completedLabs: Array.isArray(incoming.completedLabs) ? incoming.completedLabs : [],
        completedDebug: Array.isArray(incoming.completedDebug) ? incoming.completedDebug : [],
        streakDays: Array.isArray(incoming.streakDays) ? incoming.streakDays : [],
        missedQuizIds: Array.isArray(incoming.missedQuizIds) ? incoming.missedQuizIds : [],
        quizStats: { ...defaultState().quizStats, ...(incoming.quizStats || {}) },
      };
      saveState();
      return state;
    },
    awardXp(amount) {
      state.xp += Math.max(0, Number(amount) || 0);
      recordActivityDay();
      saveState();
    },
    toggleLessonComplete(slug, xp = 120) {
      const idx = state.completedLessons.indexOf(slug);
      if (idx >= 0) {
        state.completedLessons.splice(idx, 1);
        state.xp = Math.max(0, state.xp - xp);
        saveState();
        return false;
      }
      state.completedLessons.push(slug);
      this.awardXp(xp);
      return true;
    },
    toggleBookmark(slug) {
      const idx = state.bookmarks.indexOf(slug);
      if (idx >= 0) {
        state.bookmarks.splice(idx, 1);
        saveState();
        return false;
      }
      state.bookmarks.push(slug);
      saveState();
      return true;
    },
    completeProject(id, xp = 250) {
      if (state.completedProjects.includes(id)) return false;
      state.completedProjects.push(id);
      this.awardXp(xp);
      return true;
    },
    completeLab(id, xp = 80) {
      if (state.completedLabs.includes(id)) return false;
      state.completedLabs.push(id);
      this.awardXp(xp);
      return true;
    },
    completeDebug(id, xp = 120) {
      if (state.completedDebug.includes(id)) return false;
      state.completedDebug.push(id);
      this.awardXp(xp);
      return true;
    },
    recordQuizAnswer(questionId, isCorrect) {
      state.quizStats.attempted++;
      if (isCorrect) {
        state.quizStats.correct++;
        state.missedQuizIds = state.missedQuizIds.filter((id) => id !== questionId);
        this.awardXp(20);
      } else {
        if (!state.missedQuizIds.includes(questionId)) {
          state.missedQuizIds.push(questionId);
        }
        recordActivityDay();
        saveState();
      }
    },
    recordExamScore(score, total) {
      const pct = Math.round((score / Math.max(1, total)) * 100);
      if (state.quizStats.bestExam == null || pct > state.quizStats.bestExam) {
        state.quizStats.bestExam = pct;
      }
      this.awardXp(pct >= 70 ? 250 : 60);
    },
    setName(name) {
      state.learnerName = (String(name || '').trim() || 'Kubernetes Learner').slice(0, 60);
      saveState();
    },
    setReadingScale(scale) {
      const clamped = Math.max(0.85, Math.min(1.25, Number(scale) || 1));
      state.readingScale = Number(clamped.toFixed(2));
      try {
        localStorage.setItem('k8s4all_font_scale', String(state.readingScale));
        document.documentElement.style.setProperty('--reading-scale', String(state.readingScale));
      } catch { /* ignore */ }
      saveState();
      return state.readingScale;
    },
    setHighContrastCode(enabled) {
      state.highContrastCode = Boolean(enabled);
      try {
        localStorage.setItem('k8s4all_hc_code', enabled ? '1' : '0');
        if (enabled) {
          document.documentElement.setAttribute('data-code-contrast', 'high');
        } else {
          document.documentElement.removeAttribute('data-code-contrast');
        }
      } catch { /* ignore */ }
      saveState();
    },
    getRank: () => getRank(state.xp),
    getStreak: () => computeStreak(),
  };

  function showToast(message, type = 'info') {
    if (typeof document === 'undefined') return;
    const container = document.getElementById('toast-container');
    if (!container) return;
    const el = document.createElement('div');
    el.className = `toast toast-${type}`;
    el.textContent = message;
    container.appendChild(el);
    requestAnimationFrame(() => el.classList.add('show'));
    setTimeout(() => {
      el.classList.remove('show');
      setTimeout(() => el.remove(), 250);
    }, 2600);
  }

  async function copyText(text, label = 'Copied to clipboard') {
    try {
      if (navigator.clipboard && navigator.clipboard.writeText) {
        await navigator.clipboard.writeText(text);
        showToast(label, 'success');
        return true;
      }
    } catch { /* fallback below */ }
    try {
      const ta = document.createElement('textarea');
      ta.value = text;
      ta.style.position = 'fixed';
      ta.style.opacity = '0';
      document.body.appendChild(ta);
      ta.select();
      document.execCommand('copy');
      ta.remove();
      showToast(label, 'success');
      return true;
    } catch {
      showToast('Copy failed — please select manually', 'warning');
      return false;
    }
  }

  function applyTheme(theme) {
    if (typeof document === 'undefined') return;
    const next = theme === 'light' ? 'light' : 'dark';
    document.documentElement.setAttribute('data-theme', next);
    const meta = document.querySelector('meta[name="theme-color"]');
    if (meta) meta.setAttribute('content', next === 'light' ? '#f8fafc' : '#0b1120');
    try {
      localStorage.setItem('k8s4all_theme', next);
    } catch { /* ignore */ }
  }

  function toggleTheme() {
    const current = document.documentElement.getAttribute('data-theme') || 'dark';
    applyTheme(current === 'dark' ? 'light' : 'dark');
  }

  function initPillTabFades(root = document) {
    if (typeof window === 'undefined') return;
    const groups = root.querySelectorAll('.pill-tabs');
    groups.forEach((group) => {
      const updateMask = () => {
        if (window.innerWidth >= 768) {
          group.classList.remove('fade-left', 'fade-right');
          return;
        }
        const canScrollLeft = group.scrollLeft > 4;
        const canScrollRight = group.scrollLeft + group.clientWidth < group.scrollWidth - 4;
        group.classList.toggle('fade-left', canScrollLeft);
        group.classList.toggle('fade-right', canScrollRight);
      };
      group.addEventListener('scroll', updateMask, { passive: true });
      window.addEventListener('resize', updateMask, { passive: true });
      updateMask();
    });
  }

  const Core = {
    escapeHtml,
    renderInlineMd,
    highlightCode,
    Store,
    RANKS,
    getRank,
    showToast,
    copyText,
    applyTheme,
    toggleTheme,
    initPillTabFades,
    updateHeaderXp,
    todayISO,
  };

  global.K8sCore = Core;
  if (typeof module !== 'undefined' && module.exports) {
    module.exports = Core;
  }
})(typeof window !== 'undefined' ? window : globalThis);
