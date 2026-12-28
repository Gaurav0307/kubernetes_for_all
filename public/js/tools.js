'use strict';

(function (global) {
  const GENERATOR_PRESETS = {
    'node-api': {
      label: 'Node.js REST API',
      name: 'orders-api',
      namespace: 'prod',
      image: 'node:22-alpine',
      port: 3000,
      replicas: 3,
      cpuReq: '200m',
      memReq: '256Mi',
      cpuLim: '500m',
      memLim: '512Mi',
      probePath: '/healthz',
      readyPath: '/readyz',
      opts: { probes: true, resources: true, security: true, service: true, ingress: true, hpa: true, pdb: true },
    },
    'nginx-web': {
      label: 'NGINX Frontend',
      name: 'web-frontend',
      namespace: 'prod',
      image: 'nginx:1.27-alpine',
      port: 8080,
      replicas: 2,
      cpuReq: '100m',
      memReq: '128Mi',
      cpuLim: '300m',
      memLim: '256Mi',
      probePath: '/',
      readyPath: '/',
      opts: { probes: true, resources: true, security: true, service: true, ingress: true, hpa: false, pdb: true },
    },
    'python-worker': {
      label: 'Python Queue Worker',
      name: 'pdf-worker',
      namespace: 'workers',
      image: 'python:3.12-slim',
      port: 8000,
      replicas: 2,
      cpuReq: '250m',
      memReq: '256Mi',
      cpuLim: '1000m',
      memLim: '512Mi',
      probePath: '/health',
      readyPath: '/health',
      opts: { probes: false, resources: true, security: true, service: false, ingress: false, hpa: true, pdb: false },
    },
    'hardened-bank': {
      label: 'Hardened Production App',
      name: 'payments-core',
      namespace: 'prod',
      image: 'ghcr.io/acme/payments:2.4.1',
      port: 8443,
      replicas: 3,
      cpuReq: '500m',
      memReq: '512Mi',
      cpuLim: '500m',
      memLim: '512Mi',
      probePath: '/healthz',
      readyPath: '/readyz',
      opts: { probes: true, resources: true, security: true, service: true, ingress: true, hpa: true, pdb: true },
    },
  };

  function sanitizeName(str, fallback = 'my-app') {
    const clean = String(str || '')
      .toLowerCase()
      .replace(/[^a-z0-9-]+/g, '-')
      .replace(/^-+|-+$/g, '')
      .slice(0, 48);
    return clean || fallback;
  }

  function generateManifest(config) {
    const name = sanitizeName(config.name, 'my-app');
    const ns = sanitizeName(config.namespace, 'default');
    const image = String(config.image || 'nginx:1.27-alpine').trim();
    const port = Math.max(1, Math.min(65535, Number(config.port) || 8080));
    const replicas = Math.max(1, Math.min(50, Number(config.replicas) || 2));
    const opts = config.opts || {};

    let score = 25;
    if (replicas >= 2) score += 10;
    if (!image.endsWith(':latest') && image.includes(':')) score += 10;
    if (opts.probes) score += 15;
    if (opts.resources) score += 15;
    if (opts.security) score += 15;
    if (opts.pdb && replicas >= 2) score += 5;
    if (opts.hpa) score += 5;
    score = Math.min(100, score);

    const blocks = [];

    // Deployment
    const lines = [
      'apiVersion: apps/v1',
      'kind: Deployment',
      'metadata:',
      `  name: ${name}`,
      `  namespace: ${ns}`,
      '  labels:',
      `    app: ${name}`,
      'spec:',
      `  replicas: ${replicas}`,
      '  strategy:',
      '    type: RollingUpdate',
      '    rollingUpdate:',
      '      maxSurge: 1',
      '      maxUnavailable: 0',
      '  selector:',
      '    matchLabels:',
      `      app: ${name}`,
      '  template:',
      '    metadata:',
      '      labels:',
      `        app: ${name}`,
      '    spec:',
    ];

    if (opts.security) {
      lines.push(
        '      securityContext:',
        '        runAsNonRoot: true',
        '        runAsUser: 10001',
        '        fsGroup: 10001',
        '        seccompProfile:',
        '          type: RuntimeDefault',
      );
    }

    lines.push(
      '      containers:',
      `        - name: ${name}`,
      `          image: ${image}`,
      '          imagePullPolicy: IfNotPresent',
      '          ports:',
      `            - containerPort: ${port}`,
    );

    if (opts.security) {
      lines.push(
        '          securityContext:',
        '            allowPrivilegeEscalation: false',
        '            readOnlyRootFilesystem: true',
        '            capabilities:',
        '              drop: ["ALL"]',
      );
    }

    if (opts.resources) {
      lines.push(
        '          resources:',
        '            requests:',
        `              cpu: "${config.cpuReq || '200m'}"`,
        `              memory: "${config.memReq || '256Mi'}"`,
        '            limits:',
        `              cpu: "${config.cpuLim || '500m'}"`,
        `              memory: "${config.memLim || '512Mi'}"`,
      );
    }

    if (opts.probes) {
      lines.push(
        '          readinessProbe:',
        '            httpGet:',
        `              path: ${config.readyPath || '/readyz'}`,
        `              port: ${port}`,
        '            periodSeconds: 10',
        '          livenessProbe:',
        '            httpGet:',
        `              path: ${config.probePath || '/healthz'}`,
        `              port: ${port}`,
        '            periodSeconds: 15',
        '            failureThreshold: 3',
      );
    }

    if (opts.security) {
      lines.push(
        '          volumeMounts:',
        '            - name: tmp',
        '              mountPath: /tmp',
        '      volumes:',
        '        - name: tmp',
        '          emptyDir: {}',
      );
    }

    blocks.push(lines.join('\n'));

    if (opts.service) {
      blocks.push([
        'apiVersion: v1',
        'kind: Service',
        'metadata:',
        `  name: ${name}-svc`,
        `  namespace: ${ns}`,
        'spec:',
        '  type: ClusterIP',
        '  selector:',
        `    app: ${name}`,
        '  ports:',
        '    - name: http',
        '      port: 80',
        `      targetPort: ${port}`,
      ].join('\n'));
    }

    if (opts.ingress && opts.service) {
      blocks.push([
        'apiVersion: networking.k8s.io/v1',
        'kind: Ingress',
        'metadata:',
        `  name: ${name}-ingress`,
        `  namespace: ${ns}`,
        'spec:',
        '  ingressClassName: nginx',
        '  tls:',
        '    - hosts:',
        `        - ${name}.example.com`,
        `      secretName: ${name}-tls`,
        '  rules:',
        `    - host: ${name}.example.com`,
        '      http:',
        '        paths:',
        '          - path: /',
        '            pathType: Prefix',
        '            backend:',
        '              service:',
        `                name: ${name}-svc`,
        '                port:',
        '                  number: 80',
      ].join('\n'));
    }

    if (opts.hpa) {
      blocks.push([
        'apiVersion: autoscaling/v2',
        'kind: HorizontalPodAutoscaler',
        'metadata:',
        `  name: ${name}-hpa`,
        `  namespace: ${ns}`,
        'spec:',
        '  scaleTargetRef:',
        '    apiVersion: apps/v1',
        '    kind: Deployment',
        `    name: ${name}`,
        `  minReplicas: ${replicas}`,
        `  maxReplicas: ${Math.max(replicas * 3, 6)}`,
        '  metrics:',
        '    - type: Resource',
        '      resource:',
        '        name: cpu',
        '        target:',
        '          type: Utilization',
        '          averageUtilization: 70',
      ].join('\n'));
    }

    if (opts.pdb && replicas >= 2) {
      blocks.push([
        'apiVersion: policy/v1',
        'kind: PodDisruptionBudget',
        'metadata:',
        `  name: ${name}-pdb`,
        `  namespace: ${ns}`,
        'spec:',
        `  minAvailable: ${Math.max(1, replicas - 1)}`,
        '  selector:',
        '    matchLabels:',
        `      app: ${name}`,
      ].join('\n'));
    }

    return {
      yaml: blocks.join('\n---\n'),
      score,
      baselineScore: 30,
      kindCount: blocks.length,
    };
  }

  function findLine(lines, regex) {
    for (let i = 0; i < lines.length; i++) {
      if (regex.test(lines[i])) return i + 1;
    }
    return 1;
  }

  function lintYAML(yamlText) {
    const raw = String(yamlText || '');
    const lines = raw.split('\n');
    const findings = [];

    if (!raw.trim()) {
      return { score: 0, findings: [{ severity: 'critical', line: 1, rule: 'EMPTY', message: 'Paste a Kubernetes YAML manifest to analyze.' }] };
    }

    // Tabs check
    lines.forEach((line, i) => {
      if (line.includes('\t')) {
        findings.push({
          severity: 'critical',
          line: i + 1,
          rule: 'YAML_TAB',
          message: 'Tab character detected — YAML requires 2 spaces for indentation.',
        });
      }
    });

    // Core skeleton checks
    if (!/^apiVersion:/m.test(raw)) {
      findings.push({ severity: 'critical', line: 1, rule: 'MISSING_APIVERSION', message: 'Missing required top-level `apiVersion:` field.' });
    }
    if (!/^kind:/m.test(raw)) {
      findings.push({ severity: 'critical', line: 1, rule: 'MISSING_KIND', message: 'Missing required top-level `kind:` field.' });
    }
    if (!/^metadata:/m.test(raw)) {
      findings.push({ severity: 'warning', line: 1, rule: 'MISSING_METADATA', message: 'Missing `metadata:` section (name, namespace, labels).' });
    }

    // Latest or untagged image
    lines.forEach((line, i) => {
      const m = line.match(/image:\s*["']?([^\s"']+)["']?/);
      if (m) {
        const img = m[1];
        if (img.endsWith(':latest')) {
          findings.push({
            severity: 'warning',
            line: i + 1,
            rule: 'IMAGE_LATEST',
            message: `Image \`${img}\` uses \`:latest\`. Pin an explicit version tag for reproducible rollouts.`,
          });
        } else if (!img.includes(':') && !img.includes('@sha256:')) {
          findings.push({
            severity: 'warning',
            line: i + 1,
            rule: 'IMAGE_NO_TAG',
            message: `Image \`${img}\` has no explicit tag (defaults to \`:latest\`).`,
          });
        }
      }
    });

    const isWorkload = /kind:\s*(Deployment|StatefulSet|DaemonSet|Pod)/.test(raw);
    if (isWorkload) {
      if (/privileged:\s*true/.test(raw)) {
        findings.push({
          severity: 'critical',
          line: findLine(lines, /privileged:\s*true/),
          rule: 'PRIVILEGED_CONTAINER',
          message: 'Container sets `privileged: true`, granting full host access. Remove unless strictly required.',
        });
      }
      if (/hostNetwork:\s*true/.test(raw)) {
        findings.push({
          severity: 'warning',
          line: findLine(lines, /hostNetwork:\s*true/),
          rule: 'HOST_NETWORK',
          message: '`hostNetwork: true` bypasses Pod network isolation.',
        });
      }
      if (/runAsNonRoot:\s*false/.test(raw)) {
        findings.push({
          severity: 'critical',
          line: findLine(lines, /runAsNonRoot:\s*false/),
          rule: 'RUN_AS_ROOT',
          message: 'Container explicitly allows root (`runAsNonRoot: false`). Set `true` for least privilege.',
        });
      }
      if (!/readOnlyRootFilesystem:\s*true/.test(raw)) {
        findings.push({
          severity: 'info',
          line: findLine(lines, /containers:/),
          rule: 'WRITABLE_ROOT_FS',
          message: 'Consider adding `readOnlyRootFilesystem: true` with an `emptyDir` mount at `/tmp`.',
        });
      }
      if (!/runAsNonRoot:\s*true/.test(raw)) {
        findings.push({
          severity: 'warning',
          line: findLine(lines, /containers:/),
          rule: 'MISSING_NON_ROOT',
          message: 'No `runAsNonRoot: true` found in `securityContext`.',
        });
      }
      if (!/drop:.*ALL/s.test(raw)) {
        findings.push({
          severity: 'info',
          line: findLine(lines, /containers:/),
          rule: 'CAPABILITIES_NOT_DROPPED',
          message: 'Drop unused Linux capabilities with `capabilities: { drop: ["ALL"] }`.',
        });
      }
      if (!/requests:/.test(raw)) {
        findings.push({
          severity: 'warning',
          line: findLine(lines, /containers:/),
          rule: 'MISSING_REQUESTS',
          message: 'Missing `resources.requests` (CPU/memory). Scheduler and HPA need requests to work accurately.',
        });
      }
      if (!/limits:/.test(raw)) {
        findings.push({
          severity: 'warning',
          line: findLine(lines, /containers:/),
          rule: 'MISSING_LIMITS',
          message: 'Missing `resources.limits`. A memory leak could starve neighboring Pods on the node.',
        });
      }
      if (!/readinessProbe:/.test(raw)) {
        findings.push({
          severity: 'warning',
          line: findLine(lines, /containers:/),
          rule: 'MISSING_READINESS',
          message: 'Missing `readinessProbe`. Traffic may route to booting containers during rollouts.',
        });
      }
      if (!/livenessProbe:/.test(raw)) {
        findings.push({
          severity: 'info',
          line: findLine(lines, /containers:/),
          rule: 'MISSING_LIVENESS',
          message: 'Add a lightweight `livenessProbe` so `kubelet` automatically restarts frozen containers.',
        });
      }
      const repMatch = raw.match(/replicas:\s*(\d+)/);
      if (repMatch && Number(repMatch[1]) === 1) {
        findings.push({
          severity: 'info',
          line: findLine(lines, /replicas:/),
          rule: 'SINGLE_REPLICA',
          message: '`replicas: 1` creates a single point of failure during node upgrades or restarts.',
        });
      }
    }

    if (/kind:\s*Secret/.test(raw) && /stringData:/.test(raw)) {
      findings.push({
        severity: 'critical',
        line: findLine(lines, /stringData:/),
        rule: 'PLAINTEXT_SECRET',
        message: 'Plaintext `stringData:` in Secret YAML — never commit real credentials to Git! Use Vault or Sealed Secrets.',
      });
    }

    if (/kind:\s*ClusterRoleBinding/.test(raw) && /cluster-admin/.test(raw)) {
      findings.push({
        severity: 'warning',
        line: findLine(lines, /cluster-admin/),
        rule: 'CLUSTER_ADMIN_BINDING',
        message: 'Granting `cluster-admin` violates least privilege. Prefer a tightly scoped `Role`.',
      });
    }

    let penalty = 0;
    for (const f of findings) {
      if (f.severity === 'critical') penalty += 22;
      else if (f.severity === 'warning') penalty += 10;
      else penalty += 4;
    }
    const score = Math.max(0, 100 - penalty);

    return { score, findings };
  }

  const TRAFFIC_STEPS = [
    {
      id: 'client',
      label: 'Client Browser',
      sub: 'HTTPS Request',
      color: '#0ea5e9',
      detail: 'A user sends `GET https://shop.example.com/api/orders` from a browser or mobile app. DNS resolves `shop.example.com` to your cluster’s single external LoadBalancer IP.',
      headers: 'GET /api/orders HTTP/2\nHost: shop.example.com\nAccept: application/json',
      failure: 'If DNS points to the wrong IP or TLS expired, the request never enters the cluster.',
    },
    {
      id: 'ingress',
      label: 'Ingress Controller',
      sub: 'TLS & Path Match',
      color: '#8b5cf6',
      detail: 'The Ingress Controller (e.g. NGINX or Traefik) terminates TLS using your `kubernetes.io/tls` Secret, inspects the `Host` and `/api` prefix rule, and picks backend Service `orders-svc`.',
      headers: 'X-Forwarded-Proto: https\nX-Matched-Rule: /api -> orders-svc:80',
      failure: 'Missing `ingressClassName` or wrong `pathType` returns `404 Not Found` or `502 Bad Gateway`.',
    },
    {
      id: 'service',
      label: 'ClusterIP Service',
      sub: 'Stable Virtual IP',
      color: '#326ce5',
      detail: 'Traffic arrives at the Service’s unchanging internal virtual IP (`10.96.42.88:80`). `kube-proxy` rewrites the packet destination using `iptables`/`IPVS` rules toward one healthy backend Pod.',
      headers: 'Service: orders-svc.prod.svc.cluster.local\nVIP: 10.96.42.88:80 -> targetPort: 3000',
      failure: 'A typo in `spec.selector` leaves zero Endpoints (`<none>`) and causes instant `Connection refused`.',
    },
    {
      id: 'endpoints',
      label: 'Ready Endpoints',
      sub: 'Health-Filtered IPs',
      color: '#10b981',
      detail: 'Only Pods matching `app=orders` **and** passing their `readinessProbe` stay inside the Endpoints slice. Booting or unhealthy Pods are automatically skipped!',
      headers: 'Endpoints: [10.244.1.18:3000, 10.244.2.25:3000]\nSkipped: 10.244.1.99 (0/1 Ready)',
      failure: 'No `readinessProbe`? Kubernetes blindly sends real users straight into half-booted containers!',
    },
    {
      id: 'pod',
      label: 'App Container Pod',
      sub: 'Non-Root Process',
      color: '#f59e0b',
      detail: 'The request lands inside a hardened container running as UID `10001` with read-only root FS. It handles `/api/orders`, returns JSON `200 OK`, and logs cleanly to `stdout`.',
      headers: 'HTTP/1.1 200 OK\nContent-Type: application/json\nPod: orders-7f8a9 (worker-2)',
      failure: 'Exceeding `limits.memory` triggers `OOMKilled` (exit code 137) right mid-request.',
    },
  ];

  function composeKubectlCommand(opts) {
    const action = opts.action || 'get';
    const resource = opts.resource || 'pods';
    const name = String(opts.name || '').trim();
    const ns = String(opts.namespace || '').trim();
    const parts = ['kubectl', action];

    if (action === 'logs') {
      parts.push(name || 'web-app-7d9f');
    } else if (action === 'scale' || action === 'expose') {
      parts.push(`${resource}/${name || 'web-app'}`);
    } else {
      parts.push(resource);
      if (name && (action !== 'get' || opts.includeName)) {
        parts.push(name);
      }
    }

    if (action === 'create' && resource === 'deploy' && opts.image) {
      parts.push(`--image=${opts.image}`);
    }
    if (action === 'scale' && opts.replicas) {
      parts.push(`--replicas=${opts.replicas}`);
    }
    if (action === 'expose' && opts.port) {
      parts.push(`--port=${opts.port}`);
      if (opts.targetPort) parts.push(`--target-port=${opts.targetPort}`);
    }
    if (opts.allNamespaces && action === 'get') {
      parts.push('-A');
    } else if (ns && ns !== 'default') {
      parts.push('-n', ns);
    }
    if (opts.wide && action === 'get') parts.push('-o', 'wide');
    if (opts.previous && action === 'logs') parts.push('--previous');
    if (opts.dryRun && action === 'create') parts.push('--dry-run=client', '-o', 'yaml');
    if (opts.selector && action === 'get') parts.push('-l', opts.selector);
    return parts.join(' ');
  }

  const YAML_CHALLENGES = [
    {
      id: 'chl-latest',
      title: 'Fix the Floating Image Tag',
      difficulty: 'Beginner',
      xp: 90,
      prompt: 'Pin the container image to an explicit version tag (like `nginx:1.27-alpine`) instead of `:latest`.',
      broken: `apiVersion: apps/v1
kind: Deployment
metadata:
  name: web
spec:
  replicas: 2
  selector:
    matchLabels: { app: web }
  template:
    metadata:
      labels: { app: web }
    spec:
      containers:
        - name: web
          image: nginx:latest`,
      check: (yaml) => !/:latest\b/.test(yaml) && /image:\s*\S+:\S+/.test(yaml),
      hint: 'Change `nginx:latest` to `nginx:1.27-alpine`.',
    },
    {
      id: 'chl-privileged',
      title: 'Drop Privileged Container Mode',
      difficulty: 'Beginner',
      xp: 100,
      prompt: 'Remove `privileged: true` and set `runAsNonRoot: true` + `allowPrivilegeEscalation: false`.',
      broken: `apiVersion: v1
kind: Pod
metadata:
  name: api-pod
spec:
  containers:
    - name: api
      image: node:22-alpine
      securityContext:
        privileged: true`,
      check: (yaml) => !/privileged:\s*true/.test(yaml) && /runAsNonRoot:\s*true/.test(yaml) && /allowPrivilegeEscalation:\s*false/.test(yaml),
      hint: 'Replace `privileged: true` with `runAsNonRoot: true` and `allowPrivilegeEscalation: false`.',
    },
    {
      id: 'chl-selector',
      title: 'Fix the Silent Service Selector',
      difficulty: 'Beginner',
      xp: 100,
      prompt: 'Pods carry label `app: checkout`. Fix the Service `selector` so endpoints populate.',
      broken: `apiVersion: v1
kind: Service
metadata:
  name: checkout-svc
spec:
  type: ClusterIP
  selector:
    app: chekout-typo
  ports:
    - port: 80
      targetPort: 8080`,
      check: (yaml) => /selector:[\s\S]*app:\s*checkout\b/.test(yaml),
      hint: 'Fix `chekout-typo` to `checkout`.',
    },
    {
      id: 'chl-hpa-req',
      title: 'Unblock the Stuck HPA',
      difficulty: 'Intermediate',
      xp: 120,
      prompt: 'HPA shows `<unknown>/70%`. Add `resources.requests.cpu` (e.g. `"200m"`) inside the container.',
      broken: `apiVersion: apps/v1
kind: Deployment
metadata:
  name: orders
spec:
  replicas: 2
  template:
    spec:
      containers:
        - name: orders
          image: node:22-alpine`,
      check: (yaml) => /resources:[\s\S]*requests:[\s\S]*cpu:\s*["']?\d+m?["']?/.test(yaml),
      hint: 'Add `resources:` -> `requests:` -> `cpu: "200m"` under the container.',
    },
    {
      id: 'chl-probe',
      title: 'Protect Rolling Updates with Readiness',
      difficulty: 'Intermediate',
      xp: 120,
      prompt: 'Add a `readinessProbe` checking HTTP `/readyz` on port `3000`.',
      broken: `apiVersion: apps/v1
kind: Deployment
metadata:
  name: billing
spec:
  replicas: 3
  template:
    spec:
      containers:
        - name: billing
          image: ghcr.io/acme/billing:1.4.0
          ports:
            - containerPort: 3000`,
      check: (yaml) => /readinessProbe:/.test(yaml) && /path:\s*\/readyz/.test(yaml),
      hint: 'Add `readinessProbe:` with `httpGet:`, `path: /readyz`, and `port: 3000`.',
    },
    {
      id: 'chl-netpol-dns',
      title: 'Unbreak CoreDNS in Egress NetworkPolicy',
      difficulty: 'Advanced',
      xp: 140,
      prompt: 'This default-deny egress policy blocks DNS lookups. Add port `53` UDP egress allow rule.',
      broken: `apiVersion: networking.k8s.io/v1
kind: NetworkPolicy
metadata:
  name: deny-egress
spec:
  podSelector: {}
  policyTypes:
    - Egress
  egress: []`,
      check: (yaml) => /port:\s*53\b/.test(yaml) && /UDP/i.test(yaml),
      hint: 'Replace `egress: []` with a rule allowing `ports: [{ protocol: UDP, port: 53 }]`.',
    },
  ];

  function parseCpuMillicores(val) {
    const s = String(val || '').trim();
    if (s.endsWith('m')) return Number(s.slice(0, -1)) || 0;
    return (Number(s) || 0) * 1000;
  }

  function parseMemMi(val) {
    const s = String(val || '').trim();
    if (s.endsWith('Gi')) return (Number(s.slice(0, -2)) || 0) * 1024;
    if (s.endsWith('Mi')) return Number(s.slice(0, -2)) || 0;
    return Number(s) || 0;
  }

  function computeResourceSimulation({ replicas = 3, cpuReq = 250, memReq = 256, cpuLim = 500, memLim = 512, nodeCpu = 2000, nodeMem = 4096, loadCpu = 300, hpaTarget = 70, minRep = 2, maxRep = 10 }) {
    let qos = 'BestEffort';
    if (cpuReq > 0 && memReq > 0 && cpuReq === cpuLim && memReq === memLim) {
      qos = 'Guaranteed';
    } else if (cpuReq > 0 || memReq > 0 || cpuLim > 0 || memLim > 0) {
      qos = 'Burstable';
    }

    const totalCpuReq = replicas * cpuReq;
    const totalMemReq = replicas * memReq;
    const fitByCpu = cpuReq > 0 ? Math.floor(nodeCpu / cpuReq) : 99;
    const fitByMem = memReq > 0 ? Math.floor(nodeMem / memReq) : 99;
    const podsPerNode = Math.max(0, Math.min(fitByCpu, fitByMem));
    const nodesNeeded = podsPerNode > 0 ? Math.ceil(replicas / podsPerNode) : replicas;
    const nodeCpuPct = Math.min(100, Math.round((totalCpuReq / Math.max(1, nodeCpu * nodesNeeded)) * 100));
    const nodeMemPct = Math.min(100, Math.round((totalMemReq / Math.max(1, nodeMem * nodesNeeded)) * 100));

    // HPA formula: ceil(currentReplicas * (currentMetricValue / desiredMetricValue))
    const currentUtil = cpuReq > 0 ? Math.round((loadCpu / cpuReq) * 100) : 0;
    const desiredRaw = hpaTarget > 0 ? Math.ceil(replicas * (currentUtil / hpaTarget)) : replicas;
    const predictedHpa = Math.max(minRep, Math.min(maxRep, desiredRaw));

    return {
      qos,
      totalCpuReq,
      totalMemReq,
      podsPerNode,
      nodesNeeded,
      nodeCpuPct,
      nodeMemPct,
      currentUtil,
      predictedHpa,
    };
  }

  function wrapHeredoc(yaml, filename = 'app.yaml') {
    return `kubectl apply -f - <<'EOF'\n# ${filename}\n${yaml}\nEOF`;
  }

  const Tools = {
    GENERATOR_PRESETS,
    generateManifest,
    lintYAML,
    TRAFFIC_STEPS,
    composeKubectlCommand,
    YAML_CHALLENGES,
    parseCpuMillicores,
    parseMemMi,
    computeResourceSimulation,
    wrapHeredoc,
  };

  global.K8sTools = Tools;
  if (typeof module !== 'undefined' && module.exports) {
    module.exports = Tools;
  }
})(typeof window !== 'undefined' ? window : globalThis);
