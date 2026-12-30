'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const http = require('node:http');
const zlib = require('node:zlib');
const fs = require('node:fs');
const path = require('node:path');

const { createServer, TRACKS, ALL_LESSONS, glossary, cheatsheet, quizzes, projects } = require('../server');
const pkg = require('../package.json');
const Core = require('../public/js/core');
const Diagrams = require('../public/js/diagrams');
const Sim = require('../public/js/simulator');
const Tools = require('../public/js/tools');

let server;
let baseUrl;

function request(urlPath, headers = {}) {
  return new Promise((resolve, reject) => {
    const req = http.request(`${baseUrl}${urlPath}`, { method: 'GET', headers }, (res) => {
      const chunks = [];
      res.on('data', (c) => chunks.push(c));
      res.on('end', () => {
        resolve({
          status: res.statusCode,
          headers: res.headers,
          raw: Buffer.concat(chunks),
        });
      });
    });
    req.on('error', reject);
    req.end();
  });
}

function rawHttpGet(rawPath) {
  return new Promise((resolve, reject) => {
    const url = new URL(baseUrl);
    const req = http.request({
      hostname: url.hostname,
      port: url.port,
      path: rawPath,
      method: 'GET',
    }, (res) => {
      const chunks = [];
      res.on('data', (c) => chunks.push(c));
      res.on('end', () => resolve({ status: res.statusCode, body: Buffer.concat(chunks).toString('utf8') }));
    });
    req.on('error', reject);
    req.end();
  });
}

test.before(async () => {
  server = createServer();
  await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
  const addr = server.address();
  baseUrl = `http://127.0.0.1:${addr.port}`;
});

test.after(async () => {
  await new Promise((resolve) => server.close(resolve));
});

/* ─────────────────── 1. API & Server Checks ─────────────────── */
test('API endpoints return valid JSON and expected counts', async () => {
  const health = await request('/api/health');
  assert.equal(health.status, 200);
  const hJson = JSON.parse(health.raw.toString('utf8'));
  assert.equal(hJson.status, 'ok');
  assert.equal(hJson.lessons, 36);
  assert.ok(hJson.glossaryTerms >= 40);
  assert.ok(hJson.cheatsheetCommands >= 50);
  assert.ok(hJson.quizQuestions >= 27);
  assert.equal(hJson.projects, 3);

  const curr = await request('/api/curriculum');
  assert.equal(curr.status, 200);
  const cJson = JSON.parse(curr.raw.toString('utf8'));
  assert.equal(cJson.tracks.length, 3);
  cJson.tracks.forEach((t) => {
    assert.equal(t.lessons.length, 12);
    assert.ok(t.commonMistakes.length >= 3);
    assert.ok(t.interviewPrep.length >= 3);
  });

  const lessons = await request('/api/lessons');
  assert.equal(lessons.status, 200);
  assert.equal(JSON.parse(lessons.raw.toString('utf8')).total, 36);

  const one = await request('/api/lessons/pods-explained');
  assert.equal(one.status, 200);
  const oJson = JSON.parse(one.raw.toString('utf8'));
  assert.equal(oJson.slug, 'pods-explained');
  assert.ok(oJson.prev && oJson.next);

  const missing = await request('/api/lessons/nonexistent-lesson-xyz');
  assert.equal(missing.status, 404);

  const gloss = await request('/api/glossary');
  assert.equal(gloss.status, 200);
  assert.ok(JSON.parse(gloss.raw.toString('utf8')).total >= 40);

  const cs = await request('/api/cheatsheet');
  assert.equal(cs.status, 200);
  assert.ok(JSON.parse(cs.raw.toString('utf8')).total >= 50);

  const qz = await request('/api/quizzes');
  assert.equal(qz.status, 200);
  assert.ok(JSON.parse(qz.raw.toString('utf8')).total >= 27);

  const prj = await request('/api/projects');
  assert.equal(prj.status, 200);
  assert.equal(JSON.parse(prj.raw.toString('utf8')).total, 3);

  const search = await request('/api/search?q=ingress');
  assert.equal(search.status, 200);
  const sJson = JSON.parse(search.raw.toString('utf8'));
  assert.ok(sJson.total > 0);
  assert.ok(sJson.results.lessons.length > 0);
});

test('Compression (Brotli & gzip) and ETags (304 Not Modified)', async () => {
  const br = await request('/api/curriculum', { 'Accept-Encoding': 'br, gzip' });
  assert.equal(br.status, 200);
  assert.equal(br.headers['content-encoding'], 'br');
  const decompressedBr = zlib.brotliDecompressSync(br.raw).toString('utf8');
  assert.equal(JSON.parse(decompressedBr).totalLessons, 36);

  const gz = await request('/api/curriculum', { 'Accept-Encoding': 'gzip' });
  assert.equal(gz.status, 200);
  assert.equal(gz.headers['content-encoding'], 'gzip');
  const decompressedGz = zlib.gunzipSync(gz.raw).toString('utf8');
  assert.equal(JSON.parse(decompressedGz).totalLessons, 36);

  const etag = gz.headers.etag;
  assert.ok(etag);
  const cached = await request('/api/curriculum', { 'If-None-Match': etag });
  assert.equal(cached.status, 304);
});

test('PWA headers, security headers, and SPA routes', async () => {
  const manifest = await request('/manifest.json');
  assert.equal(manifest.status, 200);
  assert.match(manifest.headers['content-type'], /application\/manifest\+json/);
  const mJson = JSON.parse(manifest.raw.toString('utf8'));
  assert.ok(Array.isArray(mJson.shortcuts) && mJson.shortcuts.length >= 3);

  const sw = await request('/sw.js');
  assert.equal(sw.status, 200);
  assert.equal(sw.headers['service-worker-allowed'], '/');
  assert.match(sw.headers['cache-control'], /no-cache/);

  const home = await request('/');
  assert.equal(home.status, 200);
  assert.ok(home.headers['content-security-policy']);
  assert.equal(home.headers['x-content-type-options'], 'nosniff');
  assert.equal(home.headers['x-frame-options'], 'DENY');
  assert.ok(home.headers['referrer-policy']);
  assert.ok(home.headers['permissions-policy']);

  const routes = ['/learn', '/learn/pods-explained', '/sandbox', '/builder', '/projects', '/glossary', '/cheatsheet', '/quiz', '/profile'];
  for (const r of routes) {
    const resp = await request(r);
    assert.equal(resp.status, 200, `SPA route ${r} should return 200`);
    assert.match(resp.headers['content-type'], /text\/html/);
  }
});

test('Path traversal attempts are strictly blocked', async () => {
  const payloads = ['/../package.json', '/%2e%2e/server.js', '/icons/../../server.js', '/..\\server.js'];
  for (const p of payloads) {
    const resp = await rawHttpGet(p);
    assert.ok(resp.status === 400 || resp.status === 403, `Expected 400/403 for ${p}, got ${resp.status}`);
  }
});

/* ─────────────────── 2. Pedagogy & Data Integrity Checks ─────────────────── */
test('Every single lesson meets strict pedagogical completeness', () => {
  const glossaryIds = new Set(glossary.map((g) => g.id));
  assert.equal(ALL_LESSONS.length, 36);

  for (const l of ALL_LESSONS) {
    assert.ok(Array.isArray(l.objectives) && l.objectives.length === 3, `${l.slug}: expected 3 objectives`);
    assert.ok(typeof l.plainEnglish === 'string' && l.plainEnglish.length > 40, `${l.slug}: plainEnglish too short`);
    assert.ok(Array.isArray(l.keyTerms) && l.keyTerms.length >= 2, `${l.slug}: needs keyTerms`);
    for (const termId of l.keyTerms) {
      assert.ok(glossaryIds.has(termId), `${l.slug}: unknown glossary keyTerm "${termId}"`);
    }

    const codeSections = l.sections.filter((s) => Boolean(s.code));
    assert.ok(codeSections.length >= 1, `${l.slug}: needs at least one code section`);
    for (const cs of codeSections) {
      assert.ok(Array.isArray(cs.breakdown) && cs.breakdown.length >= 2, `${l.slug}: code section "${cs.heading}" missing breakdown`);
    }

    assert.ok(typeof l.proTip === 'string' && l.proTip.length > 20, `${l.slug}: missing proTip`);
    assert.ok(l.dosAndDonts && l.dosAndDonts.dos.length >= 2 && l.dosAndDonts.donts.length >= 2, `${l.slug}: missing Do's/Don'ts`);
    assert.ok(l.miniQuiz && l.miniQuiz.options.length >= 3, `${l.slug}: missing miniQuiz`);
    assert.ok(l.miniQuiz.answerIndex >= 0 && l.miniQuiz.answerIndex < l.miniQuiz.options.length, `${l.slug}: invalid miniQuiz answerIndex`);
  }
});

test('Zero duplicate IDs, zero odd backticks/bold markers, and valid quiz answers', () => {
  const checkUnique = (arr, field, label) => {
    const seen = new Set();
    for (const item of arr) {
      assert.ok(!seen.has(item[field]), `Duplicate ${label}: ${item[field]}`);
      seen.add(item[field]);
    }
  };
  checkUnique(ALL_LESSONS, 'id', 'lesson id');
  checkUnique(ALL_LESSONS, 'slug', 'lesson slug');
  checkUnique(glossary, 'id', 'glossary id');
  checkUnique(cheatsheet, 'id', 'cheatsheet id');
  checkUnique(quizzes, 'id', 'quiz id');
  checkUnique(projects, 'id', 'project id');

  for (const q of quizzes) {
    assert.ok(q.options.length >= 3, `Quiz ${q.id} needs options`);
    assert.ok(q.answerIndex >= 0 && q.answerIndex < q.options.length, `Quiz ${q.id} invalid answerIndex`);
  }

  const checkMd = (str, ctx) => {
    if (typeof str !== 'string') return;
    const bt = (str.match(/`/g) || []).length;
    assert.equal(bt % 2, 0, `Odd backticks in ${ctx}: ${str}`);
    const noCode = str.replace(/`[^`]*`/g, '');
    const stars = (noCode.match(/\*\*/g) || []).length;
    assert.equal(stars % 2, 0, `Odd ** markers in ${ctx}: ${str}`);
  };

  for (const l of ALL_LESSONS) {
    checkMd(l.title, `${l.slug}.title`);
    checkMd(l.summary, `${l.slug}.summary`);
    checkMd(l.plainEnglish, `${l.slug}.plainEnglish`);
    checkMd(l.proTip, `${l.slug}.proTip`);
    l.objectives.forEach((o, i) => checkMd(o, `${l.slug}.objectives[${i}]`));
    l.sections.forEach((s, i) => {
      checkMd(s.heading, `${l.slug}.sec[${i}].heading`);
      checkMd(s.body, `${l.slug}.sec[${i}].body`);
    });
  }
  quizzes.forEach((q) => {
    checkMd(q.question, `${q.id}.question`);
    checkMd(q.explanation, `${q.id}.explanation`);
    q.options.forEach((o, i) => checkMd(o, `${q.id}.opt[${i}]`));
  });
});

test('Generated PWA PNG icons exist and are non-empty', () => {
  const iconFiles = ['icon-192.png', 'icon-512.png', 'maskable-512.png', 'apple-touch-icon.png'];
  for (const f of iconFiles) {
    const p = path.join(__dirname, '..', 'public', 'icons', f);
    const stat = fs.statSync(p);
    assert.ok(stat.size > 1000, `${f} should be > 1KB`);
  }
});

/* ─────────────────── 3. Client-Side Modules & Markdown ─────────────────── */
test('Inline markdown parser protects code spans from italic parsing', () => {
  const html = Core.renderInlineMd('Use `kubectl get *` and **bold** and *italic*.');
  assert.match(html, /<code class="inline-code">kubectl get \*<\/code>/);
  assert.match(html, /<strong>bold<\/strong>/);
  assert.match(html, /<em>italic<\/em>/);
});

test('Simulator executes commands, chains &&, autocompletes, and completes labs/debug scenarios', () => {
  const sim = Sim.createInitialState();
  const r1 = Sim.runCommand(sim, 'kubectl get nodes && kubectl create namespace staging');
  assert.equal(r1.results.length, 2);
  assert.ok(sim.namespaces.includes('staging'));
  assert.ok(r1.newlyCompletedLabs.some((l) => l.id === 'lab-1'));
  assert.ok(r1.newlyCompletedLabs.some((l) => l.id === 'lab-2'));

  Sim.runCommand(sim, 'kubectl scale deploy/web-app --replicas=4');
  assert.equal(sim.deployments.find((d) => d.name === 'web-app').replicas, 4);

  const ac = Sim.autocomplete('kubectl roll');
  assert.ok(ac.some((c) => c.includes('rollout')));

  // Debug scenario: broken selector
  const dbg = Sim.DEBUG_SCENARIOS[0];
  dbg.setup(sim);
  assert.equal(dbg.check(sim), false);
  Sim.runCommand(sim, 'kubectl patch svc orders-svc --selector=app=orders');
  assert.equal(dbg.check(sim), true);
});

test('Studio tools (generator, linter, visualizer, composer) work accurately', () => {
  const gen = Tools.generateManifest(Tools.GENERATOR_PRESETS['hardened-bank']);
  assert.ok(gen.score >= 95);
  assert.match(gen.yaml, /runAsNonRoot: true/);
  assert.match(gen.yaml, /readOnlyRootFilesystem: true/);
  assert.match(gen.yaml, /PodDisruptionBudget/);

  const goodLint = Tools.lintYAML(gen.yaml);
  assert.equal(goodLint.findings.filter((f) => f.severity === 'critical').length, 0);
  assert.ok(goodLint.score >= 95);

  const badLint = Tools.lintYAML('apiVersion: apps/v1\nkind: Deployment\nmetadata:\n\tname: bad\nspec:\n  template:\n    spec:\n      containers:\n        - name: c\n          image: nginx:latest\n          securityContext:\n            privileged: true');
  assert.ok(badLint.findings.some((f) => f.rule === 'YAML_TAB'));
  assert.ok(badLint.findings.some((f) => f.rule === 'PRIVILEGED_CONTAINER'));
  assert.ok(badLint.findings.some((f) => f.rule === 'IMAGE_LATEST'));
  assert.ok(badLint.score < 40);

  assert.equal(Tools.TRAFFIC_STEPS.length, 5);

  const cmd = Tools.composeKubectlCommand({ action: 'get', resource: 'pods', allNamespaces: true, wide: true });
  assert.equal(cmd, 'kubectl get pods -A -o wide');
});

test('Zero leftover template placeholders anywhere in data or public/', () => {
  const filesToCheck = [
    path.join(__dirname, '..', 'server.js'),
    path.join(__dirname, '..', 'README.md'),
    path.join(__dirname, '..', 'public', 'index.html'),
    path.join(__dirname, '..', 'public', 'js', 'app.js'),
  ];
  for (const f of filesToCheck) {
    const content = fs.readFileSync(f, 'utf8');
    assert.ok(!content.includes('{{TOPIC}}'), `Found leftover placeholder in ${f}`);
  }
});

test('Unified version sync across package.json, sw.js, and index.html', () => {
  const swText = fs.readFileSync(path.join(__dirname, '..', 'public', 'sw.js'), 'utf8');
  const htmlText = fs.readFileSync(path.join(__dirname, '..', 'public', 'index.html'), 'utf8');
  assert.ok(swText.includes(`k8s4all-v${pkg.version}`), 'sw.js CACHE_VERSION matches package.json');
  assert.ok(swText.includes(`?v=${pkg.version}`), 'sw.js ASSET_VER matches package.json');
  assert.ok(htmlText.includes(`?v=${pkg.version}`), 'index.html asset version matches package.json');
  assert.ok(swText.includes('diagrams.js'), 'sw.js precaches diagrams.js');
});

test('Upgrades: applyYAML, YAML challenges, QoS/HPA sim, heredoc, diagrams & cert API filters', async () => {
  // Expanded counts
  assert.ok(glossary.length >= 65);
  assert.ok(cheatsheet.length >= 75);
  assert.ok(quizzes.length >= 45);
  assert.ok(Object.keys(Diagrams).length >= 10);

  // New v1.3.0 Sandbox drills: jsonpath, custom-columns, taint/untaint, netpol delete
  const sim3 = Sim.createInitialState();
  const jp = Sim.runCommand(sim3, 'kubectl get pods -o jsonpath="{.items[*].status.podIP}"');
  assert.match(jp.results[0].output, /10\.244\./);
  assert.ok(jp.newlyCompletedLabs.some((l) => l.id === 'lab-7'));
  // Regression: running commands on clean default cluster must NOT auto-complete unloaded debug scenarios
  assert.equal(jp.newlyCompletedDebug.length, 0);

  const cc = Sim.runCommand(sim3, 'kubectl get pods -o custom-columns=NAME:.metadata.name,IP:.status.podIP,NODE:.spec.nodeName');
  assert.match(cc.results[0].output, /NAME\s+IP\s+NODE/);
  assert.ok(cc.newlyCompletedLabs.some((l) => l.id === 'lab-8'));

  assert.equal(Sim.DEBUG_SCENARIOS.length, 6);
  const taintDbg = Sim.DEBUG_SCENARIOS.find((d) => d.id === 'dbg-pending-taint');
  taintDbg.setup(sim3);
  assert.equal(taintDbg.check(sim3), false);
  Sim.runCommand(sim3, 'kubectl taint nodes worker-2 gpu=true:NoSchedule-');
  assert.equal(taintDbg.check(sim3), true);

  const npDbg = Sim.DEBUG_SCENARIOS.find((d) => d.id === 'dbg-netpol-dns');
  npDbg.setup(sim3);
  assert.equal(npDbg.check(sim3), false);
  Sim.runCommand(sim3, 'kubectl delete netpol deny-egress');
  assert.equal(npDbg.check(sim3), true);

  const tpDbg = Sim.DEBUG_SCENARIOS.find((d) => d.id === 'dbg-targetport');
  tpDbg.setup(sim3);
  assert.equal(tpDbg.check(sim3), false);
  Sim.runCommand(sim3, 'kubectl expose deploy/checkout --port=80 --target-port=8080 --name=checkout-svc');
  assert.equal(tpDbg.check(sim3), true);

  // Cert filter API endpoints
  const cksQuiz = await request('/api/quizzes?cert=CKS');
  assert.equal(cksQuiz.status, 200);
  assert.ok(JSON.parse(cksQuiz.raw.toString('utf8')).total >= 5);

  const ckadCs = await request('/api/cheatsheet?cert=CKAD');
  assert.equal(ckadCs.status, 200);
  assert.ok(JSON.parse(ckadCs.raw.toString('utf8')).total >= 8);

  // applyYAML spawns live Deployment + Service inside simulator
  const sim = Sim.createInitialState();
  const sample = Tools.generateManifest(Tools.GENERATOR_PRESETS['node-api']).yaml;
  const ap = Sim.applyYAML(sim, sample);
  assert.equal(ap.type, 'success');
  assert.ok(sim.deployments.some((d) => d.name === 'orders-api'));
  assert.ok(sim.services.some((s) => s.name === 'orders-api-svc'));

  // YAML challenges start broken
  assert.equal(Tools.YAML_CHALLENGES.length, 6);
  for (const ch of Tools.YAML_CHALLENGES) {
    assert.equal(ch.check(ch.broken), false, `Challenge ${ch.id} broken snippet should initially fail`);
  }

  // QoS & HPA calculator
  const guaranteed = Tools.computeResourceSimulation({ replicas: 2, cpuReq: 500, cpuLim: 500, memReq: 512, memLim: 512, loadCpu: 700, hpaTarget: 70, minRep: 2, maxRep: 10 });
  assert.equal(guaranteed.qos, 'Guaranteed');
  assert.ok(guaranteed.predictedHpa > 2);

  // Heredoc wrapper
  const hd = Tools.wrapHeredoc('kind: Pod', 'pod.yaml');
  assert.match(hd, /^kubectl apply -f - <<'EOF'/);
  assert.match(hd, /EOF$/);

  // Composer regression: logs uses pod name directly (not "kubectl logs pods <name>")
  assert.equal(Tools.composeKubectlCommand({ action: 'logs', resource: 'pods', name: 'api-1', previous: true }), 'kubectl logs api-1 --previous');
  assert.equal(Tools.composeKubectlCommand({ action: 'scale', resource: 'deploy', name: 'web', replicas: 5 }), 'kubectl scale deploy/web --replicas=5');

  // Every glossary term is linked in at least one lesson
  const usedTerms = new Set(ALL_LESSONS.flatMap((l) => l.keyTerms));
  const unused = glossary.filter((g) => !usedTerms.has(g.id)).map((g) => g.id);
  assert.deepEqual(unused, [], `Unused glossary terms found: ${unused.join(', ')}`);

  // applyYAML extracts metadata.name cleanly without picking container name
  const sim2 = Sim.createInitialState();
  Sim.applyYAML(sim2, `apiVersion: apps/v1\nkind: Deployment\nmetadata:\n  name: real-app\n  namespace: custom-ns\nspec:\n  replicas: 2\n  template:\n    spec:\n      containers:\n        - name: wrong-container-name\n          image: nginx:1.27-alpine`);
  assert.ok(sim2.deployments.some((d) => d.name === 'real-app' && d.namespace === 'custom-ns'));
  assert.ok(!sim2.deployments.some((d) => d.name === 'wrong-container-name'));
});
