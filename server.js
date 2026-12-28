'use strict';

const http = require('http');
const fs = require('fs');
const path = require('path');
const zlib = require('zlib');
const crypto = require('crypto');

const HOST = process.env.HOST || '0.0.0.0';
const PORT = Number(process.env.PORT) || 3000;
const PUBLIC_DIR = path.resolve(__dirname, 'public');
const INDEX_FILE = path.join(PUBLIC_DIR, 'index.html');
const pkg = require('./package.json');
const APP_VERSION = pkg.version;

// Certification domain mapping (CKA / CKAD / CKS)
const LESSON_CERT_MAP = {
  'why-kubernetes': ['CKA', 'CKAD'],
  'cluster-architecture': ['CKA'],
  'pods-explained': ['CKA', 'CKAD'],
  'yaml-manifests': ['CKA', 'CKAD'],
  'namespaces-labels-selectors': ['CKA', 'CKAD'],
  'deployments-and-rollouts': ['CKA', 'CKAD'],
  'services-and-dns': ['CKA', 'CKAD'],
  'kubectl-essentials': ['CKA', 'CKAD'],
  'pod-lifecycle-and-restarts': ['CKAD'],
  'multi-container-pods': ['CKAD'],
  'imperative-vs-declarative': ['CKA', 'CKAD'],
  'kubeconfig-and-contexts': ['CKA'],
  'configmaps-and-secrets': ['CKAD', 'CKS'],
  'ingress-routing': ['CKA', 'CKAD'],
  'health-probes': ['CKAD'],
  'requests-and-limits': ['CKA', 'CKAD'],
  'persistent-storage': ['CKA', 'CKAD'],
  'statefulsets': ['CKA'],
  'daemonsets-jobs-cronjobs': ['CKA', 'CKAD'],
  'autoscaling-hpa': ['CKA', 'CKAD'],
  'resource-quotas-limitranges': ['CKA', 'CKAD'],
  'gateway-api-basics': ['CKAD'],
  'graceful-shutdown-prestop': ['CKAD'],
  'downward-api-and-env': ['CKAD'],
  'rbac-and-serviceaccounts': ['CKA', 'CKS'],
  'network-policies': ['CKA', 'CKS'],
  'container-hardening': ['CKS'],
  'scheduling-taints-affinity': ['CKA'],
  'disruption-budgets-upgrades': ['CKA'],
  'helm-packaging': ['CKAD'],
  'gitops-argo-flux': ['CKAD'],
  'crds-operators-observability': ['CKAD'],
  'service-mesh-and-mtls': ['CKS'],
  'admission-controllers-opa': ['CKS'],
  'cluster-upgrades-etcd-backup': ['CKA'],
  'finops-and-rightsizing': ['CKA'],
};

function inferCertForCommand(cmd) {
  const s = `${cmd.category} ${cmd.command}`.toLowerCase();
  if (/rbac|role|secret|auth can-i|networkpolicy|pod-security|kyverno|policyreport|webhook/.test(s)) return 'CKS';
  if (/deploy|rollout|configmap|ingress|gateway|httproute|helm|kustomize|exec|logs/.test(s)) return 'CKAD';
  return 'CKA';
}

function inferCertForQuiz(q) {
  if (q.cert) return q.cert;
  const s = `${q.question} ${q.explanation}`.toLowerCase();
  if (/rbac|networkpolicy|securitycontext|privileged|secret|serviceaccount|mtls|kyverno|admission/.test(s)) return 'CKS';
  if (/statefulset|ingress|gateway|probe|configmap|helm|gitops|prestop|downward|initcontainer|crd|operator/.test(s)) return 'CKAD';
  return 'CKA';
}

// Load curriculum and reference datasets once at startup (zero runtime deps)
const beginnerTrack = require('./data/tracks/beginner');
const intermediateTrack = require('./data/tracks/intermediate');
const advancedTrack = require('./data/tracks/advanced');
const glossary = require('./data/glossary');
const cheatsheet = require('./data/cheatsheet');
const quizzes = require('./data/quizzes');
const projects = require('./data/projects');

const TRACKS = [beginnerTrack, intermediateTrack, advancedTrack];

// Build flat lesson list with prev/next links and fast slug lookup
const ALL_LESSONS = [];
const LESSON_MAP = new Map();

for (const track of TRACKS) {
  for (const lesson of track.lessons) {
    ALL_LESSONS.push({
      ...lesson,
      certs: LESSON_CERT_MAP[lesson.slug] || ['CKA'],
      trackId: track.id,
      trackTitle: track.title,
      trackLevel: track.level,
      trackColor: track.color,
    });
  }
}

ALL_LESSONS.forEach((lesson, idx) => {
  const prev = idx > 0
    ? { slug: ALL_LESSONS[idx - 1].slug, title: ALL_LESSONS[idx - 1].title, trackId: ALL_LESSONS[idx - 1].trackId }
    : null;
  const next = idx < ALL_LESSONS.length - 1
    ? { slug: ALL_LESSONS[idx + 1].slug, title: ALL_LESSONS[idx + 1].title, trackId: ALL_LESSONS[idx + 1].trackId }
    : null;
  LESSON_MAP.set(lesson.slug, {
    ...lesson,
    order: idx + 1,
    totalLessons: ALL_LESSONS.length,
    prev,
    next,
  });
});

// Precompute summary payloads
const CURRICULUM_PAYLOAD = {
  version: APP_VERSION,
  totalLessons: ALL_LESSONS.length,
  totalTerms: glossary.length,
  totalCommands: cheatsheet.length,
  totalQuizQuestions: quizzes.length,
  totalProjects: projects.length,
  tracks: TRACKS.map((t) => ({
    id: t.id,
    title: t.title,
    level: t.level,
    tagline: t.tagline,
    description: t.description,
    color: t.color,
    icon: t.icon,
    estimatedMinutes: t.lessons.reduce((sum, l) => sum + (l.durationMinutes || 10), 0),
    lessons: t.lessons.map((l) => ({
      id: l.id,
      slug: l.slug,
      number: l.number,
      title: l.title,
      summary: l.summary,
      durationMinutes: l.durationMinutes,
      xp: l.xp,
      objectivesCount: l.objectives.length,
      keyTerms: l.keyTerms,
      certs: LESSON_CERT_MAP[l.slug] || ['CKA'],
      trackId: t.id,
    })),
    commonMistakes: t.commonMistakes,
    interviewPrep: t.interviewPrep,
  })),
};

const LESSONS_LIST_PAYLOAD = {
  total: ALL_LESSONS.length,
  lessons: ALL_LESSONS.map((l, idx) => ({
    order: idx + 1,
    id: l.id,
    slug: l.slug,
    number: l.number,
    title: l.title,
    summary: l.summary,
    trackId: l.trackId,
    trackTitle: l.trackTitle,
    trackLevel: l.trackLevel,
    durationMinutes: l.durationMinutes,
    xp: l.xp,
    keyTerms: l.keyTerms,
  })),
};

const MIME_TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.mjs': 'application/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.webp': 'image/webp',
  '.ico': 'image/x-icon',
  '.txt': 'text/plain; charset=utf-8',
  '.xml': 'application/xml; charset=utf-8',
  '.woff2': 'font/woff2',
};

const COMPRESSIBLE_EXTS = new Set(['.html', '.css', '.js', '.mjs', '.json', '.svg', '.txt', '.xml']);

const SECURITY_HEADERS = {
  'Content-Security-Policy': [
    "default-src 'self'",
    "script-src 'self'",
    "style-src 'self' 'unsafe-inline'",
    "img-src 'self' data: blob:",
    "font-src 'self'",
    "connect-src 'self'",
    "manifest-src 'self'",
    "worker-src 'self'",
    "object-src 'none'",
    "base-uri 'self'",
    "frame-ancestors 'none'",
    "form-action 'self'",
  ].join('; '),
  'X-Content-Type-Options': 'nosniff',
  'X-Frame-Options': 'DENY',
  'Referrer-Policy': 'strict-origin-when-cross-origin',
  'Permissions-Policy': 'camera=(), microphone=(), geolocation=(), payment=(), usb=()',
  'Cross-Origin-Opener-Policy': 'same-origin',
};

// Known SPA client routes (used for clean History API fallback)
const SPA_ROUTES = new Set([
  '/',
  '/learn',
  '/sandbox',
  '/builder',
  '/projects',
  '/glossary',
  '/cheatsheet',
  '/quiz',
  '/profile',
]);

// Cache compressed responses in memory for speed & low CPU
const responseCache = new Map();

function computeETag(buffer) {
  return `"${crypto.createHash('sha256').update(buffer).digest('hex').slice(0, 16)}"`;
}

function negotiateEncoding(acceptEncoding) {
  if (!acceptEncoding || typeof acceptEncoding !== 'string') return null;
  const header = acceptEncoding.toLowerCase();
  if (/\bbr\b/.test(header)) return 'br';
  if (/\bgzip\b/.test(header)) return 'gzip';
  return null;
}

function compressBuffer(buffer, encoding) {
  if (encoding === 'br') {
    return zlib.brotliCompressSync(buffer, {
      params: { [zlib.constants.BROTLI_PARAM_QUALITY]: 5 },
    });
  }
  if (encoding === 'gzip') {
    return zlib.gzipSync(buffer, { level: 6 });
  }
  return buffer;
}

function sendBuffer(req, res, { statusCode = 200, body, contentType, cacheControl, extraHeaders = {}, etag, compressible = true }) {
  const headers = {
    ...SECURITY_HEADERS,
    'Content-Type': contentType,
    'Cache-Control': cacheControl,
    ...extraHeaders,
  };

  const tag = etag || computeETag(body);
  headers.ETag = tag;

  if (req.headers['if-none-match'] === tag && statusCode === 200) {
    res.writeHead(304, headers);
    res.end();
    return;
  }

  let payload = body;
  if (compressible && body.length > 256) {
    headers.Vary = 'Accept-Encoding';
    const encoding = negotiateEncoding(req.headers['accept-encoding']);
    if (encoding) {
      payload = compressBuffer(body, encoding);
      headers['Content-Encoding'] = encoding;
    }
  }

  headers['Content-Length'] = payload.length;
  res.writeHead(statusCode, headers);
  if (req.method === 'HEAD') {
    res.end();
  } else {
    res.end(payload);
  }
}

function sendJSON(req, res, statusCode, data, cacheControl = 'public, max-age=300') {
  const body = Buffer.from(JSON.stringify(data), 'utf8');
  sendBuffer(req, res, {
    statusCode,
    body,
    contentType: 'application/json; charset=utf-8',
    cacheControl,
    compressible: true,
  });
}

function performSearch(rawQuery) {
  const q = (rawQuery || '').trim().toLowerCase();
  if (!q) {
    return { query: '', total: 0, results: { lessons: [], glossary: [], cheatsheet: [], projects: [] } };
  }

  const terms = q.split(/\s+/).filter(Boolean);
  const matchesAll = (text) => {
    const lower = String(text || '').toLowerCase();
    return terms.every((t) => lower.includes(t));
  };

  const lessonResults = [];
  for (const l of ALL_LESSONS) {
    const codeText = (l.sections || []).map((s) => (s.code || '')).join(' ');
    const sectionText = (l.sections || [])
      .map((s) => [s.heading, s.body, ...(s.bullets || [])].filter(Boolean).join(' '))
      .join(' ');
    const haystack = [l.title, l.summary, l.plainEnglish, l.proTip, sectionText, codeText].join(' ');
    if (matchesAll(haystack)) {
      const codeMatch = codeText && matchesAll(codeText);
      lessonResults.push({
        type: 'lesson',
        slug: l.slug,
        title: l.title,
        summary: l.summary,
        trackId: l.trackId,
        trackTitle: l.trackTitle,
        number: l.number,
        matchedCode: Boolean(codeMatch),
        href: `/learn/${l.slug}`,
      });
    }
  }

  const glossaryResults = glossary
    .filter((g) => matchesAll([g.term, g.shortDef, g.definition, g.analogy, g.category].join(' ')))
    .slice(0, 12)
    .map((g) => ({
      type: 'glossary',
      id: g.id,
      term: g.term,
      category: g.category,
      shortDef: g.shortDef,
      href: `/glossary?q=${encodeURIComponent(g.term)}`,
    }));

  const cheatsheetResults = cheatsheet
    .filter((c) => matchesAll([c.command, c.description, c.category, c.example].join(' ')))
    .slice(0, 12)
    .map((c) => ({
      type: 'cheatsheet',
      id: c.id,
      category: c.category,
      command: c.command,
      description: c.description,
      href: `/cheatsheet?q=${encodeURIComponent(c.command.split(' ').slice(0, 3).join(' '))}`,
    }));

  const projectResults = projects
    .filter((p) => matchesAll([p.title, p.level, p.summary, p.goals.join(' ')].join(' ')))
    .map((p) => ({
      type: 'project',
      id: p.id,
      title: p.title,
      level: p.level,
      summary: p.summary,
      href: `/projects#${p.id}`,
    }));

  return {
    query: rawQuery.trim(),
    total: lessonResults.length + glossaryResults.length + cheatsheetResults.length + projectResults.length,
    results: {
      lessons: lessonResults.slice(0, 12),
      glossary: glossaryResults,
      cheatsheet: cheatsheetResults,
      projects: projectResults,
    },
  };
}

function handleAPI(req, res, pathname, parsedUrl) {
  if (pathname === '/api/health') {
    return sendJSON(req, res, 200, {
      status: 'ok',
      app: 'Kubernetes for All',
      version: APP_VERSION,
      uptimeSeconds: Math.round(process.uptime()),
      lessons: ALL_LESSONS.length,
      glossaryTerms: glossary.length,
      cheatsheetCommands: cheatsheet.length,
      quizQuestions: quizzes.length,
      projects: projects.length,
      timestamp: new Date().toISOString(),
    }, 'no-store');
  }

  if (pathname === '/api/curriculum') {
    return sendJSON(req, res, 200, CURRICULUM_PAYLOAD);
  }

  if (pathname === '/api/lessons') {
    const trackFilter = parsedUrl.searchParams.get('track');
    if (trackFilter) {
      const filtered = LESSONS_LIST_PAYLOAD.lessons.filter((l) => l.trackId === trackFilter);
      return sendJSON(req, res, 200, { total: filtered.length, track: trackFilter, lessons: filtered });
    }
    return sendJSON(req, res, 200, LESSONS_LIST_PAYLOAD);
  }

  if (pathname.startsWith('/api/lessons/')) {
    const slug = decodeURIComponent(pathname.slice('/api/lessons/'.length)).replace(/\/+$/, '');
    const lesson = LESSON_MAP.get(slug);
    if (!lesson) {
      return sendJSON(req, res, 404, { error: 'Lesson not found', slug }, 'no-store');
    }
    return sendJSON(req, res, 200, lesson);
  }

  if (pathname === '/api/glossary') {
    const q = (parsedUrl.searchParams.get('q') || '').trim().toLowerCase();
    const items = q
      ? glossary.filter((g) => `${g.term} ${g.shortDef} ${g.definition} ${g.analogy} ${g.category}`.toLowerCase().includes(q))
      : glossary;
    return sendJSON(req, res, 200, { total: items.length, terms: items });
  }

  if (pathname === '/api/cheatsheet') {
    const cat = (parsedUrl.searchParams.get('category') || '').trim().toLowerCase();
    const cert = (parsedUrl.searchParams.get('cert') || '').trim().toUpperCase();
    const enriched = cheatsheet.map((c) => ({ ...c, cert: c.cert || inferCertForCommand(c) }));
    const items = enriched.filter((c) => (!cat || c.category.toLowerCase() === cat) && (!cert || c.cert === cert));
    return sendJSON(req, res, 200, { total: items.length, commands: items });
  }

  if (pathname === '/api/quizzes') {
    const track = (parsedUrl.searchParams.get('track') || '').trim().toLowerCase();
    const cert = (parsedUrl.searchParams.get('cert') || '').trim().toUpperCase();
    const enriched = quizzes.map((q) => ({ ...q, cert: inferCertForQuiz(q) }));
    const items = enriched.filter((q) => (!track || q.trackId === track) && (!cert || q.cert === cert));
    return sendJSON(req, res, 200, { total: items.length, questions: items });
  }

  if (pathname === '/api/projects') {
    return sendJSON(req, res, 200, { total: projects.length, projects });
  }

  if (pathname === '/api/search') {
    const q = parsedUrl.searchParams.get('q') || '';
    return sendJSON(req, res, 200, performSearch(q), 'no-store');
  }

  return sendJSON(req, res, 404, { error: 'API endpoint not found', path: pathname }, 'no-store');
}

function safeResolvePublicPath(urlPathname) {
  let decoded;
  try {
    decoded = decodeURIComponent(urlPathname);
  } catch {
    return null;
  }

  // Reject null bytes and backslashes explicitly
  if (decoded.includes('\0') || decoded.includes('\\')) return null;

  // Reject explicit traversal segments before resolving
  const segments = decoded.split('/');
  if (segments.some((s) => s === '..')) return null;

  const relPath = decoded.replace(/^\/+/, '');
  const resolved = path.resolve(PUBLIC_DIR, relPath);

  if (resolved !== PUBLIC_DIR && !resolved.startsWith(PUBLIC_DIR + path.sep)) {
    return null;
  }
  return resolved;
}

function serveStaticFile(req, res, filePath, pathname) {
  let stat;
  try {
    stat = fs.statSync(filePath);
  } catch {
    return false;
  }
  if (!stat.isFile()) return false;

  const baseName = path.basename(filePath);
  const ext = path.extname(filePath).toLowerCase();

  let contentType = MIME_TYPES[ext] || 'application/octet-stream';
  if (baseName === 'manifest.json') {
    contentType = 'application/manifest+json; charset=utf-8';
  }

  let cacheControl = 'public, max-age=3600';
  const extraHeaders = {};

  if (baseName === 'sw.js') {
    cacheControl = 'no-cache, no-store, must-revalidate';
    extraHeaders['Service-Worker-Allowed'] = '/';
  } else if (baseName === 'index.html' || baseName === 'offline.html' || baseName === 'manifest.json') {
    cacheControl = 'no-cache';
  } else if (req.url && req.url.includes(`v=${APP_VERSION}`)) {
    cacheControl = 'public, max-age=31536000, immutable';
  }

  const cacheKey = `${filePath}:${stat.mtimeMs}:${stat.size}`;
  let cached = responseCache.get(cacheKey);
  if (!cached) {
    const raw = fs.readFileSync(filePath);
    cached = {
      raw,
      etag: computeETag(raw),
    };
    if (responseCache.size > 120) responseCache.clear();
    responseCache.set(cacheKey, cached);
  }

  sendBuffer(req, res, {
    statusCode: 200,
    body: cached.raw,
    contentType,
    cacheControl,
    extraHeaders,
    etag: cached.etag,
    compressible: COMPRESSIBLE_EXTS.has(ext),
  });
  return true;
}

function isSpaRoute(pathname) {
  if (SPA_ROUTES.has(pathname)) return true;
  if (pathname.startsWith('/learn/')) {
    const slug = pathname.slice('/learn/'.length).replace(/\/+$/, '');
    return Boolean(slug) && !slug.includes('/');
  }
  return false;
}

function requestHandler(req, res) {
  if (req.method !== 'GET' && req.method !== 'HEAD') {
    res.writeHead(405, {
      ...SECURITY_HEADERS,
      Allow: 'GET, HEAD',
      'Content-Type': 'application/json; charset=utf-8',
    });
    res.end(JSON.stringify({ error: 'Method Not Allowed' }));
    return;
  }

  const rawUrl = String(req.url || '/');
  const rawUrlLower = rawUrl.toLowerCase();
  if (rawUrlLower.includes('..') || rawUrlLower.includes('%2e%2e') || rawUrlLower.includes('%5c') || rawUrl.includes('\\') || rawUrl.includes('\0')) {
    res.writeHead(403, { ...SECURITY_HEADERS, 'Content-Type': 'application/json; charset=utf-8' });
    res.end(JSON.stringify({ error: 'Forbidden' }));
    return;
  }

  let parsedUrl;
  try {
    parsedUrl = new URL(rawUrl, `http://${req.headers.host || 'localhost'}`);
  } catch {
    res.writeHead(400, { ...SECURITY_HEADERS, 'Content-Type': 'text/plain; charset=utf-8' });
    res.end('Bad Request');
    return;
  }

  const rawPathname = parsedUrl.pathname;

  if (rawPathname.startsWith('/api/')) {
    return handleAPI(req, res, rawPathname, parsedUrl);
  }

  // Exact root serves index.html
  if (rawPathname === '/') {
    serveStaticFile(req, res, INDEX_FILE, rawPathname);
    return;
  }

  // Try static asset inside public/
  const safePath = safeResolvePublicPath(rawPathname);
  if (!safePath) {
    res.writeHead(403, { ...SECURITY_HEADERS, 'Content-Type': 'application/json; charset=utf-8' });
    res.end(JSON.stringify({ error: 'Forbidden' }));
    return;
  }

  if (serveStaticFile(req, res, safePath, rawPathname)) {
    return;
  }

  // History API fallback for extensionless SPA routes
  const hasExt = path.extname(rawPathname) !== '';
  if (!hasExt && isSpaRoute(rawPathname)) {
    serveStaticFile(req, res, INDEX_FILE, '/index.html');
    return;
  }

  // Fallback for unknown paths without extension → 404 JSON or index if needed
  if (hasExt) {
    res.writeHead(404, { ...SECURITY_HEADERS, 'Content-Type': 'text/plain; charset=utf-8' });
    res.end('Not Found');
    return;
  }

  // Unknown extensionless non-API path: return 404 with SPA shell so client shows friendly Not Found
  const raw = fs.readFileSync(INDEX_FILE);
  sendBuffer(req, res, {
    statusCode: 404,
    body: raw,
    contentType: 'text/html; charset=utf-8',
    cacheControl: 'no-cache',
    compressible: true,
  });
}

function createServer() {
  return http.createServer(requestHandler);
}

if (require.main === module) {
  const server = createServer();

  server.listen(PORT, HOST, () => {
    console.log(`Kubernetes for All v${APP_VERSION} running at http://${HOST}:${PORT}`);
  });

  const shutdown = (signal) => {
    console.log(`\nReceived ${signal}. Shutting down gracefully...`);
    server.close(() => {
      console.log('Server closed cleanly.');
      process.exit(0);
    });
    setTimeout(() => {
      console.error('Forced exit after timeout.');
      process.exit(1);
    }, 5000).unref();
  };

  process.on('SIGTERM', () => shutdown('SIGTERM'));
  process.on('SIGINT', () => shutdown('SIGINT'));
}

module.exports = {
  createServer,
  requestHandler,
  APP_VERSION,
  TRACKS,
  ALL_LESSONS,
  glossary,
  cheatsheet,
  quizzes,
  projects,
};
