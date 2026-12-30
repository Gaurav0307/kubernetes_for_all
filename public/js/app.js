'use strict';

(function () {
  const { escapeHtml, renderInlineMd, highlightCode, Store, showToast, copyText, toggleTheme, initPillTabFades, updateHeaderXp } = window.K8sCore;
  const Sim = window.K8sSimulator;
  const Tools = window.K8sTools;
  const Diagrams = window.K8sDiagrams || {};
  const progressBarEl = document.getElementById('reading-progress');
  let activeLessonNav = null;

  const mainEl = document.getElementById('main-content');
  const searchModal = document.getElementById('search-modal');
  const searchInput = document.getElementById('global-search-input');
  const searchResultsEl = document.getElementById('global-search-results');
  const iosModal = document.getElementById('ios-install-modal');

  const cache = {
    curriculum: null,
    lessonsMap: new Map(),
    glossary: null,
    glossaryMap: new Map(),
    cheatsheet: null,
    quizzes: null,
    projects: null,
  };

  let simState = Sim.loadSimState();
  let cmdHistoryIdx = -1;
  let termLog = [
    { kind: 'info', text: 'Welcome to the Kubernetes for All interactive kubectl sandbox!' },
    { kind: 'info', text: 'Try: kubectl get nodes  |  kubectl get pods  |  help  |  Tab to autocomplete  |  && to chain' },
  ];
  let deferredInstallPrompt = null;
  let quizTimerHandle = null;

  async function fetchJSON(url) {
    const resp = await fetch(url);
    if (!resp.ok) throw new Error(`Request failed (${resp.status}) for ${url}`);
    return resp.json();
  }

  async function ensureBaseData() {
    const tasks = [];
    if (!cache.curriculum) tasks.push(fetchJSON('/api/curriculum').then((d) => { cache.curriculum = d; }));
    if (!cache.glossary) tasks.push(fetchJSON('/api/glossary').then((d) => {
      cache.glossary = d.terms;
      cache.glossaryMap = new Map(d.terms.map((t) => [t.id, t]));
    }));
    if (!cache.cheatsheet) tasks.push(fetchJSON('/api/cheatsheet').then((d) => { cache.cheatsheet = d.commands; }));
    if (!cache.quizzes) tasks.push(fetchJSON('/api/quizzes').then((d) => { cache.quizzes = d.questions; }));
    if (!cache.projects) tasks.push(fetchJSON('/api/projects').then((d) => { cache.projects = d.projects; }));
    await Promise.all(tasks);
  }

  async function ensureLesson(slug) {
    if (cache.lessonsMap.has(slug)) return cache.lessonsMap.get(slug);
    const data = await fetchJSON(`/api/lessons/${encodeURIComponent(slug)}`);
    cache.lessonsMap.set(slug, data);
    return data;
  }

  function clearQuizTimer() {
    if (quizTimerHandle) {
      clearInterval(quizTimerHandle);
      quizTimerHandle = null;
    }
  }

  function updateActiveNav(routeKey) {
    document.querySelectorAll('.desktop-nav a').forEach((a) => {
      a.classList.toggle('active', a.dataset.nav === routeKey);
    });
    document.querySelectorAll('.bottom-nav a').forEach((a) => {
      a.classList.toggle('active', a.dataset.bnav === routeKey);
    });
    document.querySelectorAll('.more-footer-link').forEach((a) => {
      a.classList.toggle('active', a.dataset.fnav === routeKey);
    });
  }

  function navigate(path, { replace = false } = {}) {
    clearQuizTimer();
    activeLessonNav = null;
    if (progressBarEl) progressBarEl.style.width = '0%';
    if (replace) {
      history.replaceState({}, '', path);
    } else {
      history.pushState({}, '', path);
    }
    renderRoute();
    window.scrollTo({ top: 0, behavior: 'auto' });
  }

  function renderCodeBlock(code, lang = 'yaml', label) {
    const title = label || lang.toUpperCase();
    return `
      <div class="code-card">
        <div class="code-card-head">
          <span>${escapeHtml(title)}</span>
          <button type="button" class="btn-ghost btn-sm copy-btn" data-copy="${escapeHtml(code)}">Copy</button>
        </div>
        <pre><code>${highlightCode(code, lang)}</code></pre>
      </div>`;
  }

  function bindCopyButtons(root = mainEl) {
    root.querySelectorAll('.copy-btn').forEach((btn) => {
      btn.addEventListener('click', () => {
        copyText(btn.dataset.copy || '', 'Copied!');
      });
    });
  }

  /* ─────────────────────────── VIEW: HOME ─────────────────────────── */
  function renderHome() {
    updateActiveNav('home');
    const c = cache.curriculum;
    const st = Store.get();
    const totalDone = st.completedLessons.length;
    const overallPct = Math.round((totalDone / Math.max(1, c.totalLessons)) * 100);
    const rank = Store.getRank();
    const allSummaries = c.tracks.flatMap((t) => t.lessons);
    const nextLesson = allSummaries.find((l) => !st.completedLessons.includes(l.slug)) || allSummaries[0];

    mainEl.innerHTML = `
      <section class="hero">
        <div class="eyebrow">100% Offline-First PWA · Zero Jargon · CKA / CKAD / CKS</div>
        <h1>Learn <span class="hero-title-grad">Kubernetes</span> From First Pod to Production</h1>
        <p>Every concept, YAML line, and <code>kubectl</code> flag explained in warm, everyday English—with inline diagrams, interactive sandbox labs, a YAML linter, QoS/HPA calculator, broken-YAML puzzles, quizzes, and capstone projects.</p>
        <div class="hero-actions">
          <a href="/learn/${encodeURIComponent(nextLesson.slug)}" data-link class="btn btn-primary">${totalDone > 0 ? 'Continue:' : 'Start:'} ${escapeHtml(nextLesson.title.replace(/`/g, '').slice(0, 32))}${nextLesson.title.replace(/`/g, '').length > 32 ? '…' : ''}</a>
          <a href="/sandbox" data-link class="btn btn-secondary">Launch kubectl Sandbox</a>
          <a href="/builder" data-link class="btn btn-secondary">Open YAML Studio</a>
        </div>
      </section>

      <section class="stats-grid" aria-label="Curriculum overview">
        <div class="stat-card"><div class="stat-value">${c.totalLessons}</div><div class="stat-label">Plain-English Lessons</div></div>
        <div class="stat-card"><div class="stat-value">${c.totalTerms}</div><div class="stat-label">Glossary Terms & Analogies</div></div>
        <div class="stat-card"><div class="stat-value">${c.totalCommands}</div><div class="stat-label">Copy-Ready Commands</div></div>
        <div class="stat-card"><div class="stat-value">${overallPct}%</div><div class="stat-label">Your Progress · ${escapeHtml(rank.badge)}</div></div>
      </section>

      <div class="section-header">
        <div>
          <h2>3 Structured Learning Tracks</h2>
          <p class="page-subtitle">Follow the path step-by-step from containers to hardened GitOps clusters.</p>
        </div>
        <a href="/learn" data-link class="btn btn-secondary btn-sm">View Full Syllabus →</a>
      </div>

      <section class="track-grid" style="margin-bottom:28px;">
        ${c.tracks.map((t) => {
          const done = t.lessons.filter((l) => st.completedLessons.includes(l.slug)).length;
          const pct = Math.round((done / t.lessons.length) * 100);
          return `
            <div class="track-card">
              <div style="display:flex;justify-content:space-between;align-items:center;">
                <span class="badge badge-${escapeHtml(t.id)}">${escapeHtml(t.level)}</span>
                <span style="font-size:0.8rem;color:var(--text-muted);">${t.lessons.length} lessons · ~${t.estimatedMinutes}m</span>
              </div>
              <h3>${renderInlineMd(t.title)}</h3>
              <p style="color:var(--text-muted);font-size:0.9rem;margin:0;flex:1;">${renderInlineMd(t.tagline)}</p>
              <div>
                <div style="display:flex;justify-content:space-between;font-size:0.78rem;color:var(--text-muted);margin-bottom:5px;">
                  <span>${done}/${t.lessons.length} completed</span>
                  <span>${pct}%</span>
                </div>
                <div class="progress-bar"><div class="progress-fill" style="width:${pct}%"></div></div>
              </div>
              <a href="/learn?track=${encodeURIComponent(t.id)}" data-link class="btn btn-secondary btn-sm">Explore ${escapeHtml(t.level)} Track</a>
            </div>`;
        }).join('')}
      </section>

      <div class="section-header">
        <div>
          <h2>Interactive Practice Tools</h2>
          <p class="page-subtitle">Everything runs right inside your browser—zero cloud bill, zero risk.</p>
        </div>
      </div>

      <section class="tools-grid">
        <a href="/sandbox" data-link class="card" style="color:var(--text);text-decoration:none;">
          <span class="badge badge-beginner">Terminal</span>
          <h3 style="margin-top:10px;">kubectl Sandbox</h3>
          <p style="color:var(--text-muted);font-size:0.88rem;margin:0;">6 guided XP labs, 3 real debugging scenarios, Tab autocomplete, and live state inspector.</p>
        </a>
        <a href="/builder?tab=generator" data-link class="card" style="color:var(--text);text-decoration:none;">
          <span class="badge badge-intermediate">Studio</span>
          <h3 style="margin-top:10px;">YAML Generator</h3>
          <p style="color:var(--text-muted);font-size:0.88rem;margin:0;">Production presets, hardening toggles, live security score, copy, download & share.</p>
        </a>
        <a href="/builder?tab=linter" data-link class="card" style="color:var(--text);text-decoration:none;">
          <span class="badge badge-advanced">Analyzer</span>
          <h3 style="margin-top:10px;">YAML Linter</h3>
          <p style="color:var(--text-muted);font-size:0.88rem;margin:0;">Instant rules-based security & reliability audit with line numbers and score.</p>
        </a>
        <a href="/quiz" data-link class="card" style="color:var(--text);text-decoration:none;">
          <span class="badge badge-warn">Exam</span>
          <h3 style="margin-top:10px;">Smart Quizzes</h3>
          <p style="color:var(--text-muted);font-size:0.88rem;margin:0;">30 track questions, Review Missed mode, and a 15-question timed Mock Certification Exam.</p>
        </a>
      </section>
    `;
    document.title = 'Kubernetes for All — Zero to Production Offline Guide';
  }

  /* ─────────────────────────── VIEW: LEARN ─────────────────────────── */
  function renderLearn(params) {
    updateActiveNav('learn');
    const c = cache.curriculum;
    const st = Store.get();
    const activeTrackId = params.get('track') || 'all';
    const activeCert = (params.get('cert') || 'ALL').toUpperCase();

    const tracksToShow = (activeTrackId === 'all' ? c.tracks : c.tracks.filter((t) => t.id === activeTrackId))
      .map((t) => ({
        ...t,
        filteredLessons: activeCert === 'ALL' ? t.lessons : t.lessons.filter((l) => (l.certs || []).includes(activeCert)),
      }))
      .filter((t) => t.filteredLessons.length > 0);

    mainEl.innerHTML = `
      <div class="section-header">
        <div>
          <h1>Kubernetes Curriculum</h1>
          <p class="page-subtitle">${c.totalLessons} bite-sized lessons written so beginners understand every single word, flag, and YAML line.</p>
        </div>
        <a href="/projects" data-link class="btn btn-secondary btn-sm">3 Capstone Projects →</a>
      </div>

      <div class="pill-tabs" role="tablist" aria-label="Filter tracks">
        <button type="button" class="pill-tab ${activeTrackId === 'all' ? 'active' : ''}" data-track="all">All Tracks (${c.totalLessons})</button>
        ${c.tracks.map((t) => `
          <button type="button" class="pill-tab ${activeTrackId === t.id ? 'active' : ''}" data-track="${escapeHtml(t.id)}">${escapeHtml(t.level)} (${t.lessons.length})</button>
        `).join('')}
      </div>

      <div class="pill-tabs" role="group" aria-label="Filter by certification domain" style="margin-top:-8px;">
        ${['ALL', 'CKA', 'CKAD', 'CKS'].map((cert) => `
          <button type="button" class="pill-tab ${activeCert === cert ? 'active' : ''}" data-cert="${cert}">${cert === 'ALL' ? 'All Exams' : cert}</button>
        `).join('')}
      </div>

      ${tracksToShow.map((t) => `
        <section style="margin-bottom:32px;">
          <div style="display:flex;flex-wrap:wrap;align-items:center;justify-content:space-between;gap:10px;margin-bottom:12px;">
            <div>
              <span class="badge badge-${escapeHtml(t.id)}" style="margin-bottom:6px;">${escapeHtml(t.level)} Track</span>
              <h2>${renderInlineMd(t.title)}</h2>
              <p style="color:var(--text-muted);font-size:0.92rem;margin:0;">${renderInlineMd(t.description)}</p>
            </div>
          </div>

          <div class="grid" style="margin-bottom:18px;">
            ${t.filteredLessons.map((l) => {
              const done = st.completedLessons.includes(l.slug);
              return `
                <a href="/learn/${encodeURIComponent(l.slug)}" data-link class="lesson-list-card ${done ? 'done' : ''}">
                  <div style="display:flex;gap:14px;align-items:flex-start;min-width:0;">
                    <span class="lesson-num">${done ? '✓' : l.number}</span>
                    <div style="min-width:0;">
                      <div style="font-weight:700;margin-bottom:2px;">${renderInlineMd(l.title)}</div>
                      <div style="font-size:0.86rem;color:var(--text-muted);margin-bottom:5px;">${renderInlineMd(l.summary)}</div>
                      <div style="display:flex;gap:4px;flex-wrap:wrap;">
                        ${(l.certs || []).map((cert) => `<span class="badge badge-${cert.toLowerCase()}">${cert}</span>`).join('')}
                      </div>
                    </div>
                  </div>
                  <div style="display:flex;flex-direction:column;align-items:flex-end;gap:4px;flex-shrink:0;font-size:0.78rem;color:var(--text-muted);">
                    <span>${l.durationMinutes} min</span>
                    <span class="badge badge-info">+${l.xp} XP</span>
                  </div>
                </a>`;
            }).join('')}
          </div>

          <div class="dos-donts">
            <div>
              <h3 style="margin-bottom:10px;">Common ${escapeHtml(t.level)} Mistakes</h3>
              ${(t.commonMistakes || []).map((m) => `
                <details class="accordion">
                  <summary>${renderInlineMd(m.title)}</summary>
                  <div class="acc-body">
                    <p><strong>Symptom:</strong> ${renderInlineMd(m.symptom)}</p>
                    <p style="margin:0;"><strong>Fix:</strong> ${renderInlineMd(m.fix)}</p>
                  </div>
                </details>`).join('')}
            </div>
            <div>
              <h3 style="margin-bottom:10px;">${escapeHtml(t.level)} Interview Prep Q&amp;A</h3>
              ${(t.interviewPrep || []).map((item) => `
                <details class="accordion">
                  <summary>${renderInlineMd(item.q)}</summary>
                  <div class="acc-body">${renderInlineMd(item.a)}</div>
                </details>`).join('')}
            </div>
          </div>
        </section>
      `).join('')}
    `;

    mainEl.querySelectorAll('.pill-tab[data-track]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const val = btn.dataset.track;
        const cq = activeCert !== 'ALL' ? `&cert=${activeCert}` : '';
        navigate(val === 'all' ? (activeCert !== 'ALL' ? `/learn?cert=${activeCert}` : '/learn') : `/learn?track=${val}${cq}`, { replace: true });
      });
    });
    mainEl.querySelectorAll('.pill-tab[data-cert]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const cert = btn.dataset.cert;
        const tq = activeTrackId !== 'all' ? `track=${activeTrackId}` : '';
        const cq = cert !== 'ALL' ? `cert=${cert}` : '';
        const qs = [tq, cq].filter(Boolean).join('&');
        navigate(qs ? `/learn?${qs}` : '/learn', { replace: true });
      });
    });
    initPillTabFades(mainEl);
    document.title = 'Curriculum · Kubernetes for All';
  }

  /* ─────────────────────────── VIEW: LESSON ─────────────────────────── */
  async function renderLesson(slug) {
    updateActiveNav('learn');
    let lesson;
    try {
      lesson = await ensureLesson(slug);
    } catch {
      mainEl.innerHTML = `<div class="card"><h1>Lesson not found</h1><p>We couldn't find lesson <code>${escapeHtml(slug)}</code>.</p><a href="/learn" data-link class="btn btn-primary">Back to Curriculum</a></div>`;
      return;
    }

    const st = Store.get();
    const isDone = st.completedLessons.includes(lesson.slug);
    const isBookmarked = st.bookmarks.includes(lesson.slug);
    const diagram = Diagrams[lesson.slug] || null;
    activeLessonNav = { prev: lesson.prev ? `/learn/${lesson.prev.slug}` : null, next: lesson.next ? `/learn/${lesson.next.slug}` : null };

    mainEl.innerHTML = `
      <div class="lesson-toolbar">
        <div style="display:flex;align-items:center;gap:8px;flex-wrap:wrap;">
          <a href="/learn?track=${encodeURIComponent(lesson.trackId)}" data-link class="btn btn-secondary btn-sm">← ${escapeHtml(lesson.trackLevel)}</a>
          <span class="badge badge-${escapeHtml(lesson.trackId)}">Lesson ${lesson.order} of ${lesson.totalLessons}</span>
          ${(lesson.certs || []).map((cert) => `<span class="badge badge-${cert.toLowerCase()}">${cert}</span>`).join('')}
          <span style="font-size:0.82rem;color:var(--text-muted);">${lesson.durationMinutes} min · +${lesson.xp} XP · keys <code>j</code>/<code>k</code></span>
        </div>
        <div class="font-controls">
          <button type="button" class="btn-ghost btn-sm" id="font-dec" aria-label="Decrease reading font size">A−</button>
          <button type="button" class="btn-ghost btn-sm" id="font-inc" aria-label="Increase reading font size">A+</button>
          <button type="button" class="btn btn-secondary btn-sm" id="bookmark-btn">${isBookmarked ? '★ Saved' : '☆ Save'}</button>
        </div>
      </div>

      <div class="lesson-layout">
        <article class="lesson-article" id="lesson-swipe-area">
          <h1>${renderInlineMd(lesson.title)}</h1>
          <p class="page-subtitle" style="margin-bottom:16px;">${renderInlineMd(lesson.summary)}</p>

          <section class="card" id="sec-objectives">
            <h3>What You'll Learn</h3>
            <ul style="margin:8px 0 0;padding-left:20px;display:grid;gap:6px;">
              ${lesson.objectives.map((o) => `<li>${renderInlineMd(o)}</li>`).join('')}
            </ul>
          </section>

          <section class="plain-english-box" id="sec-plain">
            <div class="plain-english-label">Start Here · In Plain English</div>
            <p style="margin:0;">${renderInlineMd(lesson.plainEnglish)}</p>
          </section>

          ${diagram ? `
            <figure class="diagram-card" id="sec-diagram">
              <div class="diagram-title">Visual Mental Model · ${escapeHtml(diagram.title)}</div>
              ${diagram.svg}
              <figcaption class="diagram-caption">${escapeHtml(diagram.caption)}</figcaption>
            </figure>` : ''}

          ${lesson.keyTerms && lesson.keyTerms.length ? `
            <section class="key-terms-wrap">
              <div style="font-size:0.78rem;font-weight:700;text-transform:uppercase;letter-spacing:0.06em;color:var(--text-muted);margin-bottom:8px;">Tap Any Key Term for Its Analogy</div>
              <div class="term-pills">
                ${lesson.keyTerms.map((id) => {
                  const t = cache.glossaryMap.get(id);
                  return t ? `<button type="button" class="term-pill" data-term-id="${escapeHtml(id)}" aria-expanded="false">${escapeHtml(t.term)}</button>` : '';
                }).join('')}
              </div>
              <div id="inline-term-popover" class="term-popover" hidden></div>
            </section>` : ''}

          ${lesson.sections.map((sec, idx) => `
            <section id="sec-${idx}" style="margin:26px 0;">
              <h2>${renderInlineMd(sec.heading)}</h2>
              ${sec.body ? `<p>${renderInlineMd(sec.body)}</p>` : ''}
              ${sec.callout ? `
                <div class="callout callout-${escapeHtml(sec.callout.type || 'info')}">
                  <strong class="callout-title">${renderInlineMd(sec.callout.title)}</strong>
                  <span>${renderInlineMd(sec.callout.text)}</span>
                </div>` : ''}
              ${sec.table ? `
                <div class="table-wrap">
                  <table>
                    <thead><tr>${sec.table.headers.map((h) => `<th>${renderInlineMd(h)}</th>`).join('')}</tr></thead>
                    <tbody>${sec.table.rows.map((r) => `<tr>${r.map((cell) => `<td>${renderInlineMd(cell)}</td>`).join('')}</tr>`).join('')}</tbody>
                  </table>
                </div>` : ''}
              ${sec.code ? renderCodeBlock(sec.code, sec.language || 'yaml') : ''}
              ${sec.breakdown && sec.breakdown.length ? `
                <div class="breakdown-box">
                  <div class="breakdown-title">Line-by-Line &amp; Flag Breakdown</div>
                  <ul class="breakdown-list">
                    ${sec.breakdown.map((b) => `<li><span class="breakdown-token">${escapeHtml(b.token)}</span><span>${renderInlineMd(b.desc)}</span></li>`).join('')}
                  </ul>
                </div>` : ''}
            </section>
          `).join('')}

          <section class="protip-card" id="sec-protip">
            <div style="font-size:0.76rem;font-weight:800;text-transform:uppercase;letter-spacing:0.07em;color:#a78bfa;margin-bottom:4px;">Senior Engineer Pro Tip</div>
            <p style="margin:0;">${renderInlineMd(lesson.proTip)}</p>
          </section>

          <section class="dos-donts" id="sec-dos">
            <div class="do-card">
              <h3>✓ Do This</h3>
              <ul>${lesson.dosAndDonts.dos.map((d) => `<li>${renderInlineMd(d)}</li>`).join('')}</ul>
            </div>
            <div class="dont-card">
              <h3>✕ Avoid This</h3>
              <ul>${lesson.dosAndDonts.donts.map((d) => `<li>${renderInlineMd(d)}</li>`).join('')}</ul>
            </div>
          </section>

          <section class="quiz-box" id="sec-quiz">
            <div class="eyebrow" style="margin-bottom:4px;">Quick Check</div>
            <h3>${renderInlineMd(lesson.miniQuiz.question)}</h3>
            <div class="quiz-options">
              ${lesson.miniQuiz.options.map((opt, idx) => `
                <button type="button" class="quiz-option" data-mini-idx="${idx}">${renderInlineMd(opt)}</button>
              `).join('')}
            </div>
            <div id="mini-quiz-feedback" class="quiz-feedback" hidden></div>
          </section>

          <div style="display:flex;flex-wrap:wrap;gap:12px;align-items:center;margin-top:20px;">
            <button type="button" class="btn ${isDone ? 'btn-success' : 'btn-primary'}" id="complete-lesson-btn">
              ${isDone ? '✓ Completed (click to undo)' : `Mark Complete (+${lesson.xp} XP)`}
            </button>
            <a href="/sandbox" data-link class="btn btn-secondary">Practice in Sandbox</a>
          </div>

          <nav class="lesson-nav-footer" aria-label="Lesson navigation">
            ${lesson.prev ? `<a href="/learn/${encodeURIComponent(lesson.prev.slug)}" data-link class="btn btn-secondary">← ${renderInlineMd(lesson.prev.title)}</a>` : '<span></span>'}
            ${lesson.next ? `<a href="/learn/${encodeURIComponent(lesson.next.slug)}" data-link class="btn btn-primary">${renderInlineMd(lesson.next.title)} →</a>` : `<a href="/quiz" data-link class="btn btn-primary">Take Mock Exam →</a>`}
          </nav>
        </article>

        <aside class="lesson-sidebar" aria-label="Lesson outline">
          <div style="font-size:0.75rem;font-weight:800;text-transform:uppercase;letter-spacing:0.08em;color:var(--text-muted);">On This Page</div>
          <ul class="outline-list">
            <li><a href="#sec-objectives">Objectives</a></li>
            <li><a href="#sec-plain">In Plain English</a></li>
            ${lesson.sections.map((s, i) => `<li><a href="#sec-${i}">${renderInlineMd(s.heading)}</a></li>`).join('')}
            <li><a href="#sec-protip">Pro Tip</a></li>
            <li><a href="#sec-dos">Do's &amp; Don'ts</a></li>
            <li><a href="#sec-quiz">Quick Check</a></li>
          </ul>
        </aside>
      </div>
    `;

    bindCopyButtons(mainEl);

    // Inline glossary pill toggle (cleanly toggles off and blurs on second click)
    const popover = document.getElementById('inline-term-popover');
    let activeTermBtn = null;
    mainEl.querySelectorAll('.term-pill').forEach((btn) => {
      btn.addEventListener('click', () => {
        if (activeTermBtn === btn) {
          popover.hidden = true;
          btn.setAttribute('aria-expanded', 'false');
          btn.blur();
          activeTermBtn = null;
          return;
        }
        if (activeTermBtn) activeTermBtn.setAttribute('aria-expanded', 'false');
        const term = cache.glossaryMap.get(btn.dataset.termId);
        if (!term) return;
        popover.innerHTML = `
          <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;margin-bottom:4px;">
            <strong>${escapeHtml(term.term)}</strong>
            <span class="badge badge-info">${escapeHtml(term.category)}</span>
          </div>
          <div style="font-size:0.92rem;">${renderInlineMd(term.definition)}</div>
          <div class="term-analogy">💡 <strong>Analogy:</strong> ${renderInlineMd(term.analogy)}</div>`;
        popover.hidden = false;
        btn.setAttribute('aria-expanded', 'true');
        activeTermBtn = btn;
      });
    });

    // Font scale controls
    document.getElementById('font-dec').addEventListener('click', () => {
      const next = Store.setReadingScale(Store.get().readingScale - 0.08);
      showToast(`Text size ${Math.round(next * 100)}%`);
    });
    document.getElementById('font-inc').addEventListener('click', () => {
      const next = Store.setReadingScale(Store.get().readingScale + 0.08);
      showToast(`Text size ${Math.round(next * 100)}%`);
    });

    // Bookmark button
    document.getElementById('bookmark-btn').addEventListener('click', (e) => {
      const saved = Store.toggleBookmark(lesson.slug);
      e.currentTarget.textContent = saved ? '★ Saved' : '☆ Save';
      showToast(saved ? 'Lesson bookmarked' : 'Bookmark removed', 'success');
    });

    // Mini quiz
    mainEl.querySelectorAll('[data-mini-idx]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const chosen = Number(btn.dataset.miniIdx);
        const correct = lesson.miniQuiz.answerIndex;
        mainEl.querySelectorAll('[data-mini-idx]').forEach((b, i) => {
          b.disabled = true;
          if (i === correct) b.classList.add('correct');
          else if (i === chosen) b.classList.add('wrong');
        });
        const fb = document.getElementById('mini-quiz-feedback');
        fb.hidden = false;
        fb.innerHTML = `<strong>${chosen === correct ? '✓ Spot on!' : 'Not quite!'}</strong> ${renderInlineMd(lesson.miniQuiz.explanation)}`;
      });
    });

    // Complete lesson button
    document.getElementById('complete-lesson-btn').addEventListener('click', (e) => {
      const nowDone = Store.toggleLessonComplete(lesson.slug, lesson.xp);
      e.currentTarget.className = `btn ${nowDone ? 'btn-success' : 'btn-primary'}`;
      e.currentTarget.textContent = nowDone ? '✓ Completed (click to undo)' : `Mark Complete (+${lesson.xp} XP)`;
      showToast(nowDone ? `Lesson complete! +${lesson.xp} XP` : 'Marked incomplete', nowDone ? 'success' : 'info');
    });

    // Touch swipe left/right between lessons
    const swipeArea = document.getElementById('lesson-swipe-area');
    let startX = 0;
    let startY = 0;
    swipeArea.addEventListener('touchstart', (e) => {
      if (e.target.closest('pre, .table-wrap, input, textarea')) return;
      startX = e.changedTouches[0].clientX;
      startY = e.changedTouches[0].clientY;
    }, { passive: true });
    swipeArea.addEventListener('touchend', (e) => {
      if (!startX) return;
      const dx = e.changedTouches[0].clientX - startX;
      const dy = e.changedTouches[0].clientY - startY;
      startX = 0;
      if (Math.abs(dx) > 90 && Math.abs(dy) < 55) {
        if (dx < 0 && lesson.next) navigate(`/learn/${lesson.next.slug}`);
        if (dx > 0 && lesson.prev) navigate(`/learn/${lesson.prev.slug}`);
      }
    }, { passive: true });

    document.title = `${lesson.title} · Kubernetes for All`;
  }

  /* ─────────────────────────── VIEW: SANDBOX ─────────────────────────── */
  function renderSandbox(params) {
    updateActiveNav('sandbox');
    const prefill = params.get('cmd') || '';
    let activeSideTab = 'labs';

    function draw() {
      const st = Store.get();
      mainEl.innerHTML = `
        <div class="section-header">
          <div>
            <h1>Interactive <code>kubectl</code> Sandbox</h1>
            <p class="page-subtitle">Safe simulated cluster with Tab autocomplete, history (<code>↑</code>/<code>↓</code>), <code>&amp;&amp;</code> chaining, ${Sim.GUIDED_LABS.length} XP labs &amp; ${Sim.DEBUG_SCENARIOS.length} CKA/CKAD/CKS debug scenarios.</p>
          </div>
          <button type="button" class="btn btn-danger btn-sm" id="sandbox-reset-btn">Reset Cluster</button>
        </div>

        <div class="sandbox-grid">
          <div class="terminal-card">
            <div class="terminal-bar">
              <span class="term-dots"><span></span><span></span><span></span></span>
              <span>${escapeHtml(simState.context)} · ns: ${escapeHtml(simState.namespace)}</span>
              <button type="button" class="btn-ghost btn-sm" id="term-clear-btn">Clear</button>
            </div>
            <div class="terminal-output" id="term-output">
              ${termLog.map((l) => l.kind === 'cmd'
                ? `<div class="term-line"><span class="term-cmd-echo">$ ${escapeHtml(l.text)}</span></div>`
                : `<div class="term-line term-out-${escapeHtml(l.kind)}">${escapeHtml(l.text)}</div>`
              ).join('')}
            </div>
            <form class="terminal-input-row" id="term-form">
              <span class="term-prompt">${escapeHtml(simState.namespace)} $</span>
              <input id="term-input" class="term-input" type="text" placeholder="kubectl get pods" autocomplete="off" spellcheck="false" value="${escapeHtml(prefill)}">
              <button type="submit" class="btn btn-primary btn-sm">Run</button>
            </form>
            <div style="padding:8px 12px;background:#0b1222;border-top:1px solid #1e293b;display:flex;flex-wrap:wrap;gap:6px;">
              ${['kubectl get nodes', 'kubectl get pods -A', 'kubectl get svc,endpoints', 'kubectl get events', 'help'].map((q) => `
                <button type="button" class="btn-ghost btn-sm quick-cmd-btn" data-cmd="${escapeHtml(q)}" style="font-family:var(--font-mono);font-size:0.74rem;">${escapeHtml(q)}</button>
              `).join('')}
            </div>
          </div>

          <div class="card">
            <div class="pill-tabs" style="margin-bottom:14px;">
              <button type="button" class="pill-tab ${activeSideTab === 'labs' ? 'active' : ''}" data-stab="labs">XP Labs (${st.completedLabs.length}/${Sim.GUIDED_LABS.length})</button>
              <button type="button" class="pill-tab ${activeSideTab === 'debug' ? 'active' : ''}" data-stab="debug">Debug (${st.completedDebug.filter((id) => Sim.DEBUG_SCENARIOS.some((s) => s.id === id)).length}/${Sim.DEBUG_SCENARIOS.length})</button>
              <button type="button" class="pill-tab ${activeSideTab === 'state' ? 'active' : ''}" data-stab="state">Inspector</button>
            </div>
            <div id="sandbox-side-body"></div>
          </div>
        </div>
      `;

      const sideBody = document.getElementById('sandbox-side-body');
      if (activeSideTab === 'labs') {
        sideBody.innerHTML = Sim.GUIDED_LABS.map((lab) => {
          const done = st.completedLabs.includes(lab.id);
          return `
            <div class="lab-item ${done ? 'done' : ''}">
              <div style="display:flex;justify-content:space-between;align-items:center;gap:6px;">
                <strong>${done ? '✓ ' : ''}${escapeHtml(lab.title)}</strong>
                <span class="badge ${done ? 'badge-done' : 'badge-info'}">+${lab.xp} XP</span>
              </div>
              <p style="font-size:0.86rem;margin:6px 0 4px;">${renderInlineMd(lab.prompt)}</p>
              <small style="color:var(--text-muted);">${renderInlineMd(lab.hint)}</small>
            </div>`;
        }).join('');
      } else if (activeSideTab === 'debug') {
        sideBody.innerHTML = Sim.DEBUG_SCENARIOS.map((dbg) => {
          const done = st.completedDebug.includes(dbg.id);
          return `
            <div class="lab-item ${done ? 'done' : ''}">
              <div style="display:flex;justify-content:space-between;align-items:center;gap:6px;">
                <strong>${done ? '✓ ' : ''}${escapeHtml(dbg.title)}</strong>
                <span class="badge badge-warn">+${dbg.xp} XP</span>
              </div>
              <p style="font-size:0.85rem;margin:6px 0;">${renderInlineMd(dbg.symptom)}</p>
              <p style="font-size:0.82rem;color:var(--text-muted);margin:0 0 8px;">${renderInlineMd(dbg.goal)}</p>
              <button type="button" class="btn btn-secondary btn-sm load-dbg-btn" data-dbg="${escapeHtml(dbg.id)}">Load Scenario</button>
            </div>`;
        }).join('');
        sideBody.querySelectorAll('.load-dbg-btn').forEach((btn) => {
          btn.addEventListener('click', () => {
            const sc = Sim.DEBUG_SCENARIOS.find((x) => x.id === btn.dataset.dbg);
            if (!sc) return;
            sc.setup(simState);
            simState.activeDebugId = sc.id;
            Sim.saveSimState(simState);
            termLog.push({ kind: 'warn', text: `[SCENARIO LOADED] ${sc.title}\nHint: ${sc.hint}` });
            showToast(`Loaded debug scenario: ${sc.title}`, 'info');
            draw();
          });
        });
      } else {
        sideBody.innerHTML = `
          <div style="font-size:0.84rem;display:grid;gap:10px;">
            <div><strong>Namespaces (${simState.namespaces.length}):</strong> ${simState.namespaces.map((n) => `<code class="inline-code">${escapeHtml(n)}</code>`).join(' ')}</div>
            <div><strong>Deployments (${simState.deployments.length}):</strong>
              <ul style="margin:6px 0 0;padding-left:18px;">
                ${simState.deployments.map((d) => `<li><code>${escapeHtml(d.name)}</code> — ${d.ready}/${d.replicas} ready (${escapeHtml(d.image)})</li>`).join('')}
              </ul>
            </div>
            <div><strong>Services (${simState.services.length}):</strong>
              <ul style="margin:6px 0 0;padding-left:18px;">
                ${simState.services.map((s) => `<li><code>${escapeHtml(s.name)}</code> (${escapeHtml(s.type)}) :${s.port}→${s.targetPort}</li>`).join('')}
              </ul>
            </div>
            <div><strong>Pods (${simState.pods.length}):</strong>
              <ul style="margin:6px 0 0;padding-left:18px;">
                ${simState.pods.slice(0, 12).map((p) => `<li><code>${escapeHtml(p.name)}</code> [${escapeHtml(p.status)}] ${escapeHtml(p.node)}</li>`).join('')}
              </ul>
            </div>
          </div>`;
      }

      const termOut = document.getElementById('term-output');
      termOut.scrollTop = termOut.scrollHeight;
      const inputEl = document.getElementById('term-input');

      const run = (cmdText) => {
        const res = Sim.runCommand(simState, cmdText);
        res.results.forEach((r) => {
          if (r.type === 'clear') {
            termLog = [];
          } else {
            termLog.push({ kind: 'cmd', text: r.command });
            if (r.output) termLog.push({ kind: r.type === 'ok' ? 'info' : r.type, text: r.output });
          }
        });
        res.newlyCompletedLabs.forEach((lab) => {
          if (Store.completeLab(lab.id, lab.xp)) {
            showToast(`Lab Complete: ${lab.title} (+${lab.xp} XP)!`, 'success');
          }
        });
        res.newlyCompletedDebug.forEach((dbg) => {
          if (Store.completeDebug(dbg.id, dbg.xp)) {
            showToast(`Bug Fixed: ${dbg.title} (+${dbg.xp} XP)!`, 'success');
          }
        });
        cmdHistoryIdx = -1;
        draw();
        const ni = document.getElementById('term-input');
        if (ni) ni.focus();
      };

      document.getElementById('term-form').addEventListener('submit', (e) => {
        e.preventDefault();
        const val = inputEl.value.trim();
        if (!val) return;
        inputEl.value = '';
        run(val);
      });

      inputEl.addEventListener('keydown', (e) => {
        if (e.key === 'Tab') {
          e.preventDefault();
          const matches = Sim.autocomplete(inputEl.value);
          if (matches.length === 1) {
            inputEl.value = matches[0];
          } else if (matches.length > 1) {
            inputEl.value = matches[0];
            termLog.push({ kind: 'info', text: `Suggestions: ${matches.slice(0, 5).join('  |  ')}` });
            draw();
            const ni = document.getElementById('term-input');
            if (ni) { ni.value = matches[0]; ni.focus(); }
          }
        } else if (e.key === 'ArrowUp') {
          e.preventDefault();
          if (!simState.history.length) return;
          if (cmdHistoryIdx === -1) cmdHistoryIdx = simState.history.length - 1;
          else cmdHistoryIdx = Math.max(0, cmdHistoryIdx - 1);
          inputEl.value = simState.history[cmdHistoryIdx];
        } else if (e.key === 'ArrowDown') {
          e.preventDefault();
          if (cmdHistoryIdx === -1) return;
          if (cmdHistoryIdx < simState.history.length - 1) {
            cmdHistoryIdx++;
            inputEl.value = simState.history[cmdHistoryIdx];
          } else {
            cmdHistoryIdx = -1;
            inputEl.value = '';
          }
        }
      });

      mainEl.querySelectorAll('.quick-cmd-btn').forEach((btn) => {
        btn.addEventListener('click', () => run(btn.dataset.cmd));
      });

      document.getElementById('term-clear-btn').addEventListener('click', () => {
        termLog = [];
        draw();
      });

      document.getElementById('sandbox-reset-btn').addEventListener('click', () => {
        simState = Sim.createInitialState();
        Sim.saveSimState(simState);
        termLog = [{ kind: 'success', text: 'Cluster reset to clean default state.' }];
        showToast('Sandbox cluster reset', 'info');
        draw();
      });

      mainEl.querySelectorAll('.pill-tab[data-stab]').forEach((btn) => {
        btn.addEventListener('click', () => {
          activeSideTab = btn.dataset.stab;
          draw();
        });
      });

      initPillTabFades(mainEl);
    }

    draw();
    document.title = 'kubectl Sandbox · Kubernetes for All';
  }

  /* ─────────────────────────── VIEW: STUDIO / BUILDER ─────────────────────────── */
  function renderBuilder(params) {
    updateActiveNav('builder');
    let tab = params.get('tab') || 'generator';
    let genCfg = JSON.parse(JSON.stringify(Tools.GENERATOR_PRESETS['node-api']));
    let activePreset = 'node-api';
    let activeStepIdx = 0;
    let activeChallengeIdx = 0;
    let challengeDrafts = Tools.YAML_CHALLENGES.map((c) => c.broken);
    let calcState = { replicas: 3, cpuReq: 250, memReq: 256, cpuLim: 500, memLim: 512, nodeCpu: 2000, nodeMem: 4096, loadCpu: 280, hpaTarget: 70, minRep: 2, maxRep: 12 };
    let linterSample = `apiVersion: apps/v1
kind: Deployment
metadata:
  name: legacy-app
spec:
  replicas: 1
  template:
    spec:
      containers:
        - name: web
          image: nginx:latest
          securityContext:
            privileged: true`;

    function draw() {
      mainEl.innerHTML = `
        <div class="section-header">
          <div>
            <h1>YAML Studio &amp; Visual Tools</h1>
            <p class="page-subtitle">Generate hardened manifests, apply straight to the Sandbox, lint with line numbers, solve puzzles, simulate QoS/HPA, and visualize traffic.</p>
          </div>
        </div>

        <div class="pill-tabs" role="tablist">
          <button type="button" role="tab" aria-selected="${tab === 'generator'}" class="pill-tab ${tab === 'generator' ? 'active' : ''}" data-btab="generator">Generator</button>
          <button type="button" role="tab" aria-selected="${tab === 'linter'}" class="pill-tab ${tab === 'linter' ? 'active' : ''}" data-btab="linter">YAML Linter</button>
          <button type="button" role="tab" aria-selected="${tab === 'challenges'}" class="pill-tab ${tab === 'challenges' ? 'active' : ''}" data-btab="challenges">Fix YAML</button>
          <button type="button" role="tab" aria-selected="${tab === 'calc'}" class="pill-tab ${tab === 'calc' ? 'active' : ''}" data-btab="calc">QoS &amp; HPA</button>
          <button type="button" role="tab" aria-selected="${tab === 'visualizer'}" class="pill-tab ${tab === 'visualizer' ? 'active' : ''}" data-btab="visualizer">Traffic Flow</button>
          <button type="button" role="tab" aria-selected="${tab === 'composer'}" class="pill-tab ${tab === 'composer' ? 'active' : ''}" data-btab="composer">Composer</button>
        </div>

        <div id="builder-content"></div>
      `;

      const body = document.getElementById('builder-content');

      if (tab === 'generator') {
        const out = Tools.generateManifest(genCfg);
        body.innerHTML = `
          <div class="builder-grid">
            <div class="card">
              <h3>1. Choose Preset &amp; Customize</h3>
              <div style="display:flex;flex-wrap:wrap;gap:6px;margin:10px 0 14px;">
                ${Object.entries(Tools.GENERATOR_PRESETS).map(([k, p]) => `
                  <button type="button" class="btn btn-sm ${activePreset === k ? 'btn-primary' : 'btn-secondary'} preset-btn" data-preset="${k}">${escapeHtml(p.label)}</button>
                `).join('')}
              </div>
              <div class="form-row"><label for="gen-name">App Name</label><input id="gen-name" class="input" value="${escapeHtml(genCfg.name)}"></div>
              <div class="form-row"><label for="gen-ns">Namespace</label><input id="gen-ns" class="input" value="${escapeHtml(genCfg.namespace)}"></div>
              <div class="form-row"><label for="gen-image">Container Image</label><input id="gen-image" class="input" value="${escapeHtml(genCfg.image)}"></div>
              <div style="display:grid;grid-template-columns:1fr 1fr;gap:10px;">
                <div class="form-row"><label for="gen-port">Container Port</label><input id="gen-port" type="number" class="input" value="${genCfg.port}"></div>
                <div class="form-row"><label for="gen-replicas">Replicas</label><input id="gen-replicas" type="number" min="1" max="50" class="input" value="${genCfg.replicas}"></div>
              </div>
              <div class="toggle-grid">
                ${[
                  ['probes', 'Health Probes'],
                  ['resources', 'CPU/RAM Bounds'],
                  ['security', 'SecurityContext'],
                  ['service', 'ClusterIP Service'],
                  ['ingress', 'Ingress + TLS'],
                  ['hpa', 'Autoscaler (HPA)'],
                  ['pdb', 'DisruptionBudget'],
                ].map(([k, label]) => `
                  <label class="toggle-chip">
                    <input type="checkbox" class="gen-opt" data-opt="${k}" ${genCfg.opts[k] ? 'checked' : ''}>
                    <span>${label}</span>
                  </label>
                `).join('')}
              </div>
            </div>

            <div id="gen-preview-col">
              <div class="card" style="margin-bottom:14px;">
                <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:8px;">
                  <strong>Production Readiness Score</strong>
                  <span id="gen-score-badge" class="badge ${out.score >= 85 ? 'badge-beginner' : out.score >= 60 ? 'badge-warn' : 'badge-crit'}">${out.score}/100 · ${out.kindCount} manifests</span>
                </div>
                <div class="progress-bar"><div id="gen-score-fill" class="progress-fill" style="width:${out.score}%"></div></div>
                <div style="font-size:0.78rem;color:var(--text-muted);margin-top:6px;">vs. bare minimum Deployment (${out.baselineScore}/100)</div>
                <div style="display:flex;flex-wrap:wrap;gap:8px;margin-top:12px;">
                  <button type="button" class="btn btn-primary btn-sm" id="gen-apply-sandbox-btn">Apply in Sandbox →</button>
                  <button type="button" class="btn btn-secondary btn-sm" id="gen-copy-btn">Copy YAML</button>
                  <button type="button" class="btn btn-secondary btn-sm" id="gen-heredoc-btn">Copy Heredoc</button>
                  <button type="button" class="btn btn-secondary btn-sm" id="gen-download-btn">Download .yaml</button>
                  <button type="button" class="btn btn-secondary btn-sm" id="gen-share-btn">Share</button>
                </div>
              </div>
              <div id="gen-code-wrap">${renderCodeBlock(out.yaml, 'yaml', `${genCfg.name}.yaml`)}</div>
            </div>
          </div>`;

        let latestOut = out;
        const refreshGenPreview = () => {
          latestOut = Tools.generateManifest(genCfg);
          const badge = document.getElementById('gen-score-badge');
          badge.className = `badge ${latestOut.score >= 85 ? 'badge-beginner' : latestOut.score >= 60 ? 'badge-warn' : 'badge-crit'}`;
          badge.textContent = `${latestOut.score}/100 · ${latestOut.kindCount} manifests`;
          document.getElementById('gen-score-fill').style.width = `${latestOut.score}%`;
          const codeWrap = document.getElementById('gen-code-wrap');
          codeWrap.innerHTML = renderCodeBlock(latestOut.yaml, 'yaml', `${genCfg.name || 'app'}.yaml`);
          bindCopyButtons(codeWrap);
        };

        body.querySelectorAll('.preset-btn').forEach((btn) => {
          btn.addEventListener('click', () => {
            activePreset = btn.dataset.preset;
            genCfg = JSON.parse(JSON.stringify(Tools.GENERATOR_PRESETS[activePreset]));
            draw();
          });
        });
        const syncInput = (id, key, isNum) => {
          const el = document.getElementById(id);
          el.addEventListener('input', () => { genCfg[key] = isNum ? Number(el.value) : el.value; refreshGenPreview(); });
        };
        syncInput('gen-name', 'name');
        syncInput('gen-ns', 'namespace');
        syncInput('gen-image', 'image');
        syncInput('gen-port', 'port', true);
        syncInput('gen-replicas', 'replicas', true);
        body.querySelectorAll('.gen-opt').forEach((chk) => {
          chk.addEventListener('change', () => { genCfg.opts[chk.dataset.opt] = chk.checked; refreshGenPreview(); });
        });
        document.getElementById('gen-apply-sandbox-btn').addEventListener('click', () => {
          const res = Sim.applyYAML(simState, latestOut.yaml);
          termLog.push({ kind: 'cmd', text: `kubectl apply -f ${genCfg.name || 'app'}.yaml` });
          termLog.push({ kind: res.type, text: res.output });
          showToast('Manifest applied to Sandbox cluster!', 'success');
          navigate('/sandbox');
        });
        document.getElementById('gen-copy-btn').addEventListener('click', () => copyText(latestOut.yaml, 'YAML copied!'));
        document.getElementById('gen-heredoc-btn').addEventListener('click', () => copyText(Tools.wrapHeredoc(latestOut.yaml, `${genCfg.name || 'app'}.yaml`), 'Bash heredoc copied!'));
        document.getElementById('gen-download-btn').addEventListener('click', () => {
          const blob = new Blob([latestOut.yaml], { type: 'text/yaml' });
          const url = URL.createObjectURL(blob);
          const a = document.createElement('a');
          a.href = url;
          a.download = `${genCfg.name || 'app'}.yaml`;
          a.click();
          URL.revokeObjectURL(url);
          showToast('Downloaded YAML file', 'success');
        });
        document.getElementById('gen-share-btn').addEventListener('click', async () => {
          if (navigator.share) {
            try { await navigator.share({ title: `${genCfg.name || 'app'}.yaml`, text: latestOut.yaml }); return; } catch { /* cancel */ }
          }
          copyText(latestOut.yaml, 'Copied YAML to share!');
        });
      } else if (tab === 'linter') {
        const res = Tools.lintYAML(linterSample);
        const lineCount = linterSample.split('\n').length;
        const gutterNums = Array.from({ length: lineCount }, (_, i) => i + 1).join('\n');
        body.innerHTML = `
          <div class="builder-grid">
            <div class="card">
              <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:8px;">
                <h3>Paste Kubernetes YAML</h3>
                <span style="font-size:0.78rem;color:var(--text-muted);">Shortcut: <code>Ctrl+Enter</code></span>
              </div>
              <div class="editor-wrap">
                <pre class="editor-gutter" id="lint-gutter" aria-hidden="true">${gutterNums}</pre>
                <textarea id="lint-input" class="yaml-editor" spellcheck="false">${escapeHtml(linterSample)}</textarea>
              </div>
              <div style="display:flex;flex-wrap:wrap;gap:8px;margin-top:12px;">
                <button type="button" class="btn btn-primary btn-sm" id="run-lint-btn">Analyze Manifest</button>
                <button type="button" class="btn btn-secondary btn-sm" id="load-hardened-btn">Load Hardened Sample</button>
                <button type="button" class="btn btn-secondary btn-sm" id="lint-apply-btn">Apply in Sandbox →</button>
              </div>
            </div>
            <div class="card">
              <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:10px;">
                <h3>Audit Score</h3>
                <span class="badge ${res.score >= 85 ? 'badge-beginner' : res.score >= 55 ? 'badge-warn' : 'badge-crit'}" style="font-size:0.9rem;">${res.score}/100</span>
              </div>
              <div class="progress-bar" style="margin-bottom:16px;"><div class="progress-fill" style="width:${res.score}%"></div></div>
              ${res.findings.length === 0
                ? '<div class="callout callout-tip"><strong class="callout-title">Clean Manifest!</strong>Zero security or reliability issues detected by our offline ruleset.</div>'
                : res.findings.map((f) => `
                  <button type="button" class="finding-card" data-jump-line="${f.line}">
                    <div style="display:flex;justify-content:space-between;gap:8px;margin-bottom:4px;">
                      <span class="badge ${f.severity === 'critical' ? 'badge-crit' : f.severity === 'warning' ? 'badge-warn' : 'badge-info'}">${escapeHtml(f.severity.toUpperCase())}</span>
                      <span style="font-family:var(--font-mono);font-size:0.78rem;color:var(--accent);">Jump to Line ${f.line} · ${escapeHtml(f.rule)}</span>
                    </div>
                    <div style="font-size:0.88rem;color:var(--text);">${renderInlineMd(f.message)}</div>
                  </button>`).join('')}
            </div>
          </div>`;

        const ta = document.getElementById('lint-input');
        const gutter = document.getElementById('lint-gutter');
        ta.addEventListener('scroll', () => { gutter.scrollTop = ta.scrollTop; });
        ta.addEventListener('input', () => {
          const n = ta.value.split('\n').length;
          gutter.textContent = Array.from({ length: n }, (_, i) => i + 1).join('\n');
        });
        const runAudit = () => { linterSample = ta.value; draw(); };
        document.getElementById('run-lint-btn').addEventListener('click', runAudit);
        ta.addEventListener('keydown', (e) => { if ((e.ctrlKey || e.metaKey) && e.key === 'Enter') { e.preventDefault(); runAudit(); } });
        document.getElementById('load-hardened-btn').addEventListener('click', () => {
          linterSample = Tools.generateManifest(Tools.GENERATOR_PRESETS['hardened-bank']).yaml;
          draw();
        });
        document.getElementById('lint-apply-btn').addEventListener('click', () => {
          const ap = Sim.applyYAML(simState, ta.value);
          termLog.push({ kind: 'cmd', text: 'kubectl apply -f linter-manifest.yaml' });
          termLog.push({ kind: ap.type, text: ap.output });
          navigate('/sandbox');
        });
        body.querySelectorAll('.finding-card[data-jump-line]').forEach((btn) => {
          btn.addEventListener('click', () => {
            const targetLine = Math.max(1, Number(btn.dataset.jumpLine) || 1);
            const lines = ta.value.split('\n');
            let start = 0;
            for (let i = 0; i < Math.min(targetLine - 1, lines.length); i++) start += lines[i].length + 1;
            const end = start + (lines[targetLine - 1] || '').length;
            ta.focus();
            ta.setSelectionRange(start, end);
            const lh = parseFloat(getComputedStyle(ta).lineHeight) || 21;
            ta.scrollTop = Math.max(0, (targetLine - 3) * lh);
            gutter.scrollTop = ta.scrollTop;
            showToast(`Highlighted line ${targetLine}`, 'info');
          });
        });
      } else if (tab === 'challenges') {
        const ch = Tools.YAML_CHALLENGES[activeChallengeIdx];
        const st = Store.get();
        const done = st.completedDebug.includes(ch.id);
        body.innerHTML = `
          <div class="builder-grid">
            <div class="card">
              <h3>Broken YAML Puzzles</h3>
              <p style="font-size:0.86rem;color:var(--text-muted);">Edit the manifest on the right to fix real production bugs and earn XP.</p>
              <div style="display:grid;gap:8px;margin-top:12px;">
                ${Tools.YAML_CHALLENGES.map((c, idx) => {
                  const solved = st.completedDebug.includes(c.id);
                  return `<button type="button" class="lab-item ${solved ? 'done' : ''}" data-cidx="${idx}" style="text-align:left;cursor:pointer;width:100%;border-color:${idx === activeChallengeIdx ? 'var(--accent)' : ''};">
                    <div style="display:flex;justify-content:space-between;align-items:center;gap:6px;">
                      <strong>${solved ? '✓ ' : ''}${escapeHtml(c.title)}</strong>
                      <span class="badge ${solved ? 'badge-done' : 'badge-info'}">+${c.xp} XP</span>
                    </div>
                    <small style="color:var(--text-muted);">${escapeHtml(c.difficulty)}</small>
                  </button>`;
                }).join('')}
              </div>
            </div>
            <div class="card">
              <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;margin-bottom:8px;">
                <h3 style="margin:0;">${escapeHtml(ch.title)}</h3>
                <span id="chl-status-badge" class="badge ${done ? 'badge-done' : 'badge-warn'}">${done ? 'Solved' : `+${ch.xp} XP`}</span>
              </div>
              <p style="font-size:0.9rem;">${renderInlineMd(ch.prompt)}</p>
              <textarea id="challenge-editor" class="yaml-editor" spellcheck="false">${escapeHtml(challengeDrafts[activeChallengeIdx])}</textarea>
              <div style="display:flex;flex-wrap:wrap;gap:8px;margin-top:12px;">
                <button type="button" class="btn btn-primary btn-sm" id="verify-chl-btn">Verify Fix</button>
                <button type="button" class="btn btn-secondary btn-sm" id="hint-chl-btn">Show Hint</button>
                <button type="button" class="btn btn-ghost btn-sm" id="reset-chl-btn">Reset Puzzle</button>
              </div>
              <div id="chl-feedback" class="quiz-feedback" hidden></div>
            </div>
          </div>`;
        body.querySelectorAll('[data-cidx]').forEach((btn) => {
          btn.addEventListener('click', () => { activeChallengeIdx = Number(btn.dataset.cidx); draw(); });
        });
        const ed = document.getElementById('challenge-editor');
        ed.addEventListener('input', () => { challengeDrafts[activeChallengeIdx] = ed.value; });
        document.getElementById('hint-chl-btn').addEventListener('click', () => {
          const fb = document.getElementById('chl-feedback');
          fb.hidden = false;
          fb.innerHTML = `💡 <strong>Hint:</strong> ${renderInlineMd(ch.hint)}`;
        });
        document.getElementById('reset-chl-btn').addEventListener('click', () => { challengeDrafts[activeChallengeIdx] = ch.broken; draw(); });
        document.getElementById('verify-chl-btn').addEventListener('click', () => {
          const ok = ch.check(ed.value);
          const fb = document.getElementById('chl-feedback');
          fb.hidden = false;
          if (ok) {
            const added = Store.completeDebug(ch.id, ch.xp);
            const badge = document.getElementById('chl-status-badge');
            if (badge) { badge.className = 'badge badge-done'; badge.textContent = 'Solved'; }
            const listBtn = body.querySelector(`[data-cidx="${activeChallengeIdx}"]`);
            if (listBtn) {
              listBtn.classList.add('done');
              const strongEl = listBtn.querySelector('strong');
              if (strongEl && !strongEl.textContent.startsWith('✓ ')) strongEl.textContent = `✓ ${strongEl.textContent}`;
              const bEl = listBtn.querySelector('.badge');
              if (bEl) bEl.className = 'badge badge-done';
            }
            fb.innerHTML = `<strong>✓ Fixed cleanly!</strong>${added ? ` Earned +${ch.xp} XP!` : ' Already solved!'}`;
            showToast(added ? `Challenge solved! +${ch.xp} XP` : 'Verified!', 'success');
          } else {
            fb.innerHTML = `<strong>✕ Not quite fixed yet.</strong> ${renderInlineMd(ch.hint)}`;
          }
        });
      } else if (tab === 'calc') {
        const renderCalcOutput = (sim) => `
          <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:12px;">
            <h3 style="margin:0;">Live Simulation Output</h3>
            <span class="badge ${sim.qos === 'Guaranteed' ? 'badge-beginner' : sim.qos === 'Burstable' ? 'badge-warn' : 'badge-crit'}">QoS: ${sim.qos}</span>
          </div>
          <div class="stats-grid" style="grid-template-columns:repeat(2,minmax(0,1fr));margin-bottom:12px;">
            <div class="stat-card"><div class="stat-value">${sim.podsPerNode}</div><div class="stat-label">Pods fit per 2-CPU / 4Gi node</div></div>
            <div class="stat-card"><div class="stat-value">${sim.nodesNeeded}</div><div class="stat-label">Nodes needed</div></div>
            <div class="stat-card"><div class="stat-value">${sim.currentUtil}%</div><div class="stat-label">Avg CPU vs request</div></div>
            <div class="stat-card"><div class="stat-value" style="color:var(--emerald);">${sim.predictedHpa}</div><div class="stat-label">HPA predicted replicas</div></div>
          </div>
          <div style="font-size:0.82rem;color:var(--text-muted);margin-bottom:6px;">Cluster CPU Reservation (${sim.totalCpuReq}m · ${sim.nodeCpuPct}%)</div>
          <div class="progress-bar" style="margin-bottom:10px;"><div class="progress-fill" style="width:${sim.nodeCpuPct}%"></div></div>
          <div style="font-size:0.82rem;color:var(--text-muted);margin-bottom:6px;">Cluster RAM Reservation (${sim.totalMemReq}Mi · ${sim.nodeMemPct}%)</div>
          <div class="progress-bar"><div class="progress-fill" style="width:${sim.nodeMemPct}%"></div></div>
          <div class="node-pack-bar">
            ${Array.from({ length: Math.max(calcState.replicas, sim.predictedHpa) }, (_, i) =>
              `<span class="pod-block ${i >= calcState.replicas ? 'scaled' : ''}">${i >= calcState.replicas ? '+hpa-' : 'pod-'}${i + 1}</span>`
            ).join('')}
          </div>
          <p style="font-size:0.82rem;color:var(--text-muted);margin:0;">Blue = current replicas (${calcState.replicas}); Green = replicas HPA adds under ${calcState.loadCpu}m load.</p>`;

        const sim = Tools.computeResourceSimulation(calcState);
        body.innerHTML = `
          <div class="builder-grid">
            <div class="card">
              <h3>Cluster &amp; Workload Sliders</h3>
              <div class="form-row"><label for="calc-rep">Replicas: <strong id="val-calc-rep">${calcState.replicas}</strong></label><input type="range" id="calc-rep" min="1" max="12" value="${calcState.replicas}"></div>
              <div class="form-row"><label for="calc-cpureq">CPU Request: <strong id="val-calc-cpureq">${calcState.cpuReq}m</strong></label><input type="range" id="calc-cpureq" min="0" max="1000" step="50" value="${calcState.cpuReq}"></div>
              <div class="form-row"><label for="calc-cpulim">CPU Limit: <strong id="val-calc-cpulim">${calcState.cpuLim}m</strong></label><input type="range" id="calc-cpulim" min="0" max="2000" step="50" value="${calcState.cpuLim}"></div>
              <div class="form-row"><label for="calc-memreq">Memory Request: <strong id="val-calc-memreq">${calcState.memReq}Mi</strong></label><input type="range" id="calc-memreq" min="0" max="2048" step="64" value="${calcState.memReq}"></div>
              <div class="form-row"><label for="calc-memlim">Memory Limit: <strong id="val-calc-memlim">${calcState.memLim}Mi</strong></label><input type="range" id="calc-memlim" min="0" max="2048" step="64" value="${calcState.memLim}"></div>
              <div class="form-row"><label for="calc-load">Simulated Avg CPU Load per Pod: <strong id="val-calc-load">${calcState.loadCpu}m</strong></label><input type="range" id="calc-load" min="20" max="1000" step="20" value="${calcState.loadCpu}"></div>
              <div class="form-row"><label for="calc-hpa">HPA Target Utilization: <strong id="val-calc-hpa">${calcState.hpaTarget}%</strong></label><input type="range" id="calc-hpa" min="30" max="90" step="5" value="${calcState.hpaTarget}"></div>
            </div>
            <div class="card" id="calc-output-panel">${renderCalcOutput(sim)}</div>
          </div>`;

        const bindSlider = (id, key, suffix = '') => {
          document.getElementById(id).addEventListener('input', (e) => {
            calcState[key] = Number(e.target.value);
            document.getElementById(`val-${id}`).textContent = `${calcState[key]}${suffix}`;
            document.getElementById('calc-output-panel').innerHTML = renderCalcOutput(Tools.computeResourceSimulation(calcState));
          });
        };
        bindSlider('calc-rep', 'replicas', '');
        bindSlider('calc-cpureq', 'cpuReq', 'm');
        bindSlider('calc-cpulim', 'cpuLim', 'm');
        bindSlider('calc-memreq', 'memReq', 'Mi');
        bindSlider('calc-memlim', 'memLim', 'Mi');
        bindSlider('calc-load', 'loadCpu', 'm');
        bindSlider('calc-hpa', 'hpaTarget', '%');
      } else if (tab === 'visualizer') {
        const active = Tools.TRAFFIC_STEPS[activeStepIdx] || Tools.TRAFFIC_STEPS[0];
        body.innerHTML = `
          <div class="card">
            <h3>Request Journey: Client → Ingress → Service → Pod</h3>
            <p style="color:var(--text-muted);font-size:0.9rem;">Click any hop below to inspect packet headers, routing decisions, and what breaks if misconfigured.</p>
            <div class="flow-steps">
              ${Tools.TRAFFIC_STEPS.map((s, idx) => `
                <button type="button" class="flow-node ${idx === activeStepIdx ? 'active' : ''}" data-step="${idx}">
                  <strong style="color:${s.color};">${idx + 1}. ${escapeHtml(s.label)}</strong>
                  <span>${escapeHtml(s.sub)}</span>
                </button>
              `).join('')}
            </div>
            <div class="dos-donts">
              <div class="card" style="background:var(--surface-2);">
                <h3>Step ${activeStepIdx + 1}: ${escapeHtml(active.label)}</h3>
                <p>${renderInlineMd(active.detail)}</p>
                <div class="callout callout-warning" style="margin:0;">
                  <strong class="callout-title">Common Failure Point</strong>
                  <span>${renderInlineMd(active.failure)}</span>
                </div>
              </div>
              <div>
                ${renderCodeBlock(active.headers, 'text', 'Live Packet Snapshot')}
              </div>
            </div>
          </div>`;

        body.querySelectorAll('.flow-node').forEach((btn) => {
          btn.addEventListener('click', () => { activeStepIdx = Number(btn.dataset.step); draw(); });
        });
      } else {
        body.innerHTML = `
          <div class="builder-grid">
            <div class="card">
              <h3>Visual <code>kubectl</code> Composer</h3>
              <div class="form-row"><label for="cmp-action">Action</label>
                <select id="cmp-action">
                  <option value="get">get (list resources)</option>
                  <option value="describe">describe (inspect events)</option>
                  <option value="logs">logs (stream output)</option>
                  <option value="create">create (scaffold)</option>
                  <option value="scale">scale (replicas)</option>
                  <option value="expose">expose (create Service)</option>
                </select>
              </div>
              <div class="form-row"><label for="cmp-res">Resource</label>
                <select id="cmp-res">
                  <option value="pods">pods</option>
                  <option value="deploy">deploy</option>
                  <option value="svc">svc</option>
                  <option value="nodes">nodes</option>
                  <option value="ns">namespace</option>
                  <option value="events">events</option>
                </select>
              </div>
              <div class="form-row"><label for="cmp-name">Name (optional)</label><input id="cmp-name" class="input" placeholder="web-app"></div>
              <div class="form-row"><label for="cmp-ns">Namespace</label><input id="cmp-ns" class="input" value="default"></div>
              <div class="form-row"><label for="cmp-img">Image (for create deploy)</label><input id="cmp-img" class="input" value="nginx:1.27-alpine"></div>
              <div style="display:grid;grid-template-columns:1fr 1fr;gap:10px;">
                <div class="form-row"><label for="cmp-rep">Replicas</label><input id="cmp-rep" type="number" class="input" value="3"></div>
                <div class="form-row"><label for="cmp-port">Port</label><input id="cmp-port" type="number" class="input" value="80"></div>
              </div>
              <div class="toggle-grid">
                <label class="toggle-chip"><input type="checkbox" id="cmp-allns"> All namespaces (<code>-A</code>)</label>
                <label class="toggle-chip"><input type="checkbox" id="cmp-wide"> Wide (<code>-o wide</code>)</label>
                <label class="toggle-chip"><input type="checkbox" id="cmp-prev"> Previous (<code>--previous</code>)</label>
                <label class="toggle-chip"><input type="checkbox" id="cmp-dry"> Dry run YAML</label>
              </div>
            </div>
            <div class="card">
              <h3>Generated Command</h3>
              <div class="cheat-cmd" id="cmp-output" style="margin:12px 0;">kubectl get pods</div>
              <div style="display:flex;flex-wrap:wrap;gap:8px;">
                <button type="button" class="btn btn-primary btn-sm" id="cmp-copy-btn">Copy Command</button>
                <button type="button" class="btn btn-secondary btn-sm" id="cmp-run-btn">Run in Sandbox →</button>
              </div>
            </div>
          </div>`;

        const updateCmd = () => {
          const cmd = Tools.composeKubectlCommand({
            action: document.getElementById('cmp-action').value,
            resource: document.getElementById('cmp-res').value,
            name: document.getElementById('cmp-name').value,
            includeName: Boolean(document.getElementById('cmp-name').value.trim()),
            namespace: document.getElementById('cmp-ns').value,
            image: document.getElementById('cmp-img').value,
            replicas: document.getElementById('cmp-rep').value,
            port: document.getElementById('cmp-port').value,
            allNamespaces: document.getElementById('cmp-allns').checked,
            wide: document.getElementById('cmp-wide').checked,
            previous: document.getElementById('cmp-prev').checked,
            dryRun: document.getElementById('cmp-dry').checked,
          });
          document.getElementById('cmp-output').textContent = cmd;
        };
        body.querySelectorAll('select, input').forEach((el) => el.addEventListener('input', updateCmd));
        updateCmd();
        document.getElementById('cmp-copy-btn').addEventListener('click', () => copyText(document.getElementById('cmp-output').textContent, 'Command copied!'));
        document.getElementById('cmp-run-btn').addEventListener('click', () => {
          const cmd = document.getElementById('cmp-output').textContent;
          navigate(`/sandbox?cmd=${encodeURIComponent(cmd)}`);
        });
      }

      bindCopyButtons(body);
      mainEl.querySelectorAll('.pill-tab[data-btab]').forEach((btn) => {
        btn.addEventListener('click', () => {
          tab = btn.dataset.btab;
          history.replaceState({}, '', `/builder?tab=${tab}`);
          draw();
        });
      });
      initPillTabFades(mainEl);
    }

    draw();
    document.title = 'YAML Studio & Tools · Kubernetes for All';
  }

  /* ─────────────────────────── VIEW: PROJECTS ─────────────────────────── */
  function renderProjects() {
    updateActiveNav('projects');
    const st = Store.get();
    mainEl.innerHTML = `
      <div class="section-header">
        <div>
          <h1>3 End-to-End Capstone Projects</h1>
          <p class="page-subtitle">Build real workloads from your first NGINX Deployment to a hardened production VPS blueprint.</p>
        </div>
      </div>

      <section class="card" style="margin-bottom:20px;">
        <div style="display:flex;flex-wrap:wrap;justify-content:space-between;align-items:center;gap:8px;margin-bottom:8px;">
          <h3 style="margin:0;">Run These on a Real Local Cluster (Free)</h3>
          <span class="badge badge-info">Simulator → Live K8s Bridge</span>
        </div>
        <p style="font-size:0.88rem;color:var(--text-muted);margin-bottom:12px;">Ready to build real muscle memory beyond the browser sandbox? Spin up a disposable cluster in under 60 seconds with any of these tools:</p>
        <div class="track-grid">
          <div>
            <strong style="font-size:0.86rem;">kind (Kubernetes in Docker)</strong>
            ${renderCodeBlock('kind create cluster --name k8s4all\n# Tear down when done:\nkind delete cluster --name k8s4all', 'bash', 'kind')}
          </div>
          <div>
            <strong style="font-size:0.86rem;">k3d (Ultra-light k3s)</strong>
            ${renderCodeBlock('k3d cluster create k8s4all --agents 2\n# Tear down when done:\nk3d cluster delete k8s4all', 'bash', 'k3d')}
          </div>
          <div>
            <strong style="font-size:0.86rem;">minikube (Local VM/Docker)</strong>
            ${renderCodeBlock('minikube start -p k8s4all --nodes=2\n# Tear down when done:\nminikube delete -p k8s4all', 'bash', 'minikube')}
          </div>
        </div>
      </section>

      <div class="projects-grid">
        ${cache.projects.map((p) => {
          const done = st.completedProjects.includes(p.id);
          return `
            <article class="card" id="${escapeHtml(p.id)}">
              <div style="display:flex;flex-wrap:wrap;justify-content:space-between;align-items:center;gap:10px;margin-bottom:10px;">
                <div style="display:flex;gap:8px;align-items:center;">
                  <span class="badge badge-${escapeHtml(p.level.toLowerCase())}">${escapeHtml(p.badge)} · ${escapeHtml(p.level)}</span>
                  <span style="font-size:0.82rem;color:var(--text-muted);">${escapeHtml(p.estimatedTime)}</span>
                </div>
                <button type="button" class="btn ${done ? 'btn-success' : 'btn-primary'} btn-sm complete-proj-btn" data-proj="${escapeHtml(p.id)}" data-xp="${p.xp}">
                  ${done ? '✓ Completed' : `Mark Complete (+${p.xp} XP)`}
                </button>
              </div>
              <h2>${renderInlineMd(p.title)}</h2>
              <p style="color:var(--text-muted);">${renderInlineMd(p.summary)}</p>
              <ul style="margin:10px 0 18px;padding-left:20px;display:grid;gap:4px;font-size:0.9rem;">
                ${p.goals.map((g) => `<li>${renderInlineMd(g)}</li>`).join('')}
              </ul>
              ${p.steps.map((s) => `
                <details class="accordion" open>
                  <summary>${renderInlineMd(s.title)}</summary>
                  <div class="acc-body">
                    <p>${renderInlineMd(s.description)}</p>
                    ${renderCodeBlock(s.code, s.language)}
                    ${s.language === 'yaml' ? `<button type="button" class="btn btn-secondary btn-sm copy-btn no-print" data-copy="${escapeHtml(Tools.wrapHeredoc(s.code, `${p.id}.yaml`))}" style="margin-top:-6px;">Copy as kubectl heredoc</button>` : ''}
                  </div>
                </details>`).join('')}
            </article>`;
        }).join('')}
      </div>
    `;
    bindCopyButtons(mainEl);
    mainEl.querySelectorAll('.complete-proj-btn').forEach((btn) => {
      btn.addEventListener('click', () => {
        const added = Store.completeProject(btn.dataset.proj, Number(btn.dataset.xp));
        if (added) {
          btn.className = 'btn btn-success btn-sm complete-proj-btn';
          btn.textContent = '✓ Completed';
          showToast(`Project complete! +${btn.dataset.xp} XP`, 'success');
        } else {
          showToast('Already completed!', 'info');
        }
      });
    });
    document.title = 'Capstone Projects · Kubernetes for All';
  }

  /* ─────────────────────────── VIEW: GLOSSARY ─────────────────────────── */
  function renderGlossary(params) {
    updateActiveNav('glossary');
    const initialQ = params.get('q') || '';
    const categories = ['All', ...new Set(cache.glossary.map((g) => g.category))];
    let activeCat = 'All';

    mainEl.innerHTML = `
      <div class="section-header">
        <div>
          <h1>Plain-English Glossary</h1>
          <p class="page-subtitle">${cache.glossary.length} Kubernetes terms explained with zero jargon and everyday analogies.</p>
        </div>
        <button type="button" class="btn btn-secondary btn-sm no-print" id="print-glossary-btn">Print / PDF</button>
      </div>
      <input type="search" id="glossary-filter" class="search-bar" placeholder="Search terms or analogies (e.g., pod, etcd, ingress, rbac)…" value="${escapeHtml(initialQ)}">
      <div class="pill-tabs">
        ${categories.map((c) => `<button type="button" class="pill-tab ${c === 'All' ? 'active' : ''}" data-gcat="${escapeHtml(c)}">${escapeHtml(c)}</button>`).join('')}
      </div>
      <div id="glossary-empty" class="card" hidden style="text-align:center;color:var(--text-muted);">No matching terms found. Try a broader keyword.</div>
      <div id="glossary-grid" class="glossary-grid">
        ${cache.glossary.map((g) => `
          <article class="card glossary-item" data-cat="${escapeHtml(g.category)}" data-text="${escapeHtml(`${g.term} ${g.shortDef} ${g.definition} ${g.analogy} ${g.category}`.toLowerCase())}">
            <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;margin-bottom:6px;">
              <h3 style="margin:0;">${escapeHtml(g.term)}</h3>
              <span class="badge badge-info">${escapeHtml(g.category)}</span>
            </div>
            <p style="font-size:0.92rem;margin-bottom:8px;">${renderInlineMd(g.definition)}</p>
            <p style="font-size:0.86rem;color:var(--emerald);margin:0;">💡 <strong>Analogy:</strong> ${renderInlineMd(g.analogy)}</p>
          </article>
        `).join('')}
      </div>
    `;

    const input = document.getElementById('glossary-filter');
    const items = Array.from(mainEl.querySelectorAll('.glossary-item'));
    const empty = document.getElementById('glossary-empty');

    const applyFilter = () => {
      const q = input.value.trim().toLowerCase();
      let shown = 0;
      items.forEach((el) => {
        const matchCat = activeCat === 'All' || el.dataset.cat === activeCat;
        const matchText = !q || el.dataset.text.includes(q);
        const vis = matchCat && matchText;
        el.hidden = !vis;
        if (vis) shown++;
      });
      empty.hidden = shown > 0;
    };

    input.addEventListener('input', applyFilter);
    mainEl.querySelectorAll('.pill-tab[data-gcat]').forEach((btn) => {
      btn.addEventListener('click', () => {
        activeCat = btn.dataset.gcat;
        mainEl.querySelectorAll('.pill-tab[data-gcat]').forEach((b) => b.classList.toggle('active', b === btn));
        applyFilter();
      });
    });
    document.getElementById('print-glossary-btn').addEventListener('click', () => window.print());
    applyFilter();
    initPillTabFades(mainEl);
    document.title = 'Glossary · Kubernetes for All';
  }

  /* ─────────────────────────── VIEW: CHEATSHEET ─────────────────────────── */
  function renderCheatsheet(params) {
    updateActiveNav('cheatsheet');
    const initialQ = params.get('q') || '';
    const categories = ['All', ...new Set(cache.cheatsheet.map((c) => c.category))];
    let activeCat = 'All';
    let activeCert = 'ALL';

    mainEl.innerHTML = `
      <div class="section-header">
        <div>
          <h1><code>kubectl</code> Cheat Sheet</h1>
          <p class="page-subtitle">${cache.cheatsheet.length} categorized, copy-ready commands with instant filtering and print-friendly layout.</p>
        </div>
        <button type="button" class="btn btn-secondary btn-sm no-print" id="print-cs-btn">Print / PDF</button>
      </div>
      <input type="search" id="cs-filter" class="search-bar" placeholder="Filter commands in place (e.g., logs, scale, rollout, rbac, helm, etcdctl)…" value="${escapeHtml(initialQ)}">
      <div class="pill-tabs">
        ${categories.map((c) => `<button type="button" class="pill-tab ${c === 'All' ? 'active' : ''}" data-ccat="${escapeHtml(c)}">${escapeHtml(c)}</button>`).join('')}
      </div>
      <div class="pill-tabs" style="margin-top:-8px;">
        ${['ALL', 'CKA', 'CKAD', 'CKS'].map((cert) => `<button type="button" class="pill-tab ${cert === 'ALL' ? 'active' : ''}" data-ccert="${cert}">${cert === 'ALL' ? 'All Exams' : cert}</button>`).join('')}
      </div>
      <div id="cs-empty" class="card" hidden style="text-align:center;color:var(--text-muted);">No commands match that filter. Clear the search box to see all ${cache.cheatsheet.length} commands.</div>
      <div id="cs-grid" class="cheat-grid">
        ${cache.cheatsheet.map((c) => `
          <div class="cheat-card" data-cat="${escapeHtml(c.category)}" data-cert="${escapeHtml(c.cert || 'CKA')}" data-text="${escapeHtml(`${c.command} ${c.description} ${c.category} ${c.example} ${c.cert || ''}`.toLowerCase())}">
            <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;">
              <div style="display:flex;gap:5px;align-items:center;flex-wrap:wrap;">
                <span class="badge badge-info">${escapeHtml(c.category)}</span>
                <span class="badge badge-${escapeHtml((c.cert || 'CKA').toLowerCase())}">${escapeHtml(c.cert || 'CKA')}</span>
              </div>
              <button type="button" class="btn-ghost btn-sm copy-btn no-print" data-copy="${escapeHtml(c.example || c.command)}">Copy</button>
            </div>
            <div class="cheat-cmd">${escapeHtml(c.command)}</div>
            <div style="font-size:0.88rem;color:var(--text-muted);">${renderInlineMd(c.description)}</div>
          </div>
        `).join('')}
      </div>
    `;

    bindCopyButtons(mainEl);
    const input = document.getElementById('cs-filter');
    const cards = Array.from(mainEl.querySelectorAll('.cheat-card'));
    const empty = document.getElementById('cs-empty');

    // Fast in-place filtering (zero full re-render on keystroke)
    const applyFilter = () => {
      const q = input.value.trim().toLowerCase();
      let shown = 0;
      cards.forEach((el) => {
        const matchCat = activeCat === 'All' || el.dataset.cat === activeCat;
        const matchCert = activeCert === 'ALL' || el.dataset.cert === activeCert;
        const matchText = !q || el.dataset.text.includes(q);
        const vis = matchCat && matchCert && matchText;
        el.hidden = !vis;
        if (vis) shown++;
      });
      empty.hidden = shown > 0;
    };

    input.addEventListener('input', applyFilter);
    mainEl.querySelectorAll('.pill-tab[data-ccat]').forEach((btn) => {
      btn.addEventListener('click', () => {
        activeCat = btn.dataset.ccat;
        mainEl.querySelectorAll('.pill-tab[data-ccat]').forEach((b) => b.classList.toggle('active', b === btn));
        applyFilter();
      });
    });
    mainEl.querySelectorAll('.pill-tab[data-ccert]').forEach((btn) => {
      btn.addEventListener('click', () => {
        activeCert = btn.dataset.ccert;
        mainEl.querySelectorAll('.pill-tab[data-ccert]').forEach((b) => b.classList.toggle('active', b === btn));
        applyFilter();
      });
    });
    document.getElementById('print-cs-btn').addEventListener('click', () => window.print());
    applyFilter();
    initPillTabFades(mainEl);
    document.title = 'Cheat Sheet · Kubernetes for All';
  }

  /* ─────────────────────────── VIEW: QUIZ ─────────────────────────── */
  function renderQuiz() {
    updateActiveNav('quiz');
    let session = null;

    function shuffle(arr) {
      const copy = [...arr];
      for (let i = copy.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [copy[i], copy[j]] = [copy[j], copy[i]];
      }
      return copy;
    }

    function startSession(mode) {
      clearQuizTimer();
      const st = Store.get();
      let pool = [];
      let isExam = false;
      let label = '';
      if (mode === 'missed') {
        pool = cache.quizzes.filter((q) => st.missedQuizIds.includes(q.id));
        label = 'Review Missed Questions';
        if (!pool.length) { showToast('Zero missed questions right now!', 'info'); return; }
      } else if (mode === 'quick5') {
        pool = shuffle(cache.quizzes).slice(0, 5);
        label = '5-Minute Quick Review';
      } else if (mode === 'CKA' || mode === 'CKAD' || mode === 'CKS') {
        pool = shuffle(cache.quizzes.filter((q) => (q.cert || 'CKA') === mode)).slice(0, 12);
        isExam = true;
        label = `${mode} Domain Mock Exam`;
      } else if (mode === 'exam') {
        pool = shuffle(cache.quizzes).slice(0, 15);
        isExam = true;
        label = 'Timed Mock Certification Exam';
      } else {
        pool = shuffle(cache.quizzes.filter((q) => q.trackId === mode));
        label = `${mode.charAt(0).toUpperCase() + mode.slice(1)} Track Quiz`;
      }
      session = { mode, label, isExam, questions: pool, idx: 0, correct: 0, answered: false, remainingSec: isExam ? 600 : 0 };
      draw();
      if (isExam) {
        quizTimerHandle = setInterval(() => {
          if (!session) return clearQuizTimer();
          session.remainingSec--;
          const el = document.getElementById('exam-timer');
          if (el) {
            const m = String(Math.floor(Math.max(0, session.remainingSec) / 60)).padStart(2, '0');
            const s = String(Math.max(0, session.remainingSec) % 60).padStart(2, '0');
            el.textContent = `${m}:${s}`;
          }
          if (session.remainingSec <= 0) {
            clearQuizTimer();
            session.idx = session.questions.length;
            Store.recordExamScore(session.correct, session.questions.length);
            draw();
          }
        }, 1000);
      }
    }

    function draw() {
      const st = Store.get();
      if (!session) {
        mainEl.innerHTML = `
          <div class="section-header">
            <div>
              <h1>Smart Quizzes &amp; Mock Exam</h1>
              <p class="page-subtitle">Test your understanding across ${cache.quizzes.length} questions, review missed items, or take a timed 15-question certification mock exam.</p>
            </div>
          </div>
          <div class="tools-grid">
            <div class="card">
              <span class="badge badge-beginner">Beginner</span>
              <h3 style="margin-top:10px;">Foundations Quiz</h3>
              <p style="font-size:0.88rem;color:var(--text-muted);">${cache.quizzes.filter((q) => q.trackId === 'beginner').length} randomized questions on Pods, YAML, Deployments, Services, Lifecycle &amp; kubectl.</p>
              <button type="button" class="btn btn-primary btn-sm start-quiz-btn" data-mode="beginner">Start Quiz</button>
            </div>
            <div class="card">
              <span class="badge badge-intermediate">Intermediate</span>
              <h3 style="margin-top:10px;">Operations Quiz</h3>
              <p style="font-size:0.88rem;color:var(--text-muted);">${cache.quizzes.filter((q) => q.trackId === 'intermediate').length} questions on ConfigMaps, Ingress, Probes, Quotas, Gateway API &amp; preStop.</p>
              <button type="button" class="btn btn-primary btn-sm start-quiz-btn" data-mode="intermediate">Start Quiz</button>
            </div>
            <div class="card">
              <span class="badge badge-advanced">Advanced</span>
              <h3 style="margin-top:10px;">Production Quiz</h3>
              <p style="font-size:0.88rem;color:var(--text-muted);">${cache.quizzes.filter((q) => q.trackId === 'advanced').length} questions on RBAC, NetPol, mTLS, Kyverno, etcd Backups &amp; FinOps.</p>
              <button type="button" class="btn btn-primary btn-sm start-quiz-btn" data-mode="advanced">Start Quiz</button>
            </div>
            <div class="card">
              <span class="badge badge-warn">10 Min · 15 Qs</span>
              <h3 style="margin-top:10px;">Mock Certification Exam</h3>
              <p style="font-size:0.88rem;color:var(--text-muted);">Mixed timed exam. Best score: <strong>${st.quizStats.bestExam != null ? st.quizStats.bestExam + '%' : 'Not attempted'}</strong></p>
              <button type="button" class="btn btn-primary btn-sm start-quiz-btn" data-mode="exam">Start Timed Exam</button>
            </div>
          </div>
          <div class="card" style="margin-top:18px;">
            <div style="display:flex;flex-wrap:wrap;justify-content:space-between;align-items:center;gap:12px;">
              <div>
                <strong>Certification Domain Drills &amp; Quick Review</strong>
                <div style="font-size:0.86rem;color:var(--text-muted);">Focus directly on CKA, CKAD, or CKS exam topics — or do a fast 5-question warm-up.</div>
              </div>
              <div style="display:flex;flex-wrap:wrap;gap:8px;">
                <button type="button" class="btn btn-secondary btn-sm start-quiz-btn" data-mode="quick5">5-Min Review</button>
                <button type="button" class="btn btn-secondary btn-sm start-quiz-btn" data-mode="CKA">CKA Exam</button>
                <button type="button" class="btn btn-secondary btn-sm start-quiz-btn" data-mode="CKAD">CKAD Exam</button>
                <button type="button" class="btn btn-secondary btn-sm start-quiz-btn" data-mode="CKS">CKS Exam</button>
              </div>
            </div>
          </div>
          <div class="card" style="margin-top:14px;display:flex;flex-wrap:wrap;justify-content:space-between;align-items:center;gap:12px;">
            <div>
              <strong>Review Missed Questions</strong>
              <div style="font-size:0.86rem;color:var(--text-muted);">You currently have ${st.missedQuizIds.length} saved missed question(s) to master.</div>
            </div>
            <button type="button" class="btn btn-secondary btn-sm start-quiz-btn" data-mode="missed" ${st.missedQuizIds.length === 0 ? 'disabled' : ''}>Review Missed (${st.missedQuizIds.length})</button>
          </div>
        `;
        mainEl.querySelectorAll('.start-quiz-btn').forEach((b) => b.addEventListener('click', () => startSession(b.dataset.mode)));
        return;
      }

      if (session.idx >= session.questions.length) {
        clearQuizTimer();
        const pct = Math.round((session.correct / Math.max(1, session.questions.length)) * 100);
        mainEl.innerHTML = `
          <div class="card" style="max-width:620px;margin:0 auto;text-align:center;">
            <div class="eyebrow">${escapeHtml(session.label)}</div>
            <h1>Score: ${session.correct}/${session.questions.length} (${pct}%)</h1>
            <p style="color:var(--text-muted);">${pct >= 70 ? 'Awesome work! You are building real Kubernetes fluency.' : 'Keep practicing — revisit any missed concepts and try again!'}</p>
            <div style="display:flex;justify-content:center;gap:10px;flex-wrap:wrap;margin-top:16px;">
              <button type="button" class="btn btn-primary" id="quiz-back-btn">Back to Quizzes</button>
              <a href="/profile" data-link class="btn btn-secondary">View Progress</a>
            </div>
          </div>`;
        document.getElementById('quiz-back-btn').addEventListener('click', () => { session = null; draw(); });
        return;
      }

      const q = session.questions[session.idx];
      const mm = String(Math.floor(Math.max(0, session.remainingSec) / 60)).padStart(2, '0');
      const ss = String(Math.max(0, session.remainingSec) % 60).padStart(2, '0');
      mainEl.innerHTML = `
        <div class="quiz-box" style="max-width:740px;margin:0 auto;">
          <div style="display:flex;justify-content:space-between;align-items:center;gap:10px;margin-bottom:12px;flex-wrap:wrap;">
            <div style="display:flex;gap:6px;align-items:center;flex-wrap:wrap;">
              <span class="badge badge-${escapeHtml(q.trackId)}">${escapeHtml(session.label)} · Q${session.idx + 1}/${session.questions.length}</span>
              <span class="badge badge-${escapeHtml((q.cert || 'CKA').toLowerCase())}">${escapeHtml(q.cert || 'CKA')}</span>
            </div>
            ${session.isExam ? `<span class="badge badge-warn" id="exam-timer">${mm}:${ss}</span>` : `<button type="button" class="btn-ghost btn-sm" id="quit-quiz-btn">Exit</button>`}
          </div>
          <div class="progress-bar" style="margin-bottom:16px;"><div class="progress-fill" style="width:${Math.round((session.idx / session.questions.length) * 100)}%"></div></div>
          <h2>${renderInlineMd(q.question)}</h2>
          <div class="quiz-options">
            ${q.options.map((opt, i) => `<button type="button" class="quiz-option" data-qopt="${i}">${renderInlineMd(opt)}</button>`).join('')}
          </div>
          <div id="q-feedback" class="quiz-feedback" hidden></div>
          <div style="margin-top:16px;text-align:right;">
            <button type="button" class="btn btn-primary" id="q-next-btn" hidden>${session.idx === session.questions.length - 1 ? 'Finish' : 'Next Question →'}</button>
          </div>
        </div>
      `;

      const quit = document.getElementById('quit-quiz-btn');
      if (quit) quit.addEventListener('click', () => { clearQuizTimer(); session = null; draw(); });

      mainEl.querySelectorAll('[data-qopt]').forEach((btn) => {
        btn.addEventListener('click', () => {
          const chosen = Number(btn.dataset.qopt);
          const isOk = chosen === q.answerIndex;
          if (isOk) session.correct++;
          Store.recordQuizAnswer(q.id, isOk);
          mainEl.querySelectorAll('[data-qopt]').forEach((b, i) => {
            b.disabled = true;
            if (i === q.answerIndex) b.classList.add('correct');
            else if (i === chosen) b.classList.add('wrong');
          });
          const fb = document.getElementById('q-feedback');
          fb.hidden = false;
          fb.innerHTML = `<strong>${isOk ? '✓ Correct! (+20 XP)' : '✕ Not quite!'}</strong> ${renderInlineMd(q.explanation)}`;
          document.getElementById('q-next-btn').hidden = false;
        });
      });

      document.getElementById('q-next-btn').addEventListener('click', () => {
        session.idx++;
        if (session.idx >= session.questions.length && session.isExam) {
          Store.recordExamScore(session.correct, session.questions.length);
        }
        draw();
      });
    }

    draw();
    document.title = 'Smart Quizzes · Kubernetes for All';
  }

  /* ─────────────────────────── VIEW: PROFILE & CERTIFICATE ─────────────────────────── */
  function renderProfile() {
    updateActiveNav('profile');
    const st = Store.get();
    const rank = Store.getRank();
    const streak = Store.getStreak();
    const days = [];
    for (let i = 6; i >= 0; i--) {
      const d = new Date();
      d.setDate(d.getDate() - i);
      const iso = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
      days.push({ label: d.toLocaleDateString('en-US', { weekday: 'short' }), active: st.streakDays.includes(iso) });
    }

    mainEl.innerHTML = `
      <div class="section-header">
        <div>
          <h1>Your Progress &amp; Certificate</h1>
          <p class="page-subtitle">All data stays privately in your browser's <code>localStorage</code> with JSON export/import.</p>
        </div>
      </div>

      <div class="builder-grid">
        <div style="display:grid;gap:16px;">
          <div class="card">
            <div style="display:flex;justify-content:space-between;align-items:center;gap:10px;flex-wrap:wrap;">
              <div>
                <span class="badge badge-beginner" style="margin-bottom:6px;">${escapeHtml(rank.title)}</span>
                <h2 style="margin:0;">${st.xp} XP</h2>
              </div>
              <div style="text-align:right;">
                <div style="font-size:1.3rem;font-weight:800;color:var(--amber);">🔥 ${streak} day streak</div>
                <div style="font-size:0.8rem;color:var(--text-muted);">${st.completedLessons.length}/${cache.curriculum.totalLessons} lessons · ${st.completedProjects.length}/${cache.projects.length} projects</div>
              </div>
            </div>
            <div class="progress-bar" style="margin-top:14px;"><div class="progress-fill" style="width:${rank.progressPct}%"></div></div>
            <div style="font-size:0.78rem;color:var(--text-muted);margin-top:6px;">
              ${rank.next ? `${rank.next.minXp - st.xp} XP to ${escapeHtml(rank.next.title)}` : 'Maximum rank achieved!'}
            </div>
            <div class="streak-row">
              ${days.map((d) => `<div class="streak-day ${d.active ? 'active' : ''}">${escapeHtml(d.label)}</div>`).join('')}
            </div>
          </div>

          <div class="card">
            <h3>Saved Bookmarks (${st.bookmarks.length})</h3>
            ${st.bookmarks.length === 0
              ? '<p style="color:var(--text-muted);font-size:0.88rem;margin:0;">Bookmark any lesson while reading to jump back here fast.</p>'
              : `<ul style="margin:8px 0 0;padding-left:18px;display:grid;gap:6px;">${st.bookmarks.map((s) => {
                  const found = cache.curriculum.tracks.flatMap((t) => t.lessons).find((l) => l.slug === s);
                  const label = found ? renderInlineMd(found.title) : escapeHtml(s);
                  return `<li><a href="/learn/${encodeURIComponent(s)}" data-link>${label}</a></li>`;
                }).join('')}</ul>`}
          </div>

          <div class="card">
            <h3>Settings &amp; Offline Backup</h3>
            <label class="toggle-chip" style="margin:10px 0 14px;">
              <input type="checkbox" id="hc-code-toggle" ${st.highContrastCode ? 'checked' : ''}>
              <span>High-Contrast Code Theme</span>
            </label>
            <div id="storage-estimate" style="font-size:0.84rem;color:var(--text-muted);margin-bottom:12px;">Checking offline cache storage…</div>
            <div style="display:flex;flex-wrap:wrap;gap:8px;">
              <button type="button" class="btn btn-primary btn-sm" id="profile-install-btn">${isStandaloneApp() ? '✓ App Installed' : 'Install Offline App'}</button>
              <button type="button" class="btn btn-secondary btn-sm" id="export-btn">Export JSON</button>
              <label class="btn btn-secondary btn-sm" style="cursor:pointer;">
                Import JSON
                <input type="file" id="import-input" accept="application/json" hidden>
              </label>
              <button type="button" class="btn btn-danger btn-sm" id="reset-all-btn">Reset All</button>
            </div>
          </div>
        </div>

        <div class="card">
          <h3>Offline Completion Certificate</h3>
          <p style="font-size:0.88rem;color:var(--text-muted);">Generated 100% locally via HTML5 <code>&lt;canvas&gt;</code> — download and share your achievement PNG.</p>
          <div class="form-row">
            <label for="cert-name-input">Your Name on Certificate</label>
            <input id="cert-name-input" class="input" value="${escapeHtml(st.learnerName)}" placeholder="Your Name">
          </div>
          <div style="display:flex;flex-wrap:wrap;gap:8px;">
            <button type="button" class="btn btn-primary btn-sm" id="gen-cert-btn">Generate PNG Certificate</button>
            <a id="download-cert-link" class="btn btn-secondary btn-sm" hidden download="kubernetes-for-all-certificate.png">Download PNG</a>
          </div>
          <div id="cert-preview" class="cert-preview"></div>
        </div>
      </div>
    `;

    // Storage estimate
    if (navigator.storage && navigator.storage.estimate) {
      navigator.storage.estimate().then(({ usage = 0, quota = 0 }) => {
        const el = document.getElementById('storage-estimate');
        if (el) {
          const mbUsed = (usage / (1024 * 1024)).toFixed(2);
          const mbQuota = (quota / (1024 * 1024)).toFixed(0);
          el.textContent = `Offline cache storage: ${mbUsed} MB used of ~${mbQuota} MB available.`;
        }
      }).catch(() => { /* ignore */ });
    } else {
      const el = document.getElementById('storage-estimate');
      if (el) el.textContent = 'Offline storage estimate unavailable in this browser.';
    }

    document.getElementById('hc-code-toggle').addEventListener('change', (e) => {
      Store.setHighContrastCode(e.target.checked);
      showToast(e.target.checked ? 'High-contrast code enabled' : 'Standard code theme enabled', 'info');
    });

    const profInstallBtn = document.getElementById('profile-install-btn');
    if (profInstallBtn) {
      if (isStandaloneApp()) {
        profInstallBtn.disabled = true;
      } else {
        profInstallBtn.addEventListener('click', triggerPwaInstall);
      }
    }

    document.getElementById('export-btn').addEventListener('click', () => {
      const blob = new Blob([Store.exportJSON()], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = 'kubernetes-for-all-backup.json';
      a.click();
      URL.revokeObjectURL(url);
      showToast('Progress exported!', 'success');
    });

    document.getElementById('import-input').addEventListener('change', (e) => {
      const file = e.target.files && e.target.files[0];
      if (!file) return;
      const reader = new FileReader();
      reader.onload = () => {
        try {
          Store.importJSON(String(reader.result));
          showToast('Progress restored successfully!', 'success');
          renderProfile();
        } catch {
          showToast('Invalid JSON backup file', 'warning');
        }
      };
      reader.readAsText(file);
    });

    document.getElementById('reset-all-btn').addEventListener('click', () => {
      if (!window.confirm('Reset all XP, completed lessons, streaks, bookmarks, and sandbox state?')) return;
      Store.reset();
      simState = Sim.createInitialState();
      Sim.saveSimState(simState);
      termLog = [{ kind: 'info', text: 'Welcome to the Kubernetes for All interactive kubectl sandbox!' }];
      showToast('All progress & sandbox reset', 'info');
      renderProfile();
    });

    // Offline Canvas PNG Certificate (creates <img> dynamically ONLY after generation)
    document.getElementById('gen-cert-btn').addEventListener('click', () => {
      const name = document.getElementById('cert-name-input').value.trim() || 'Kubernetes Learner';
      Store.setName(name);
      const cur = Store.get();
      const canvas = document.createElement('canvas');
      canvas.width = 1200;
      canvas.height = 760;
      const ctx = canvas.getContext('2d');

      const grad = ctx.createLinearGradient(0, 0, 1200, 760);
      grad.addColorStop(0, '#0b1120');
      grad.addColorStop(0.55, '#132a5c');
      grad.addColorStop(1, '#0c4a6e');
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, 1200, 760);

      ctx.strokeStyle = '#38bdf8';
      ctx.lineWidth = 6;
      ctx.strokeRect(36, 36, 1128, 688);
      ctx.strokeStyle = 'rgba(255,255,255,0.18)';
      ctx.lineWidth = 2;
      ctx.strokeRect(52, 52, 1096, 656);

      ctx.fillStyle = '#38bdf8';
      ctx.font = 'bold 26px system-ui, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('KUBERNETES FOR ALL · CERTIFICATE OF ACHIEVEMENT', 600, 150);

      ctx.fillStyle = '#94a3b8';
      ctx.font = '24px system-ui, sans-serif';
      ctx.fillText('This certifies that', 600, 235);

      ctx.fillStyle = '#ffffff';
      ctx.font = 'bold 62px system-ui, sans-serif';
      ctx.fillText(name, 600, 320);

      ctx.strokeStyle = '#38bdf8';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(280, 355);
      ctx.lineTo(920, 355);
      ctx.stroke();

      ctx.fillStyle = '#cbd5e1';
      ctx.font = '26px system-ui, sans-serif';
      ctx.fillText(`Completed ${cur.completedLessons.length}/${cache.curriculum.totalLessons} Lessons · ${cur.completedProjects.length}/${cache.projects.length} Capstone Projects · ${cur.xp} XP`, 600, 425);

      ctx.fillStyle = '#34d399';
      ctx.font = 'bold 30px system-ui, sans-serif';
      ctx.fillText(`Rank: ${Store.getRank().title}`, 600, 495);

      ctx.fillStyle = '#94a3b8';
      ctx.font = '20px ui-monospace, monospace';
      ctx.fillText(`Issued offline on ${new Date().toLocaleDateString('en-US', { year: 'numeric', month: 'long', day: 'numeric' })}`, 600, 615);

      const dataUrl = canvas.toDataURL('image/png');
      const preview = document.getElementById('cert-preview');
      preview.innerHTML = '';
      const img = document.createElement('img');
      img.alt = `Completion certificate for ${name}`;
      img.src = dataUrl;
      preview.appendChild(img);

      const dl = document.getElementById('download-cert-link');
      dl.href = dataUrl;
      dl.hidden = false;
      showToast('Certificate generated!', 'success');
    });

    document.title = 'Progress & Certificate · Kubernetes for All';
  }

  /* ─────────────────────────── GLOBAL SEARCH (Ctrl+K) ─────────────────────────── */
  function openSearch() {
    searchModal.hidden = false;
    document.body.classList.add('modal-open');
    searchInput.focus();
    runLocalSearch(searchInput.value);
  }

  function closeAllModals() {
    searchModal.hidden = true;
    iosModal.hidden = true;
    document.body.classList.remove('modal-open');
  }

  async function runLocalSearch(raw) {
    const q = (raw || '').trim().toLowerCase();
    if (!q) {
      searchResultsEl.innerHTML = `<p style="color:var(--text-muted);font-size:0.88rem;padding:8px 0;">Type to search across all ${cache.curriculum ? cache.curriculum.totalLessons : 36} lessons, code snippets, glossary terms, cheat sheet commands, and capstone projects.</p>`;
      return;
    }
    try {
      const data = await fetchJSON(`/api/search?q=${encodeURIComponent(q)}`);
      if (!data.total) {
        searchResultsEl.innerHTML = `<p style="color:var(--text-muted);font-size:0.9rem;">No results found for <strong>${escapeHtml(raw)}</strong>.</p>`;
        return;
      }
      const chunks = [];
      if (data.results.lessons.length) {
        chunks.push(`<div class="search-group-title">Lessons (${data.results.lessons.length})</div>`);
        chunks.push(...data.results.lessons.map((l) => `<a href="${escapeHtml(l.href)}" data-link data-close-search class="search-hit"><strong>${renderInlineMd(l.title)}</strong><small>${escapeHtml(l.trackTitle)} · ${renderInlineMd(l.summary)}${l.matchedCode ? ' · matches code' : ''}</small></a>`));
      }
      if (data.results.glossary.length) {
        chunks.push(`<div class="search-group-title">Glossary (${data.results.glossary.length})</div>`);
        chunks.push(...data.results.glossary.map((g) => `<a href="${escapeHtml(g.href)}" data-link data-close-search class="search-hit"><strong>${escapeHtml(g.term)}</strong><small>${renderInlineMd(g.shortDef)}</small></a>`));
      }
      if (data.results.cheatsheet.length) {
        chunks.push(`<div class="search-group-title">Cheat Sheet (${data.results.cheatsheet.length})</div>`);
        chunks.push(...data.results.cheatsheet.map((c) => `<a href="${escapeHtml(c.href)}" data-link data-close-search class="search-hit"><code>${escapeHtml(c.command)}</code><small>${renderInlineMd(c.description)}</small></a>`));
      }
      if (data.results.projects.length) {
        chunks.push(`<div class="search-group-title">Projects (${data.results.projects.length})</div>`);
        chunks.push(...data.results.projects.map((p) => `<a href="${escapeHtml(p.href)}" data-link data-close-search class="search-hit"><strong>${escapeHtml(p.title)}</strong><small>${escapeHtml(p.level)} · ${renderInlineMd(p.summary)}</small></a>`));
      }
      searchResultsEl.innerHTML = chunks.join('');
    } catch {
      // Offline fallback: search already-cached in-memory curriculum, glossary, cheatsheet, and projects
      const lessons = (cache.curriculum ? cache.curriculum.tracks.flatMap((t) => t.lessons.map((l) => ({
        title: l.title, summary: l.summary, trackTitle: t.title, href: `/learn/${l.slug}`,
      }))) : []).filter((l) => `${l.title} ${l.summary}`.toLowerCase().includes(q)).slice(0, 8);
      const gloss = (cache.glossary || []).filter((g) => `${g.term} ${g.shortDef} ${g.definition}`.toLowerCase().includes(q)).slice(0, 8);
      const cmds = (cache.cheatsheet || []).filter((c) => `${c.command} ${c.description}`.toLowerCase().includes(q)).slice(0, 8);
      const projs = (cache.projects || []).filter((p) => `${p.title} ${p.summary}`.toLowerCase().includes(q));
      if (!lessons.length && !gloss.length && !cmds.length && !projs.length) {
        searchResultsEl.innerHTML = `<p style="color:var(--text-muted);font-size:0.9rem;">No offline results found for <strong>${escapeHtml(raw)}</strong>.</p>`;
        return;
      }
      const chunks = [];
      if (lessons.length) {
        chunks.push(`<div class="search-group-title">Lessons (${lessons.length})</div>`);
        chunks.push(...lessons.map((l) => `<a href="${escapeHtml(l.href)}" data-link data-close-search class="search-hit"><strong>${renderInlineMd(l.title)}</strong><small>${escapeHtml(l.trackTitle)} · ${renderInlineMd(l.summary)}</small></a>`));
      }
      if (gloss.length) {
        chunks.push(`<div class="search-group-title">Glossary (${gloss.length})</div>`);
        chunks.push(...gloss.map((g) => `<a href="/glossary?q=${encodeURIComponent(g.term)}" data-link data-close-search class="search-hit"><strong>${escapeHtml(g.term)}</strong><small>${renderInlineMd(g.shortDef)}</small></a>`));
      }
      if (cmds.length) {
        chunks.push(`<div class="search-group-title">Cheat Sheet (${cmds.length})</div>`);
        chunks.push(...cmds.map((c) => `<a href="/cheatsheet?q=${encodeURIComponent(c.command.split(' ').slice(0, 3).join(' '))}" data-link data-close-search class="search-hit"><code>${escapeHtml(c.command)}</code><small>${renderInlineMd(c.description)}</small></a>`));
      }
      if (projs.length) {
        chunks.push(`<div class="search-group-title">Projects (${projs.length})</div>`);
        chunks.push(...projs.map((p) => `<a href="/projects#${escapeHtml(p.id)}" data-link data-close-search class="search-hit"><strong>${escapeHtml(p.title)}</strong><small>${escapeHtml(p.level)} · ${renderInlineMd(p.summary)}</small></a>`));
      }
      searchResultsEl.innerHTML = chunks.join('');
    }
  }

  /* ─────────────────────────── ROUTER ─────────────────────────── */
  async function renderRoute() {
    const url = new URL(window.location.href);
    const pathname = url.pathname.replace(/\/+$/, '') || '/';
    const params = url.searchParams;

    try {
      await ensureBaseData();
    } catch {
      mainEl.innerHTML = '<div class="card"><h1>Offline</h1><p>Please reconnect briefly so Kubernetes for All can cache all lessons for offline use.</p></div>';
      return;
    }

    if (pathname === '/') return renderHome();
    if (pathname === '/learn') return renderLearn(params);
    if (pathname.startsWith('/learn/')) return renderLesson(decodeURIComponent(pathname.slice('/learn/'.length)));
    if (pathname === '/sandbox') return renderSandbox(params);
    if (pathname === '/builder') return renderBuilder(params);
    if (pathname === '/projects') return renderProjects();
    if (pathname === '/glossary') return renderGlossary(params);
    if (pathname === '/cheatsheet') return renderCheatsheet(params);
    if (pathname === '/quiz') return renderQuiz();
    if (pathname === '/profile') return renderProfile();

    mainEl.innerHTML = `<div class="card"><h1>Page Not Found</h1><p>We couldn't find <code>${escapeHtml(pathname)}</code>.</p><a href="/" data-link class="btn btn-primary">Go Home</a></div>`;
  }

  /* ─────────────────────────── GLOBAL EVENTS & PWA ─────────────────────────── */
  document.addEventListener('click', (e) => {
    const link = e.target.closest('a[data-link]');
    if (!link) return;
    if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || link.target === '_blank') return;
    e.preventDefault();
    if (link.hasAttribute('data-close-search')) closeAllModals();
    const href = link.getAttribute('href');
    if (href && href.startsWith('/')) navigate(href);
  });

  window.addEventListener('popstate', () => { clearQuizTimer(); renderRoute(); });

  document.getElementById('theme-toggle-btn').addEventListener('click', toggleTheme);
  document.getElementById('open-search-btn').addEventListener('click', openSearch);
  document.getElementById('close-search-btn').addEventListener('click', closeAllModals);
  document.getElementById('close-ios-modal').addEventListener('click', closeAllModals);

  searchModal.addEventListener('click', (e) => { if (e.target === searchModal) closeAllModals(); });
  iosModal.addEventListener('click', (e) => { if (e.target === iosModal) closeAllModals(); });
  searchInput.addEventListener('input', () => runLocalSearch(searchInput.value));

  document.addEventListener('keydown', (e) => {
    const tag = (e.target && e.target.tagName) ? e.target.tagName.toLowerCase() : '';
    const typing = tag === 'input' || tag === 'textarea' || tag === 'select';
    if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
      e.preventDefault();
      if (searchModal.hidden) openSearch(); else closeAllModals();
    } else if (e.key === 'Escape') {
      closeAllModals();
    } else if (!typing && !e.ctrlKey && !e.metaKey && !e.altKey && activeLessonNav && searchModal.hidden) {
      if (e.key === 'j' && activeLessonNav.next) navigate(activeLessonNav.next);
      else if (e.key === 'k' && activeLessonNav.prev) navigate(activeLessonNav.prev);
    }
  });

  window.addEventListener('scroll', () => {
    if (!progressBarEl) return;
    if (!activeLessonNav) {
      progressBarEl.style.width = '0%';
      return;
    }
    const max = document.documentElement.scrollHeight - window.innerHeight;
    const pct = max > 0 ? Math.min(100, Math.round((window.scrollY / max) * 100)) : 0;
    progressBarEl.style.width = `${pct}%`;
  }, { passive: true });

  // PWA install prompt + universal fallback guide (always visible when not installed)
  const installBtn = document.getElementById('install-pwa-btn');

  function isStandaloneApp() {
    return (window.matchMedia && window.matchMedia('(display-mode: standalone)').matches) || Boolean(navigator.standalone);
  }

  function syncInstallButtons() {
    const installed = isStandaloneApp();
    if (installBtn) installBtn.hidden = installed;
  }

  async function triggerPwaInstall() {
    closeAllModals();
    if (deferredInstallPrompt) {
      deferredInstallPrompt.prompt();
      const choice = await deferredInstallPrompt.userChoice;
      if (choice && choice.outcome === 'accepted') {
        showToast('Installing Kubernetes for All…', 'success');
      }
      deferredInstallPrompt = null;
      syncInstallButtons();
      return;
    }
    iosModal.hidden = false;
    document.body.classList.add('modal-open');
    document.getElementById('close-ios-modal').focus();
  }

  syncInstallButtons();

  window.addEventListener('beforeinstallprompt', (e) => {
    e.preventDefault();
    deferredInstallPrompt = e;
    syncInstallButtons();
  });

  window.addEventListener('appinstalled', () => {
    deferredInstallPrompt = null;
    if (installBtn) installBtn.hidden = true;
    showToast('Kubernetes for All installed!', 'success');
  });

  if (installBtn) installBtn.addEventListener('click', triggerPwaInstall);

  // Register Service Worker & show update toast
  if ('serviceWorker' in navigator) {
    window.addEventListener('load', () => {
      navigator.serviceWorker.register('/sw.js').then((reg) => {
        const showUpdate = (worker) => {
          const banner = document.getElementById('sw-update-toast');
          banner.hidden = false;
          document.getElementById('sw-reload-btn').addEventListener('click', () => {
            worker.postMessage({ type: 'SKIP_WAITING' });
          }, { once: true });
        };
        if (reg.waiting) showUpdate(reg.waiting);
        reg.addEventListener('updatefound', () => {
          const newWorker = reg.installing;
          if (!newWorker) return;
          newWorker.addEventListener('statechange', () => {
            if (newWorker.state === 'installed' && navigator.serviceWorker.controller) {
              showUpdate(newWorker);
            }
          });
        });
      }).catch(() => { /* SW registration skipped in restricted contexts */ });

      navigator.serviceWorker.addEventListener('controllerchange', () => {
        window.location.reload();
      });
    });
  }

  updateHeaderXp();
  renderRoute();
})();
