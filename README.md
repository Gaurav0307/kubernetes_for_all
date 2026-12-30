<p align="center">
  <img src="assets/banner.svg" alt="Kubernetes for All Banner" width="100%">
</p>

<p align="center">
  <img alt="Version 1.3.1" src="https://img.shields.io/badge/version-1.3.1-0ea5e9?style=for-the-badge">
  <img alt="36 Lessons" src="https://img.shields.io/badge/lessons-36_(3_tracks)-326ce5?style=for-the-badge">
  <img alt="Zero Runtime Dependencies" src="https://img.shields.io/badge/dependencies-0_runtime-10b981?style=for-the-badge">
  <img alt="Offline First PWA" src="https://img.shields.io/badge/PWA-100%25_Offline-326ce5?style=for-the-badge">
  <img alt="Node 22" src="https://img.shields.io/badge/Node.js-22+-339933?style=for-the-badge">
  <img alt="Tests 13 Passing" src="https://img.shields.io/badge/tests-13%2F13_passing-10b981?style=for-the-badge">
  <img alt="License MIT" src="https://img.shields.io/badge/License-MIT-8b5cf6?style=for-the-badge">
</p>

<p align="center">
  <strong>Learn Kubernetes from Beginner → Intermediate → Advanced completely offline.</strong><br>
  Designed so a complete beginner understands every single word, flag, YAML directive, and line of code with zero confusion.
</p>

---

## Why Kubernetes for All?

| Feature | Benefit | Feature | Benefit |
| :--- | :--- | :--- | :--- |
| **Plain-English First** | Warm everyday analogies before showing a single line of YAML | **Line-by-Line Breakdown** | Every code block explains each flag, key, and directive right underneath |
| **100% Offline PWA** | Pre-caches static shell + all `/api/*` data — zero CDNs or external fonts | **Zero Runtime Deps** | Powered strictly by Node.js built-ins (`http`, `fs`, `path`, `zlib`, `crypto`) |
| **Interactive Sandbox** | Simulated `kubectl` terminal, real `apply` bridge, 6 XP labs & 3 debug scenarios | **Hardened Container** | Minimal Alpine, non-root `node` user, read-only FS, `cap_drop: [ALL]` |
| **Visual Mental Models** | 10 inline offline SVG diagrams + interactive request traffic flow visualizer | **Mobile-First & Installable** | Bottom nav + compact missing-items footer (`<1024px`) & one-click Install button |

---

## Lesson Anatomy & Built-In Diagrams

Every single one of the **36 lessons** includes:
1. **`objectives`** — 3 crisp takeaway goals.
2. **`plainEnglish`** — Warm, zero-jargon everyday analogy before showing code.
3. **`keyTerms`** — Tappable glossary pills revealing full definitions + analogies inline (all 66 glossary terms linked).
4. **`sections`** — Step-by-step prose, comparison tables, callouts (`tip`, `warning`, `info`), and annotated YAML/Bash.
5. **`breakdown`** — Flag-by-flag / line-by-line explanation directly underneath every code block.
6. **`proTip`** — Real-world senior-engineer insight.
7. **`dosAndDonts`** — Green/red side-by-side cards (stacking cleanly on mobile).
8. **`miniQuiz`** — Instant inline comprehension check with explanation.

**10 Inline Offline SVG Diagrams** (`public/js/diagrams.js`): `cluster-architecture`, `pod-lifecycle-and-restarts`, `deployments-and-rollouts`, `services-and-dns`, `graceful-shutdown-prestop`, `network-policies`, `persistent-storage`, `rbac-and-serviceaccounts`, `gateway-api-basics`, and `autoscaling-hpa` (rendered on a crisp dark-blueprint surface in both light and dark modes).

**Certification Domain Prep (`CKA` / `CKAD` / `CKS`)**: Every lesson, cheat sheet command, and quiz question is tagged by exam domain. Filter directly on `/learn?cert=CKA|CKAD|CKS`, `/cheatsheet`, or launch domain-specific mock exams on `/quiz`.

---

## Learning Roadmap

<p align="center">
  <img src="assets/roadmap.svg" alt="Kubernetes Learning Roadmap" width="100%">
</p>

<details>
<summary><strong>Track 1 · Beginner Foundations (12 Lessons)</strong></summary>

| # | Lesson | Slug | Focus |
| :-: | :--- | :--- | :--- |
| 1 | What Is Kubernetes & Why Does It Exist? | `why-kubernetes` | Containers, orchestration & `kubectl` |
| 2 | Cluster Architecture: Brain vs. Muscle | `cluster-architecture` | Control plane vs. worker nodes |
| 3 | Pods: The Smallest Unit in Kubernetes | `pods-explained` | Single & sidecar Pod manifests |
| 4 | Reading & Writing YAML Manifests Fearlessly | `yaml-manifests` | 4 core keys, `--dry-run=client`, `explain` |
| 5 | Namespaces, Labels & Selectors | `namespaces-labels-selectors` | Isolation, filtering & metadata |
| 6 | Deployments, Scaling & Zero-Downtime Rollouts | `deployments-and-rollouts` | ReplicaSets, `maxSurge`, `rollout undo` |
| 7 | Services & Built-In DNS | `services-and-dns` | `ClusterIP`, `NodePort`, `LoadBalancer`, CoreDNS |
| 8 | Your Daily `kubectl` Debugging Toolkit | `kubectl-essentials` | `describe`, `logs --previous`, `port-forward` |
| 9 | The Pod Lifecycle: From `Pending` to `Succeeded` | `pod-lifecycle-and-restarts` | Phases, `restartPolicy` & exit codes `0`/`1`/`137`/`143` |
| 10 | Multi-Container Pods: Sidecars & Init Containers | `multi-container-pods` | Shared `emptyDir` & `-c` container logs |
| 11 | Imperative vs. Declarative | `imperative-vs-declarative` | Fast CLI vs. GitOps & `kubectl diff` |
| 12 | `kubeconfig` & Contexts | `kubeconfig-and-contexts` | Multi-cluster safety & default namespaces |

</details>

<details>
<summary><strong>Track 2 · Intermediate Operations (12 Lessons)</strong></summary>

| # | Lesson | Slug | Focus |
| :-: | :--- | :--- | :--- |
| 13 | ConfigMaps & Secrets | `configmaps-and-secrets` | Externalized config & base64 safety |
| 14 | Ingress: Smart HTTP Routing & TLS | `ingress-routing` | Host/path routing & `cert-manager` |
| 15 | Health Probes | `health-probes` | `startup`, `readiness`, and `liveness` probes |
| 16 | Resource Requests, Limits & QoS | `requests-and-limits` | CPU throttling, `OOMKilled` & QoS tiers |
| 17 | Persistent Storage | `persistent-storage` | Volumes, PV, PVC & `StorageClass` |
| 18 | StatefulSets | `statefulsets` | Sticky hostnames & headless Services |
| 19 | DaemonSets, Jobs & CronJobs | `daemonsets-jobs-cronjobs` | Node agents & scheduled batch workloads |
| 20 | Autoscaling with HPA | `autoscaling-hpa` | Dynamic replica scaling on CPU metrics |
| 21 | ResourceQuotas & LimitRanges | `resource-quotas-limitranges` | Namespace caps & default container bounds |
| 22 | Gateway API Basics | `gateway-api-basics` | `Gateway`, `HTTPRoute` & canary weight splitting |
| 23 | Graceful Shutdowns & `preStop` Hooks | `graceful-shutdown-prestop` | Zero-502 rolling updates & `SIGTERM` |
| 24 | The Downward API & Dynamic Metadata | `downward-api-and-env` | Injecting Pod name, IP & limits without RBAC |

</details>

<details>
<summary><strong>Track 3 · Advanced & Production (12 Lessons)</strong></summary>

| # | Lesson | Slug | Focus |
| :-: | :--- | :--- | :--- |
| 25 | RBAC & ServiceAccounts | `rbac-and-serviceaccounts` | Least-privilege Roles & `auth can-i` |
| 26 | NetworkPolicies | `network-policies` | Default-deny firewalls & DNS egress |
| 27 | Container Security & Hardening | `container-hardening` | `SecurityContext` & Pod Security Admission |
| 28 | Advanced Scheduling | `scheduling-taints-affinity` | Taints, tolerations & topology spread |
| 29 | Node Drains & PodDisruptionBudgets | `disruption-budgets-upgrades` | Safe `cordon`/`drain` upgrades |
| 30 | Helm Packaging | `helm-packaging` | Reusable Charts & Kustomize comparison |
| 31 | GitOps with Argo CD & Flux | `gitops-argo-flux` | Pull-based sync & drift self-healing |
| 32 | CRDs, Operators & Observability | `crds-operators-observability` | Custom APIs, metrics, logs & traces |
| 33 | Service Meshes & Mutual TLS (mTLS) | `service-mesh-and-mtls` | Pod-to-Pod identity encryption & trade-offs |
| 34 | Admission Controllers & Policy as Code | `admission-controllers-opa` | Kyverno, CEL policies & `Audit` vs `Enforce` |
| 35 | `etcd` Backups & Cluster Upgrades | `cluster-upgrades-etcd-backup` | `etcdctl` snapshots & version skew policy |
| 36 | Kubernetes FinOps & Rightsizing | `finops-and-rightsizing` | VPA, Karpenter, Spot pools & cost cuts |

</details>

---

## Interactive Tools Matrix

| Route | Tool | What You Can Do |
| :--- | :--- | :--- |
| `/sandbox` | **`kubectl` Sandbox** | Execute commands, `Tab` autocomplete, `↑`/`↓` history, `&&` chaining, **8 XP labs** (incl. `jsonpath` & `custom-columns`), **6 CKA/CKAD/CKS debug scenarios**, Live State Inspector |
| `/builder?tab=generator` | **YAML Generator** | 4 presets, custom name/port/replicas, hardening toggles, live readiness score, Apply in Sandbox, Copy Heredoc, Download & Share |
| `/builder?tab=linter` | **YAML Linter** | IDE line-number gutter, click-finding-to-jump, severity badges, score, Apply in Sandbox & `Ctrl+Enter` |
| `/builder?tab=challenges` | **Fix the YAML** | 6 broken-YAML debugging puzzles with instant verification, hints & XP rewards |
| `/builder?tab=calc` | **QoS & HPA Sim** | Live sliders for QoS class (`Guaranteed`/`Burstable`/`BestEffort`), node packing & HPA scaling |
| `/builder?tab=visualizer` | **Traffic Visualizer** | Click through Client → Ingress → Service → Endpoints → Pod with live headers & failure points |
| `/builder?tab=composer` | **Command Composer** | Visual form generating copy-ready `kubectl` commands with one-click **Run in Sandbox** |
| `/projects` | **Capstone Projects** | 3 end-to-end builds + **`kind`/`k3d`/`minikube` real-cluster setup bridge**, teardown steps, Copy Heredoc & XP |
| `/glossary` | **Plain-English Glossary** | 66 searchable, printable terms with everyday analogies |
| `/cheatsheet` | **Cheat Sheet** | 78 categorized commands with `CKA`/`CKAD`/`CKS` badges, fast in-place filtering & print PDF |
| `/quiz` | **Smart Quizzes** | 48 questions, 5-Min Review, `CKA`/`CKAD`/`CKS` domain exams, Review Missed & 15-Q Mock Exam |
| `/profile` | **Progress & Certificate** | Rank badge, XP, 7-day streak calendar, saved lesson bookmarks, offline cache storage estimate, **Install Offline App**, JSON backup/restore, High-Contrast Code toggle, Reset All & Canvas PNG Certificate |

---

## Keyboard Shortcuts, Navigation & PWA Features

| Shortcut / Control | Where | Action |
| :--- | :--- | :--- |
| `Ctrl+K` / `⌘K` | Anywhere | Open instant offline global search (with offline in-memory fallback) |
| `j` / `k` | Lesson reader | Jump to next / previous lesson (ignored inside inputs or with modifier keys) |
| `Swipe Left / Right` | Lesson reader (touch) | Navigate smoothly between adjacent lessons |
| `A−` / `A+` | Lesson reader | Adjust reading font scale (persisted in `localStorage`) |
| `Ctrl+Enter` / `⌘Enter` | YAML Linter | Run rules-based security & reliability audit immediately |
| `Tab` / `↑` / `↓` | `kubectl` Sandbox | Autocomplete commands & navigate terminal history (`&&` chaining supported) |
| `Escape` | Modals | Close Global Search or Install Guide modal |

- **Responsive Navigation**: 7-link sticky top nav on desktop (`>= 1024px`). Below `1024px`, the fixed 5-item bottom nav (`Home`, `Learn`, `Sandbox`, `Studio`, `Profile`) pairs with a compact mobile/tablet footer displaying the 4 remaining menu items (`Projects`, `Glossary`, `Cheat Sheet`, `Quiz`).
- **PWA Installation**: Always-visible **Install** button (header on `>360px` & `/profile`) triggering native `beforeinstallprompt` where supported or a cross-browser **Install Guide** modal (Chrome/Edge & Safari iOS/macOS), hiding automatically once installed in `standalone` mode.
- **Reading Progress & CTA**: Live gradient reading-progress bar on lesson pages and a **Continue Where You Left Off** hero CTA on `/`.

---

## Hardening Diff: Bare Pod vs. Production Container

```diff
 apiVersion: apps/v1
 kind: Deployment
 spec:
-  replicas: 1
+  replicas: 3
   template:
     spec:
+      securityContext:
+        runAsNonRoot: true
+        runAsUser: 10001
+        seccompProfile: { type: RuntimeDefault }
       containers:
         - name: api
-          image: node:latest
+          image: node:22-alpine
+          securityContext:
+            allowPrivilegeEscalation: false
+            readOnlyRootFilesystem: true
+            capabilities: { drop: ["ALL"] }
+          resources:
+            requests: { cpu: "200m", memory: "256Mi" }
+            limits: { cpu: "500m", memory: "512Mi" }
+          readinessProbe:
+            httpGet: { path: /readyz, port: 3000 }
```

---

## Architecture

```mermaid
flowchart LR
  Browser["Browser / Installed PWA"] --> SW["sw.js (Cache-First + API SWR)"]
  SW --> Server["server.js (Node Built-ins Only)"]
  Server --> Security["Security Headers + ETag + Br/Gzip"]
  Security --> Static["public/ (HTML/CSS/JS/Icons)"]
  Security --> API["REST API (/api/*)"]
  API --> Data["data/ (3 Tracks × 12 Lessons + Ref Data)"]
```

---

## REST API Reference

| Endpoint | Description |
| :--- | :--- |
| `GET /api/health` | Health status, version, uptime, and dataset counts |
| `GET /api/curriculum` | Track metadata, lesson summaries, Common Mistakes & Interview Prep |
| `GET /api/lessons` | Flat list of all 36 lessons (supports `?track=beginner|intermediate|advanced`) |
| `GET /api/lessons/:slug` | Full lesson payload with `prev`/`next` navigation links |
| `GET /api/glossary` | 66 plain-English Kubernetes terms with analogies (supports `?q=...`) |
| `GET /api/cheatsheet` | 78 categorized commands with `CKA`/`CKAD`/`CKS` tags (supports `?category=...&cert=...`) |
| `GET /api/quizzes` | 48 questions across 3 tracks (supports `?track=...&cert=...`) |
| `GET /api/projects` | 3 end-to-end capstone projects |
| `GET /api/search?q=...` | Offline full-text search across lessons, code, glossary, commands & projects |

---

## Security, Performance & Container Hardening

- **HTTP Security Headers**: Strict `Content-Security-Policy` (`script-src 'self'` with zero inline scripts via `theme-init.js`), `X-Content-Type-Options: nosniff`, `X-Frame-Options: DENY`, `Referrer-Policy: strict-origin-when-cross-origin`, `Permissions-Policy`, and `Cross-Origin-Opener-Policy: same-origin`.
- **Path-Traversal Protection**: Raw `req.url` checked before `new URL()` normalization — blocks `..`, `%2e%2e`, backslashes, and null bytes with `403 Forbidden`.
- **Compression & Caching**: **Brotli (`br`)** with **gzip** fallback, ETags (`304 Not Modified`), `immutable` caching for versioned `?v=1.3.1` assets, `no-cache` + `Service-Worker-Allowed: /` for `sw.js`, and unified version sync across `package.json`, `server.js`, `sw.js`, and `index.html`.
- **Hardened Docker & Compose**: Minimal `node:22-alpine`, non-root `node` user, shell-form `HEALTHCHECK`, exec-form `CMD`, `init: true`, `read_only: true`, `tmpfs: [/tmp]`, `cap_drop: [ALL]`, `no-new-privileges:true`, log rotation (`10m × 3`), memory limit (`256M`), and CPU limit (`0.50`).
- **CI Pipeline** (`.github/workflows/ci.yml`): Runs `npm run check`, `npm test`, verifies all generated PWA PNG icons, validates `docker compose config --quiet`, and builds the hardened Docker image.

---

## Quick Start

### Local (Node.js 20+)
```bash
npm start
# Open http://localhost:3000
```

### Environment Variables

| Variable | Default | Purpose |
| :--- | :--- | :--- |
| `HOST` | `0.0.0.0` | Network interface to bind |
| `PORT` | `3000` | HTTP server port |
| `NODE_ENV` | `production` (Docker) | Runtime environment mode |

### Docker Compose (Hardened)
```bash
docker compose up --build -d
# Health check: http://localhost:3000/api/health
```

### Scripts, Tests & Verification
```bash
npm run icons   # Regenerate zero-dependency PNG PWA icons in public/icons/
npm run check   # node --check syntax validation on all 17 JS files
npm test        # Run all 13 node:test checks
```

**Test Suite Summary (`tests/app.test.js` — 13/13 passing):**
- All 9 REST API endpoints & `?cert=` / `?track=` / `?q=` filters
- Brotli (`br`) & gzip compression + ETag `304 Not Modified`
- PWA manifest/SW headers, security headers & SPA History API fallback routes
- Raw & encoded path-traversal blocking (`403`)
- Strict pedagogical completeness across all **36 lessons** (objectives, `plainEnglish`, valid `keyTerms`, code `breakdown`, `proTip`, Do's/Don'ts, `miniQuiz`)
- Zero duplicate IDs, zero unused glossary terms, zero odd backticks/bold markers & valid quiz answers
- Generated PNG PWA icons check & zero leftover template placeholders
- Inline markdown code-span protection, simulator (`&&` chaining, autocomplete, labs, debug scenarios, `applyYAML` metadata scoping)
- Studio tools (generator, linter, traffic visualizer, composer regression, 6 YAML puzzles, QoS/HPA calculator, bash heredoc wrapper)
- Unified cache/asset version sync across `package.json`, `sw.js`, and `index.html`

---

## Project Structure

```text
kubernetes_for_all/
├── package.json
├── server.js
├── Dockerfile
├── compose.yaml
├── .dockerignore
├── .github/workflows/ci.yml
├── scripts/
│   └── generate-icons.js
├── assets/
│   ├── banner.svg
│   ├── roadmap.svg
│   └── wave-footer.svg
├── data/
│   ├── tracks/
│   │   ├── beginner.js
│   │   ├── intermediate.js
│   │   └── advanced.js
│   ├── glossary.js
│   ├── cheatsheet.js
│   ├── quizzes.js
│   └── projects.js
├── public/
│   ├── index.html
│   ├── offline.html
│   ├── manifest.json
│   ├── sw.js
│   ├── icon.svg
│   ├── styles.css
│   ├── icons/
│   │   ├── icon-192.png
│   │   ├── icon-512.png
│   │   ├── maskable-512.png
│   │   └── apple-touch-icon.png
│   └── js/
│       ├── theme-init.js
│       ├── core.js
│       ├── diagrams.js
│       ├── simulator.js
│       ├── tools.js
│       └── app.js
└── tests/
    └── app.test.js
```

## License

Released under the **MIT License**.

---

<div align="center">

### Ready to master Kubernetes offline?

**Kubernetes for All** · 36 Plain-English Lessons · 66 Glossary Terms · 78 Commands · 48 Quiz Questions · 3 Capstone Projects

<p>
  <a href="#learning-roadmap">Roadmap</a> ·
  <a href="#lesson-anatomy--built-in-diagrams">Diagrams</a> ·
  <a href="#interactive-tools-matrix">Interactive Tools</a> ·
  <a href="#keyboard-shortcuts-navigation--pwa-features">Shortcuts &amp; PWA</a> ·
  <a href="#rest-api-reference">REST API</a> ·
  <a href="#quick-start">Quick Start</a>
</p>

<p>
  <img alt="Built Offline First" src="https://img.shields.io/badge/Offline--First-100%25-10b981?style=flat-square">
  <img alt="Zero External Deps" src="https://img.shields.io/badge/External_Deps-0-326ce5?style=flat-square">
  <img alt="CKA CKAD CKS" src="https://img.shields.io/badge/Exam_Prep-CKA_%7C_CKAD_%7C_CKS-8b5cf6?style=flat-square">
  <img alt="Version 1.3.1" src="https://img.shields.io/badge/Version-v1.3.1-0ea5e9?style=flat-square">
</p>

<p>
  <sub>Made with ❤️ for beginners, developers, and future SREs · Zero CDNs · Zero tracking · <a href="#top">Back to top ↑</a></sub>
</p>

</div>

<p align="center">
  <img src="assets/wave-footer.svg" alt="Kubernetes for All footer wave" width="100%">
</p>
