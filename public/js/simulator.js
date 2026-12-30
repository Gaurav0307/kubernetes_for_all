'use strict';

(function (global) {
  const SIM_STORE_KEY = 'k8s4all_sim_v1';

  const AUTOCOMPLETE_COMMANDS = [
    'help',
    'clear',
    'reset',
    'kubectl cluster-info',
    'kubectl version --client',
    'kubectl get nodes',
    'kubectl get nodes -o wide',
    'kubectl get ns',
    'kubectl get namespaces',
    'kubectl get pods',
    'kubectl get pods -A',
    'kubectl get pods -o wide',
    'kubectl get deploy',
    'kubectl get deployments',
    'kubectl get svc',
    'kubectl get endpoints',
    'kubectl get configmaps',
    'kubectl get secrets',
    'kubectl get ingress',
    'kubectl get hpa',
    'kubectl get events',
    'kubectl get all',
    'kubectl top nodes',
    'kubectl top pods',
    'kubectl create namespace demo',
    'kubectl create deploy api --image=node:22-alpine',
    'kubectl scale deploy/web-app --replicas=4',
    'kubectl set image deploy/web-app nginx=nginx:1.27.3-alpine',
    'kubectl rollout status deploy/web-app',
    'kubectl rollout history deploy/web-app',
    'kubectl rollout undo deploy/web-app',
    'kubectl rollout restart deploy/web-app',
    'kubectl describe pod web-app-7d9f',
    'kubectl logs web-app-7d9f',
    'kubectl logs web-app-7d9f --previous',
    'kubectl expose deploy/web-app --port=80 --target-port=80',
    'kubectl config get-contexts',
    'kubectl config current-context',
    'kubectl config set-context --current --namespace=demo',
    'kubectl auth can-i get secrets',
    'kubectl auth can-i delete pods',
    'kubectl explain deployment.spec.strategy',
    'kubectl get netpol',
    'kubectl delete netpol deny-egress',
    'kubectl taint nodes worker-2 gpu=true:NoSchedule-',
    'kubectl get pods -o jsonpath="{.items[*].status.podIP}"',
    'kubectl get pods -o custom-columns=NAME:.metadata.name,IP:.status.podIP,NODE:.spec.nodeName',
    'helm list',
  ];

  const GUIDED_LABS = [
    {
      id: 'lab-1',
      title: 'Inspect the Cluster',
      xp: 80,
      prompt: 'Check which worker nodes are Ready in this cluster.',
      hint: 'Try running `kubectl get nodes` or `kubectl get nodes -o wide`.',
      check: (sim) => sim.history.some((c) => /^kubectl\s+get\s+nodes?/.test(c)),
    },
    {
      id: 'lab-2',
      title: 'Create a Namespace',
      xp: 80,
      prompt: 'Create a new isolated namespace called `staging`.',
      hint: 'Run `kubectl create namespace staging` (or `create ns staging`).',
      check: (sim) => sim.namespaces.includes('staging'),
    },
    {
      id: 'lab-3',
      title: 'Scale Your Web App',
      xp: 100,
      prompt: 'Scale Deployment `web-app` up to **4** replicas.',
      hint: 'Run `kubectl scale deploy/web-app --replicas=4`.',
      check: (sim) => {
        const d = sim.deployments.find((x) => x.name === 'web-app');
        return Boolean(d && d.replicas >= 4);
      },
    },
    {
      id: 'lab-4',
      title: 'Deploy a New Microservice',
      xp: 100,
      prompt: 'Create a Deployment named `payments` using image `node:22-alpine`.',
      hint: 'Run `kubectl create deploy payments --image=node:22-alpine`.',
      check: (sim) => sim.deployments.some((x) => x.name === 'payments'),
    },
    {
      id: 'lab-5',
      title: 'Expose via Service',
      xp: 100,
      prompt: 'Expose Deployment `payments` (or any deployment) on port `80` with `kubectl expose`.',
      hint: 'Run `kubectl expose deploy/payments --port=80 --target-port=8080`.',
      check: (sim) => sim.services.some((s) => s.name === 'payments' || s.name === 'payments-svc') || sim.history.some((c) => /kubectl\s+expose\s+/.test(c)),
    },
    {
      id: 'lab-6',
      title: 'Roll Out & Roll Back',
      xp: 120,
      prompt: 'Update `web-app` to a new image tag and then check `rollout history` or run `rollout undo`.',
      hint: 'Try `kubectl set image deploy/web-app nginx=nginx:1.27.3-alpine && kubectl rollout undo deploy/web-app`.',
      check: (sim) => sim.history.some((c) => /rollout\s+(undo|history)/.test(c)),
    },
    {
      id: 'lab-7',
      title: 'JSONPath Pod IP Drill (CKA)',
      xp: 120,
      prompt: 'Print all Pod IPs using `-o jsonpath`.',
      hint: 'Run `kubectl get pods -o jsonpath="{.items[*].status.podIP}"`.',
      check: (sim) => sim.history.some((c) => /kubectl\s+get\s+pods?.*-o\s*jsonpath/i.test(c)),
    },
    {
      id: 'lab-8',
      title: 'Custom Columns Table Drill (CKAD)',
      xp: 120,
      prompt: 'Format Pod name, IP, and node using `-o custom-columns=...`.',
      hint: 'Run `kubectl get pods -o custom-columns=NAME:.metadata.name,IP:.status.podIP,NODE:.spec.nodeName`.',
      check: (sim) => sim.history.some((c) => /kubectl\s+get\s+pods?.*-o\s*custom-columns=/i.test(c)),
    },
  ];

  const DEBUG_SCENARIOS = [
    {
      id: 'dbg-selector',
      title: 'Silent Service (Empty Endpoints)',
      difficulty: 'Beginner',
      xp: 120,
      symptom: 'Users report `orders-svc` times out even though `orders` Pods are `Running 1/1`.',
      goal: 'Inspect endpoints with `kubectl get endpoints` and fix the Service selector using `kubectl patch svc orders-svc` or `kubectl expose deploy/orders --port=80`.',
      hint: 'Run `kubectl get endpoints`, then `kubectl describe svc orders-svc`. Fix it with `kubectl patch svc orders-svc --selector=app=orders`.',
      setup(sim) {
        sim.loadedDebugIds = Array.from(new Set([...(sim.loadedDebugIds || []), 'dbg-selector']));
        if (!sim.deployments.some((d) => d.name === 'orders')) {
          sim.deployments.push({
            name: 'orders', namespace: 'default', image: 'ghcr.io/demo/orders:1.2.0',
            replicas: 2, ready: 2, labels: { app: 'orders' }, revisions: ['ghcr.io/demo/orders:1.2.0'],
          });
          syncPodsForDeployment(sim, sim.deployments[sim.deployments.length - 1]);
        }
        sim.services = sim.services.filter((s) => s.name !== 'orders-svc');
        sim.services.push({
          name: 'orders-svc', namespace: 'default', type: 'ClusterIP',
          clusterIP: '10.96.42.88', port: 80, targetPort: 8080, selector: { app: 'order-typo' },
        });
        sim.events.unshift({ time: '1m', type: 'Warning', object: 'svc/orders-svc', reason: 'EmptyEndpoints', msg: 'Selector app=order-typo matches 0 Pods' });
      },
      check(sim) {
        const svc = sim.services.find((s) => s.name === 'orders-svc');
        return Boolean(svc && svc.selector && svc.selector.app === 'orders');
      },
    },
    {
      id: 'dbg-crashloop',
      title: 'CrashLoopBackOff Mystery',
      difficulty: 'Intermediate',
      xp: 140,
      symptom: '`billing-api` keeps restarting in `CrashLoopBackOff`.',
      goal: 'Read its crashed logs with `kubectl logs billing-api --previous`, then roll back using `kubectl rollout undo deploy/billing-api`.',
      hint: 'Run `kubectl logs billing-api --previous` to spot the missing config, then run `kubectl rollout undo deploy/billing-api`.',
      setup(sim) {
        sim.loadedDebugIds = Array.from(new Set([...(sim.loadedDebugIds || []), 'dbg-crashloop']));
        sim.deployments = sim.deployments.filter((d) => d.name !== 'billing-api');
        const dep = {
          name: 'billing-api', namespace: 'default', image: 'ghcr.io/demo/billing:2.0.0-bad',
          replicas: 1, ready: 0, status: 'CrashLoopBackOff', labels: { app: 'billing-api' },
          revisions: ['ghcr.io/demo/billing:1.9.4', 'ghcr.io/demo/billing:2.0.0-bad'],
          logs: ['[BOOT] Starting billing-api v2.0.0-bad', '[FATAL] Missing required env STRIPE_API_KEY — exiting (code 1)'],
        };
        sim.deployments.push(dep);
        sim.pods = sim.pods.filter((p) => !p.name.startsWith('billing-api'));
        sim.pods.push({
          name: 'billing-api-6bc9f', namespace: 'default', ready: '0/1', status: 'CrashLoopBackOff',
          restarts: 5, age: '3m', ip: '10.244.2.44', node: 'worker-2', labels: { app: 'billing-api' },
          image: dep.image, logs: dep.logs,
        });
        sim.events.unshift({ time: '2m', type: 'Warning', object: 'pod/billing-api-6bc9f', reason: 'BackOff', msg: 'Back-off restarting failed container' });
      },
      check(sim) {
        const dep = sim.deployments.find((d) => d.name === 'billing-api');
        return Boolean(dep && dep.image === 'ghcr.io/demo/billing:1.9.4' && dep.ready >= 1);
      },
    },
    {
      id: 'dbg-imagepull',
      title: 'ImagePullBackOff Typo',
      difficulty: 'Beginner',
      xp: 120,
      symptom: 'A newly rolled out `frontend` Pod is stuck in `ImagePullBackOff`.',
      goal: 'Inspect the error via `kubectl describe pod frontend-bad`, then fix the image tag using `kubectl set image deploy/frontend web=nginx:1.27-alpine`.',
      hint: 'Run `kubectl set image deploy/frontend web=nginx:1.27-alpine`.',
      setup(sim) {
        sim.loadedDebugIds = Array.from(new Set([...(sim.loadedDebugIds || []), 'dbg-imagepull']));
        sim.deployments = sim.deployments.filter((d) => d.name !== 'frontend');
        sim.deployments.push({
          name: 'frontend', namespace: 'default', image: 'nginx:1.27-typpo',
          replicas: 2, ready: 0, status: 'ImagePullBackOff', labels: { app: 'frontend' },
          revisions: ['nginx:1.26-alpine', 'nginx:1.27-typpo'],
        });
        sim.pods = sim.pods.filter((p) => !p.name.startsWith('frontend'));
        sim.pods.push({
          name: 'frontend-bad', namespace: 'default', ready: '0/1', status: 'ImagePullBackOff',
          restarts: 0, age: '2m', ip: '10.244.1.91', node: 'worker-1', labels: { app: 'frontend' },
          image: 'nginx:1.27-typpo', logs: ['Failed to pull image "nginx:1.27-typpo": manifest unknown'],
        });
        sim.events.unshift({ time: '1m', type: 'Warning', object: 'pod/frontend-bad', reason: 'Failed', msg: 'Error: ErrImagePull for nginx:1.27-typpo' });
      },
      check(sim) {
        const dep = sim.deployments.find((d) => d.name === 'frontend');
        return Boolean(dep && !dep.image.includes('typpo') && dep.ready >= 1);
      },
    },
    {
      id: 'dbg-pending-taint',
      title: 'Pending Pod Blocked by Node Taint',
      difficulty: 'CKA',
      xp: 160,
      symptom: '`ml-worker` sits in `Pending` because `worker-2` has taint `gpu=true:NoSchedule`.',
      goal: 'Inspect `kubectl describe node worker-2` and remove the taint using `kubectl taint nodes worker-2 gpu=true:NoSchedule-`.',
      hint: 'Notice the trailing minus sign `-`! Run `kubectl taint nodes worker-2 gpu=true:NoSchedule-`.',
      setup(sim) {
        sim.loadedDebugIds = Array.from(new Set([...(sim.loadedDebugIds || []), 'dbg-pending-taint']));
        const n = sim.nodes.find((x) => x.name === 'worker-2');
        if (n) n.taints = ['gpu=true:NoSchedule'];
        sim.pods = sim.pods.filter((p) => p.name !== 'ml-worker');
        sim.pods.push({
          name: 'ml-worker', namespace: 'default', ready: '0/1', status: 'Pending',
          restarts: 0, age: '2m', ip: '<none>', node: '<none>', labels: { app: 'ml-worker' },
          image: 'python:3.12-slim', logs: ['0/3 nodes available: 1 node(s) had untolerated taint {gpu: true}'],
        });
        sim.events.unshift({ time: '1m', type: 'Warning', object: 'pod/ml-worker', reason: 'FailedScheduling', msg: 'Untolerated taint gpu=true:NoSchedule on worker-2' });
      },
      check(sim) {
        const n = sim.nodes.find((x) => x.name === 'worker-2');
        return Boolean(n && (!n.taints || n.taints.length === 0));
      },
    },
    {
      id: 'dbg-targetport',
      title: 'Wrong Service targetPort (502)',
      difficulty: 'CKAD',
      xp: 150,
      symptom: '`checkout-svc` points to `targetPort: 80`, while `checkout` container listens on `8080`.',
      goal: 'Run `kubectl describe svc checkout-svc`, then fix it with `kubectl expose deploy/checkout --port=80 --target-port=8080 --name=checkout-svc`.',
      hint: 'Run `kubectl expose deploy/checkout --port=80 --target-port=8080 --name=checkout-svc`.',
      setup(sim) {
        sim.loadedDebugIds = Array.from(new Set([...(sim.loadedDebugIds || []), 'dbg-targetport']));
        if (!sim.deployments.some((d) => d.name === 'checkout')) {
          sim.deployments.push({
            name: 'checkout', namespace: 'default', image: 'node:22-alpine',
            replicas: 2, ready: 2, labels: { app: 'checkout' }, revisions: ['node:22-alpine'],
          });
          syncPodsForDeployment(sim, sim.deployments[sim.deployments.length - 1]);
        }
        sim.services = sim.services.filter((s) => s.name !== 'checkout-svc');
        sim.services.push({
          name: 'checkout-svc', namespace: 'default', type: 'ClusterIP',
          clusterIP: '10.96.77.12', port: 80, targetPort: 80, selector: { app: 'checkout' },
        });
        sim.events.unshift({ time: '1m', type: 'Warning', object: 'svc/checkout-svc', reason: 'PortMismatch', msg: 'Container listens on 8080, Service forwards to 80' });
      },
      check(sim) {
        const svc = sim.services.find((s) => s.name === 'checkout-svc');
        return Boolean(svc && Number(svc.targetPort) === 8080);
      },
    },
    {
      id: 'dbg-netpol-dns',
      title: 'Blocked CoreDNS Egress Policy',
      difficulty: 'CKS',
      xp: 160,
      symptom: 'Pods fail to resolve `http://api-svc` after someone applied `deny-egress` blocking UDP port `53`.',
      goal: 'List policies with `kubectl get netpol`, then remove the blocking policy using `kubectl delete netpol deny-egress`.',
      hint: 'Run `kubectl get netpol` followed by `kubectl delete netpol deny-egress`.',
      setup(sim) {
        sim.loadedDebugIds = Array.from(new Set([...(sim.loadedDebugIds || []), 'dbg-netpol-dns']));
        sim.networkpolicies = (sim.networkpolicies || []).filter((np) => np.name !== 'deny-egress');
        sim.networkpolicies.push({ name: 'deny-egress', namespace: 'default', podSelector: '{}', policyTypes: 'Egress (blocks :53)' });
        sim.events.unshift({ time: '1m', type: 'Warning', object: 'netpol/deny-egress', reason: 'DNSBlocked', msg: 'Default-deny egress blocking CoreDNS UDP/53' });
      },
      check(sim) {
        return !(sim.networkpolicies || []).some((np) => np.name === 'deny-egress');
      },
    },
  ];

  function createInitialState() {
    return {
      context: 'k8s-for-all-lab',
      namespace: 'default',
      namespaces: ['default', 'kube-system', 'ingress-nginx'],
      nodes: [
        { name: 'control-plane-1', status: 'Ready', roles: 'control-plane', age: '14d', version: 'v1.31.2', ip: '10.0.0.10', cpu: '18%', mem: '42%' },
        { name: 'worker-1', status: 'Ready', roles: 'worker', age: '14d', version: 'v1.31.2', ip: '10.0.0.21', cpu: '31%', mem: '54%' },
        { name: 'worker-2', status: 'Ready', roles: 'worker', age: '14d', version: 'v1.31.2', ip: '10.0.0.22', cpu: '24%', mem: '48%' },
      ],
      deployments: [
        {
          name: 'web-app', namespace: 'default', image: 'nginx:1.27-alpine', replicas: 2, ready: 2,
          labels: { app: 'web-app' }, revisions: ['nginx:1.26-alpine', 'nginx:1.27-alpine'],
        },
        {
          name: 'api-server', namespace: 'default', image: 'node:22-alpine', replicas: 1, ready: 1,
          labels: { app: 'api-server' }, revisions: ['node:22-alpine'],
        },
      ],
      pods: [
        { name: 'web-app-7d9f', namespace: 'default', ready: '1/1', status: 'Running', restarts: 0, age: '3h', ip: '10.244.1.12', node: 'worker-1', labels: { app: 'web-app' }, image: 'nginx:1.27-alpine', logs: ['2026/12/28 [notice] nginx/1.27.3 started', '10.244.0.1 - "GET /healthz HTTP/1.1" 200'] },
        { name: 'web-app-8k2m', namespace: 'default', ready: '1/1', status: 'Running', restarts: 0, age: '3h', ip: '10.244.2.15', node: 'worker-2', labels: { app: 'web-app' }, image: 'nginx:1.27-alpine', logs: ['2026/12/28 [notice] nginx/1.27.3 started', '10.244.0.1 - "GET / HTTP/1.1" 200'] },
        { name: 'api-server-4p1x', namespace: 'default', ready: '1/1', status: 'Running', restarts: 0, age: '1h', ip: '10.244.1.29', node: 'worker-1', labels: { app: 'api-server' }, image: 'node:22-alpine', logs: ['API listening on :3000', 'GET /readyz 200 1.4ms'] },
        { name: 'coredns-5d78c9', namespace: 'kube-system', ready: '1/1', status: 'Running', restarts: 0, age: '14d', ip: '10.244.0.2', node: 'control-plane-1', labels: { 'k8s-app': 'kube-dns' }, image: 'registry.k8s.io/coredns:v1.11.3', logs: ['CoreDNS-1.11.3 ready on :53'] },
      ],
      services: [
        { name: 'kubernetes', namespace: 'default', type: 'ClusterIP', clusterIP: '10.96.0.1', port: 443, targetPort: 6443, selector: null },
        { name: 'web-svc', namespace: 'default', type: 'ClusterIP', clusterIP: '10.96.18.42', port: 80, targetPort: 80, selector: { app: 'web-app' } },
        { name: 'api-svc', namespace: 'default', type: 'ClusterIP', clusterIP: '10.96.24.101', port: 8080, targetPort: 3000, selector: { app: 'api-server' } },
      ],
      configmaps: [
        { name: 'api-settings', namespace: 'default', data: { LOG_LEVEL: 'info', NODE_ENV: 'production' } },
      ],
      secrets: [
        { name: 'db-creds', namespace: 'default', keys: ['POSTGRES_USER', 'POSTGRES_PASSWORD'] },
      ],
      ingresses: [
        { name: 'app-ingress', namespace: 'default', host: 'demo.k8s.local', path: '/', service: 'web-svc:80' },
      ],
      networkpolicies: [],
      events: [
        { time: '12m', type: 'Normal', object: 'deploy/web-app', reason: 'ScalingReplicaSet', msg: 'Scaled up replica set web-app to 2' },
        { time: '11m', type: 'Normal', object: 'pod/web-app-7d9f', reason: 'Started', msg: 'Started container nginx' },
        { time: '4m', type: 'Normal', object: 'pod/api-server-4p1x', reason: 'Pulled', msg: 'Successfully pulled image "node:22-alpine"' },
      ],
      history: [],
      activeDebugId: null,
      loadedDebugIds: [],
    };
  }

  function randomSuffix() {
    return Math.random().toString(36).slice(2, 6);
  }

  function syncPodsForDeployment(sim, dep) {
    const existing = sim.pods.filter((p) => p.namespace === dep.namespace && p.labels && p.labels.app === dep.name);
    const desired = Math.max(0, Math.min(12, dep.replicas));

    if (existing.length < desired) {
      for (let i = existing.length; i < desired; i++) {
        const node = i % 2 === 0 ? 'worker-1' : 'worker-2';
        sim.pods.push({
          name: `${dep.name}-${randomSuffix()}`,
          namespace: dep.namespace,
          ready: '1/1',
          status: 'Running',
          restarts: 0,
          age: '1s',
          ip: `10.244.${(i % 2) + 1}.${Math.floor(30 + Math.random() * 190)}`,
          node,
          labels: { ...dep.labels },
          image: dep.image,
          logs: [`[${dep.name}] Started container (${dep.image})`, 'Health probe /readyz -> 200 OK'],
        });
      }
    } else if (existing.length > desired) {
      const toRemove = existing.slice(desired).map((p) => p.name);
      sim.pods = sim.pods.filter((p) => !toRemove.includes(p.name));
    }

    sim.pods.forEach((p) => {
      if (p.namespace === dep.namespace && p.labels && p.labels.app === dep.name) {
        p.image = dep.image;
        p.status = 'Running';
        p.ready = '1/1';
      }
    });
    dep.ready = desired;
    dep.status = 'Available';
  }

  function pad(str, len) {
    const s = String(str);
    return s.length >= len ? s + ' ' : s + ' '.repeat(len - s.length);
  }

  function formatTable(headers, rows) {
    const widths = headers.map((h, i) => Math.max(h.length, ...rows.map((r) => String(r[i] || '').length)));
    const head = headers.map((h, i) => pad(h, widths[i])).join('  ');
    const body = rows.map((r) => r.map((c, i) => pad(c, widths[i])).join('  ')).join('\n');
    return body ? `${head}\n${body}` : `${head}\nNo resources found.`;
  }

  function matchSelector(labels, selector) {
    if (!selector || !labels) return false;
    return Object.entries(selector).every(([k, v]) => labels[k] === v);
  }

  function getFlag(tokens, flag) {
    for (let i = 0; i < tokens.length; i++) {
      if (tokens[i] === flag && tokens[i + 1]) return tokens[i + 1];
      if (tokens[i].startsWith(flag + '=')) return tokens[i].slice(flag.length + 1);
    }
    return null;
  }

  function loadSimState() {
    try {
      const raw = global.localStorage && global.localStorage.getItem(SIM_STORE_KEY);
      if (raw) return JSON.parse(raw);
    } catch { /* ignore */ }
    return createInitialState();
  }

  function saveSimState(sim) {
    try {
      if (global.localStorage) {
        global.localStorage.setItem(SIM_STORE_KEY, JSON.stringify(sim));
      }
    } catch { /* ignore */ }
  }

  function executeSingle(sim, rawCmd) {
    const cmd = rawCmd.trim();
    if (!cmd) return { output: '', type: 'info' };

    sim.history.push(cmd);
    if (sim.history.length > 80) sim.history = sim.history.slice(-80);

    if (cmd === 'clear') return { output: '', type: 'clear' };
    if (cmd === 'reset') {
      Object.assign(sim, createInitialState());
      return { output: 'Cluster reset to clean default state.', type: 'success' };
    }
    if (cmd === 'help') {
      return {
        output: [
          'Available simulator commands (chain with &&):',
          '  kubectl get nodes|ns|pods|deploy|svc|endpoints|cm|secrets|ingress|netpol|events|all [-A] [-o wide|jsonpath=...|custom-columns=...]',
          '  kubectl describe pod|svc|node <name>',
          '  kubectl logs <pod> [--previous]',
          '  kubectl create namespace <ns>',
          '  kubectl create deploy <name> --image=<img> [--replicas=N]',
          '  kubectl scale deploy/<name> --replicas=<N>',
          '  kubectl set image deploy/<name> <container>=<img>',
          '  kubectl rollout status|history|undo|restart deploy/<name>',
          '  kubectl expose deploy/<name> --port=<p> [--target-port=<tp>] [--name=<svc>]',
          '  kubectl patch svc <name> --selector=key=value',
          '  kubectl taint nodes <node> key=value:NoSchedule[-]',
          '  kubectl delete pod|deploy|svc|netpol|ns <name>',
          '  kubectl config get-contexts | current-context | set-context --current --namespace=<ns>',
          '  kubectl auth can-i <verb> <resource>',
          '  kubectl top nodes|pods  |  kubectl cluster-info  |  kubectl version --client',
          '  helm list  |  clear  |  reset',
        ].join('\n'),
        type: 'info',
      };
    }

    if (cmd === 'helm list') {
      return {
        output: formatTable(
          ['NAME', 'NAMESPACE', 'REVISION', 'STATUS', 'CHART'],
          [['ingress-nginx', 'ingress-nginx', '2', 'deployed', 'ingress-nginx-4.11.2']]
        ),
        type: 'ok',
      };
    }

    const tokens = cmd.split(/\s+/);
    if (tokens[0] === 'k') tokens[0] = 'kubectl';
    if (tokens[0] !== 'kubectl') {
      return { output: `Command not found in sandbox: ${tokens[0]}\nType "help" to see supported kubectl commands.`, type: 'error' };
    }

    const nsFlag = getFlag(tokens, '-n') || getFlag(tokens, '--namespace');
    const allNs = tokens.includes('-A') || tokens.includes('--all-namespaces');
    const wide = tokens.includes('-o') && tokens[tokens.indexOf('-o') + 1] === 'wide';
    const targetNs = nsFlag || sim.namespace;
    const sub = tokens[1] || '';

    if (sub === 'version') {
      return { output: 'Client Version: v1.31.2\nServer Version: v1.31.2 (k8s-for-all simulator)', type: 'ok' };
    }

    if (sub === 'cluster-info') {
      return {
        output: 'Kubernetes control plane is running at https://127.0.0.1:6443\nCoreDNS is running at https://127.0.0.1:6443/api/v1/namespaces/kube-system/services/kube-dns:dns/proxy',
        type: 'ok',
      };
    }

    if (sub === 'config') {
      const action = tokens[2];
      if (action === 'get-contexts') {
        return {
          output: formatTable(
            ['CURRENT', 'NAME', 'CLUSTER', 'NAMESPACE'],
            [['*', sim.context, 'local-cluster', sim.namespace]]
          ),
          type: 'ok',
        };
      }
      if (action === 'current-context') return { output: sim.context, type: 'ok' };
      if (action === 'set-context' && nsFlag) {
        sim.namespace = nsFlag;
        return { output: `Context "${sim.context}" modified (default namespace: ${nsFlag}).`, type: 'success' };
      }
      return { output: 'Usage: kubectl config get-contexts | current-context | set-context --current --namespace=<ns>', type: 'info' };
    }

    if (sub === 'auth' && tokens[2] === 'can-i') {
      const verb = tokens[3] || 'get';
      const res = tokens[4] || 'pods';
      const asFlag = getFlag(tokens, '--as') || '';
      if (asFlag.includes('serviceaccount') && (verb === 'delete' || res === 'secrets')) {
        return { output: 'no', type: 'warn' };
      }
      return { output: 'yes', type: 'ok' };
    }

    if (sub === 'explain') {
      const pathArg = tokens[2] || 'pod';
      return {
        output: `RESOURCE: ${pathArg}\nDESCRIPTION: Declarative Kubernetes schema object managed via kube-apiserver and stored in etcd.\nTIP: Use "kubectl create deploy <name> --image=<img> --dry-run=client -o yaml" to scaffold manifests.`,
        type: 'ok',
      };
    }

    if (sub === 'top') {
      const kind = tokens[2];
      if (kind === 'nodes') {
        return {
          output: formatTable(
            ['NAME', 'CPU%', 'MEMORY%', 'STATUS'],
            sim.nodes.map((n) => [n.name, n.cpu, n.mem, n.status])
          ),
          type: 'ok',
        };
      }
      const list = sim.pods.filter((p) => allNs || p.namespace === targetNs);
      return {
        output: formatTable(
          ['NAME', 'CPU(cores)', 'MEMORY(bytes)'],
          list.map((p, i) => [p.name, `${15 + i * 12}m`, `${48 + i * 24}Mi`])
        ),
        type: 'ok',
      };
    }

    if (sub === 'get') {
      const res = (tokens[2] || '').toLowerCase();
      if (res === 'node' || res === 'nodes') {
        return wide
          ? { output: formatTable(['NAME', 'STATUS', 'ROLES', 'AGE', 'VERSION', 'INTERNAL-IP'], sim.nodes.map((n) => [n.name, n.status, n.roles, n.age, n.version, n.ip])), type: 'ok' }
          : { output: formatTable(['NAME', 'STATUS', 'ROLES', 'AGE', 'VERSION'], sim.nodes.map((n) => [n.name, n.status, n.roles, n.age, n.version])), type: 'ok' };
      }
      if (res === 'ns' || res === 'namespace' || res === 'namespaces') {
        return { output: formatTable(['NAME', 'STATUS', 'AGE'], sim.namespaces.map((n) => [n, 'Active', '14d'])), type: 'ok' };
      }
      if (res === 'pod' || res === 'pods' || res === 'po') {
        const list = sim.pods.filter((p) => allNs || p.namespace === targetNs);
        const outFlag = getFlag(tokens, '-o') || '';
        if (outFlag.startsWith('jsonpath=')) {
          const expr = outFlag.slice('jsonpath='.length).replace(/^["']|["']$/g, '');
          if (/podIP/i.test(expr)) return { output: list.map((p) => p.ip).join(' '), type: 'ok' };
          if (/nodeName/i.test(expr)) return { output: list.map((p) => p.node).join(' '), type: 'ok' };
          if (/\.phase/i.test(expr)) return { output: list.map((p) => p.status).join(' '), type: 'ok' };
          return { output: list.map((p) => p.name).join(' '), type: 'ok' };
        }
        if (outFlag.startsWith('custom-columns=')) {
          const spec = outFlag.slice('custom-columns='.length).replace(/^["']|["']$/g, '');
          const colsDef = spec.split(',').map((pair) => {
            const [head, field = ''] = pair.split(':');
            return { head: head || 'FIELD', field };
          });
          const headers = colsDef.map((c) => c.head);
          const rows = list.map((p) => colsDef.map((c) => {
            if (/podIP/i.test(c.field)) return p.ip;
            if (/nodeName/i.test(c.field)) return p.node;
            if (/phase/i.test(c.field)) return p.status;
            if (/namespace/i.test(c.field)) return p.namespace;
            if (/image/i.test(c.field)) return p.image;
            return p.name;
          }));
          return { output: formatTable(headers, rows), type: 'ok' };
        }
        const cols = allNs
          ? ['NAMESPACE', 'NAME', 'READY', 'STATUS', 'RESTARTS', 'AGE', ...(wide ? ['IP', 'NODE'] : [])]
          : ['NAME', 'READY', 'STATUS', 'RESTARTS', 'AGE', ...(wide ? ['IP', 'NODE'] : [])];
        const rows = list.map((p) => [
          ...(allNs ? [p.namespace] : []),
          p.name, p.ready, p.status, String(p.restarts), p.age,
          ...(wide ? [p.ip, p.node] : []),
        ]);
        return { output: formatTable(cols, rows), type: 'ok' };
      }
      if (res === 'deploy' || res === 'deployment' || res === 'deployments') {
        const list = sim.deployments.filter((d) => allNs || d.namespace === targetNs);
        return {
          output: formatTable(
            ['NAME', 'READY', 'UP-TO-DATE', 'IMAGE'],
            list.map((d) => [d.name, `${d.ready}/${d.replicas}`, String(d.ready), d.image])
          ),
          type: 'ok',
        };
      }
      if (res === 'svc' || res === 'service' || res === 'services') {
        const list = sim.services.filter((s) => allNs || s.namespace === targetNs);
        return {
          output: formatTable(
            ['NAME', 'TYPE', 'CLUSTER-IP', 'PORT(S)'],
            list.map((s) => [s.name, s.type, s.clusterIP, `${s.port}->${s.targetPort}/TCP`])
          ),
          type: 'ok',
        };
      }
      if (res === 'endpoints' || res === 'ep') {
        const list = sim.services.filter((s) => allNs || s.namespace === targetNs);
        return {
          output: formatTable(
            ['NAME', 'ENDPOINTS'],
            list.map((s) => {
              if (!s.selector) return [s.name, '10.0.0.10:6443'];
              const hits = sim.pods.filter((p) => p.namespace === s.namespace && p.ready === '1/1' && matchSelector(p.labels, s.selector));
              return [s.name, hits.length ? hits.map((p) => `${p.ip}:${s.targetPort}`).join(',') : '<none>'];
            })
          ),
          type: 'ok',
        };
      }
      if (res === 'cm' || res === 'configmap' || res === 'configmaps') {
        const list = sim.configmaps.filter((c) => allNs || c.namespace === targetNs);
        return { output: formatTable(['NAME', 'DATA', 'AGE'], list.map((c) => [c.name, String(Object.keys(c.data).length), '3d'])), type: 'ok' };
      }
      if (res === 'secret' || res === 'secrets') {
        const list = sim.secrets.filter((s) => allNs || s.namespace === targetNs);
        return { output: formatTable(['NAME', 'TYPE', 'DATA', 'AGE'], list.map((s) => [s.name, 'Opaque', String(s.keys.length), '3d'])), type: 'ok' };
      }
      if (res === 'ingress' || res === 'ing') {
        const list = sim.ingresses.filter((i) => allNs || i.namespace === targetNs);
        return { output: formatTable(['NAME', 'CLASS', 'HOSTS', 'BACKEND'], list.map((i) => [i.name, 'nginx', i.host, `${i.path} -> ${i.service}`])), type: 'ok' };
      }
      if (res === 'netpol' || res === 'networkpolicy' || res === 'networkpolicies') {
        const list = (sim.networkpolicies || []).filter((np) => allNs || np.namespace === targetNs);
        return { output: formatTable(['NAME', 'POD-SELECTOR', 'POLICY-TYPES'], list.map((np) => [np.name, np.podSelector, np.policyTypes])), type: 'ok' };
      }
      if (res === 'events' || res === 'ev') {
        return { output: formatTable(['LAST SEEN', 'TYPE', 'REASON', 'OBJECT', 'MESSAGE'], sim.events.map((e) => [e.time, e.type, e.reason, e.object, e.msg])), type: 'ok' };
      }
      if (res === 'all') {
        const pods = formatTable(['POD', 'READY', 'STATUS'], sim.pods.filter((p) => p.namespace === targetNs).map((p) => [p.name, p.ready, p.status]));
        const svcs = formatTable(['SERVICE', 'TYPE', 'CLUSTER-IP', 'PORT'], sim.services.filter((s) => s.namespace === targetNs).map((s) => [s.name, s.type, s.clusterIP, String(s.port)]));
        const deps = formatTable(['DEPLOYMENT', 'READY', 'IMAGE'], sim.deployments.filter((d) => d.namespace === targetNs).map((d) => [d.name, `${d.ready}/${d.replicas}`, d.image]));
        return { output: `${pods}\n\n${svcs}\n\n${deps}`, type: 'ok' };
      }
      return { output: `Unknown resource "${res}". Try: nodes, ns, pods, deploy, svc, endpoints, cm, secrets, ingress, events, all.`, type: 'warn' };
    }

    if (sub === 'create') {
      const kind = (tokens[2] || '').toLowerCase();
      const name = tokens[3];
      if ((kind === 'ns' || kind === 'namespace') && name) {
        if (sim.namespaces.includes(name)) return { output: `Error from server (AlreadyExists): namespaces "${name}" already exists`, type: 'warn' };
        sim.namespaces.push(name);
        sim.events.unshift({ time: 'now', type: 'Normal', object: `ns/${name}`, reason: 'Created', msg: `Namespace ${name} created` });
        return { output: `namespace/${name} created`, type: 'success' };
      }
      if ((kind === 'deploy' || kind === 'deployment') && name) {
        const image = getFlag(tokens, '--image') || 'nginx:1.27-alpine';
        const replicas = Math.max(1, Math.min(10, Number(getFlag(tokens, '--replicas')) || 1));
        if (tokens.includes('--dry-run=client')) {
          return {
            output: `apiVersion: apps/v1\nkind: Deployment\nmetadata:\n  name: ${name}\n  namespace: ${targetNs}\nspec:\n  replicas: ${replicas}\n  selector:\n    matchLabels:\n      app: ${name}\n  template:\n    metadata:\n      labels:\n        app: ${name}\n    spec:\n      containers:\n        - name: ${name}\n          image: ${image}`,
            type: 'ok',
          };
        }
        if (sim.deployments.some((d) => d.name === name && d.namespace === targetNs)) {
          return { output: `Error from server (AlreadyExists): deployments.apps "${name}" already exists`, type: 'warn' };
        }
        const dep = { name, namespace: targetNs, image, replicas, ready: replicas, labels: { app: name }, revisions: [image] };
        sim.deployments.push(dep);
        syncPodsForDeployment(sim, dep);
        sim.events.unshift({ time: 'now', type: 'Normal', object: `deploy/${name}`, reason: 'Created', msg: `Created deployment ${name} (${image})` });
        return { output: `deployment.apps/${name} created`, type: 'success' };
      }
      return { output: 'Usage: kubectl create namespace <name> | kubectl create deploy <name> --image=<img>', type: 'warn' };
    }

    if (sub === 'scale') {
      const target = (tokens[2] || '').replace(/^(deploy|deployment)\//, '');
      const replicas = Number(getFlag(tokens, '--replicas'));
      const dep = sim.deployments.find((d) => d.name === target && d.namespace === targetNs) || sim.deployments.find((d) => d.name === target);
      if (!dep || Number.isNaN(replicas)) {
        return { output: 'Usage: kubectl scale deploy/<name> --replicas=<number>', type: 'warn' };
      }
      dep.replicas = Math.max(0, Math.min(12, replicas));
      syncPodsForDeployment(sim, dep);
      sim.events.unshift({ time: 'now', type: 'Normal', object: `deploy/${dep.name}`, reason: 'ScalingReplicaSet', msg: `Scaled to ${dep.replicas}` });
      return { output: `deployment.apps/${dep.name} scaled`, type: 'success' };
    }

    if (sub === 'set' && tokens[2] === 'image') {
      const target = (tokens[3] || '').replace(/^(deploy|deployment)\//, '');
      const pair = tokens[4] || '';
      const eqIdx = pair.indexOf('=');
      const dep = sim.deployments.find((d) => d.name === target);
      if (!dep || eqIdx < 0) return { output: 'Usage: kubectl set image deploy/<name> <container>=<image:tag>', type: 'warn' };
      const newImg = pair.slice(eqIdx + 1);
      dep.image = newImg;
      dep.revisions.push(newImg);
      syncPodsForDeployment(sim, dep);
      sim.events.unshift({ time: 'now', type: 'Normal', object: `deploy/${dep.name}`, reason: 'RollingUpdate', msg: `Updated image to ${newImg}` });
      return { output: `deployment.apps/${dep.name} image updated`, type: 'success' };
    }

    if (sub === 'rollout') {
      const action = tokens[2];
      const target = (tokens[3] || '').replace(/^(deploy|deployment)\//, '');
      const dep = sim.deployments.find((d) => d.name === target);
      if (!dep) return { output: `Error from server (NotFound): deployments.apps "${target}" not found`, type: 'error' };
      if (action === 'status') {
        return { output: `deployment "${dep.name}" successfully rolled out (${dep.ready}/${dep.replicas} ready, image: ${dep.image})`, type: 'success' };
      }
      if (action === 'history') {
        return { output: `deployment.apps/${dep.name}\nREVISION  IMAGE\n${dep.revisions.map((r, i) => `${i + 1}         ${r}`).join('\n')}`, type: 'ok' };
      }
      if (action === 'undo') {
        if (dep.revisions.length < 2) return { output: `error: no rollout history found for "${dep.name}"`, type: 'warn' };
        dep.revisions.pop();
        dep.image = dep.revisions[dep.revisions.length - 1];
        syncPodsForDeployment(sim, dep);
        sim.events.unshift({ time: 'now', type: 'Normal', object: `deploy/${dep.name}`, reason: 'Rollback', msg: `Rolled back to ${dep.image}` });
        return { output: `deployment.apps/${dep.name} rolled back`, type: 'success' };
      }
      if (action === 'restart') {
        sim.events.unshift({ time: 'now', type: 'Normal', object: `deploy/${dep.name}`, reason: 'Restart', msg: 'Triggered zero-downtime rolling restart' });
        return { output: `deployment.apps/${dep.name} restarted`, type: 'success' };
      }
      return { output: 'Usage: kubectl rollout status|history|undo|restart deploy/<name>', type: 'warn' };
    }

    if (sub === 'expose') {
      const target = (tokens[2] || '').replace(/^(deploy|deployment)\//, '');
      const dep = sim.deployments.find((d) => d.name === target);
      const port = Number(getFlag(tokens, '--port')) || 80;
      const targetPort = Number(getFlag(tokens, '--target-port')) || port;
      const svcType = getFlag(tokens, '--type') || 'ClusterIP';
      if (!dep) return { output: `Error from server (NotFound): deployment "${target}" not found`, type: 'error' };
      const svcName = getFlag(tokens, '--name') || `${dep.name}-svc`;
      sim.services = sim.services.filter((s) => s.name !== svcName);
      sim.services.push({
        name: svcName, namespace: dep.namespace, type: svcType,
        clusterIP: `10.96.${Math.floor(10 + Math.random() * 200)}.${Math.floor(10 + Math.random() * 200)}`,
        port, targetPort, selector: { app: dep.name },
      });
      return { output: `service/${svcName} exposed`, type: 'success' };
    }

    if (sub === 'patch' && (tokens[2] === 'svc' || tokens[2] === 'service')) {
      const name = tokens[3];
      const svc = sim.services.find((s) => s.name === name);
      const selFlag = getFlag(tokens, '--selector');
      if (!svc || !selFlag) return { output: 'Usage: kubectl patch svc <name> --selector=key=value', type: 'warn' };
      const [k, v] = selFlag.split('=');
      svc.selector = { [k]: v };
      sim.events.unshift({ time: 'now', type: 'Normal', object: `svc/${name}`, reason: 'Patched', msg: `Updated selector to ${k}=${v}` });
      return { output: `service/${name} patched`, type: 'success' };
    }

    if (sub === 'taint' && (tokens[2] === 'node' || tokens[2] === 'nodes')) {
      const nodeName = tokens[3];
      const expr = tokens[4] || '';
      const node = sim.nodes.find((n) => n.name === nodeName);
      if (!node || !expr) return { output: 'Usage: kubectl taint nodes <node> key=value:NoSchedule[-]', type: 'warn' };
      node.taints = node.taints || [];
      if (expr.endsWith('-')) {
        const base = expr.slice(0, -1);
        node.taints = node.taints.filter((t) => t !== base && !t.startsWith(base.split('=')[0] + '='));
        // Reschedule any pending Pods blocked by taint
        sim.pods.forEach((p) => {
          if (p.status === 'Pending' && p.name === 'ml-worker') {
            p.status = 'Running';
            p.ready = '1/1';
            p.node = node.name;
            p.ip = '10.244.2.77';
          }
        });
        return { output: `node/${nodeName} untainted`, type: 'success' };
      }
      if (!node.taints.includes(expr)) node.taints.push(expr);
      return { output: `node/${nodeName} tainted`, type: 'success' };
    }

    if (sub === 'describe') {
      const kind = (tokens[2] || '').toLowerCase();
      const name = tokens[3] || '';
      if (kind === 'pod' || kind === 'pods') {
        const pod = sim.pods.find((p) => p.name === name || p.name.startsWith(name));
        if (!pod) return { output: `Error from server (NotFound): pods "${name}" not found`, type: 'error' };
        return {
          output: `Name:         ${pod.name}\nNamespace:    ${pod.namespace}\nNode:         ${pod.node}\nIP:           ${pod.ip}\nStatus:       ${pod.status}\nReady:        ${pod.ready}\nRestarts:     ${pod.restarts}\nImage:        ${pod.image}\nLabels:       ${Object.entries(pod.labels).map(([k, v]) => `${k}=${v}`).join(',')}\nEvents:\n  ${pod.status === 'Running' ? 'Normal  Started  Container running and healthy' : 'Warning Failed   ' + (pod.logs[0] || pod.status)}`,
          type: 'ok',
        };
      }
      if (kind === 'svc' || kind === 'service') {
        const svc = sim.services.find((s) => s.name === name);
        if (!svc) return { output: `Error from server (NotFound): services "${name}" not found`, type: 'error' };
        const hits = svc.selector ? sim.pods.filter((p) => matchSelector(p.labels, svc.selector)) : [];
        return {
          output: `Name:       ${svc.name}\nNamespace:  ${svc.namespace}\nType:       ${svc.type}\nIP:         ${svc.clusterIP}\nPort:       ${svc.port}/TCP\nTargetPort: ${svc.targetPort}/TCP\nSelector:   ${svc.selector ? Object.entries(svc.selector).map(([k, v]) => `${k}=${v}`).join(',') : '<none>'}\nEndpoints:  ${hits.length ? hits.map((p) => `${p.ip}:${svc.targetPort}`).join(', ') : '<none>'}`,
          type: 'ok',
        };
      }
      if (kind === 'node') {
        const node = sim.nodes.find((n) => n.name === name);
        if (!node) return { output: `Error from server (NotFound): nodes "${name}" not found`, type: 'error' };
        const taintStr = node.taints && node.taints.length ? node.taints.join(', ') : '<none>';
        return { output: `Name: ${node.name}\nRoles: ${node.roles}\nStatus: ${node.status}\nInternalIP: ${node.ip}\nKubelet: ${node.version}\nTaints: ${taintStr}\nCPU Usage: ${node.cpu}  Memory Usage: ${node.mem}`, type: 'ok' };
      }
      return { output: 'Usage: kubectl describe pod|svc|node <name>', type: 'warn' };
    }

    if (sub === 'logs') {
      const name = tokens[2] || '';
      const pod = sim.pods.find((p) => p.name === name || p.name.startsWith(name));
      if (!pod) return { output: `Error from server (NotFound): pods "${name}" not found`, type: 'error' };
      const prefix = tokens.includes('--previous') ? '[previous container logs]\n' : '';
      return { output: prefix + (pod.logs || ['No log output yet.']).join('\n'), type: 'ok' };
    }

    if (sub === 'delete') {
      const kind = (tokens[2] || '').toLowerCase();
      const name = tokens[3];
      if ((kind === 'pod' || kind === 'pods') && name) {
        const pod = sim.pods.find((p) => p.name === name && p.namespace === targetNs);
        if (!pod) return { output: `Error from server (NotFound): pods "${name}" not found`, type: 'error' };
        sim.pods = sim.pods.filter((p) => !(p.name === name && p.namespace === targetNs));
        const owner = sim.deployments.find((d) => d.namespace === targetNs && pod.labels && pod.labels.app === d.name);
        if (owner) {
          syncPodsForDeployment(sim, owner);
          return { output: `pod "${name}" deleted\n(Deployment "${owner.name}" automatically spun up a healthy replacement!)`, type: 'success' };
        }
        return { output: `pod "${name}" deleted`, type: 'success' };
      }
      if ((kind === 'deploy' || kind === 'deployment') && name) {
        sim.deployments = sim.deployments.filter((d) => !(d.name === name && d.namespace === targetNs));
        sim.pods = sim.pods.filter((p) => !(p.namespace === targetNs && p.labels && p.labels.app === name));
        return { output: `deployment.apps "${name}" deleted`, type: 'success' };
      }
      if ((kind === 'svc' || kind === 'service') && name) {
        sim.services = sim.services.filter((s) => !(s.name === name && s.namespace === targetNs));
        return { output: `service "${name}" deleted`, type: 'success' };
      }
      if ((kind === 'ns' || kind === 'namespace') && name && name !== 'default' && name !== 'kube-system') {
        sim.namespaces = sim.namespaces.filter((n) => n !== name);
        return { output: `namespace "${name}" deleted`, type: 'success' };
      }
      if ((kind === 'netpol' || kind === 'networkpolicy') && name) {
        sim.networkpolicies = (sim.networkpolicies || []).filter((np) => !(np.name === name && np.namespace === targetNs));
        return { output: `networkpolicy.networking.k8s.io "${name}" deleted`, type: 'success' };
      }
      return { output: 'Usage: kubectl delete pod|deploy|svc|netpol|ns <name>', type: 'warn' };
    }

    if (sub === 'apply') {
      return { output: 'Simulated apply complete. Tip: use "kubectl create deploy" or the Studio YAML Generator for full manifests.', type: 'success' };
    }

    return { output: `Unsupported kubectl subcommand "${sub}" in sandbox. Type "help" for available commands.`, type: 'warn' };
  }

  function runCommand(sim, input) {
    const parts = String(input || '').split('&&').map((s) => s.trim()).filter(Boolean);
    if (!parts.length) return { results: [], newlyCompletedLabs: [], newlyCompletedDebug: [] };

    const results = parts.map((part) => ({
      command: part,
      ...executeSingle(sim, part),
    }));

    const newlyCompletedLabs = [];
    for (const lab of GUIDED_LABS) {
      if (lab.check(sim)) newlyCompletedLabs.push(lab);
    }

    const newlyCompletedDebug = [];
    const loadedSet = new Set(sim.loadedDebugIds || []);
    if (sim.activeDebugId) loadedSet.add(sim.activeDebugId);
    for (const dbg of DEBUG_SCENARIOS) {
      if (loadedSet.has(dbg.id) && dbg.check(sim)) newlyCompletedDebug.push(dbg);
    }

    saveSimState(sim);
    return { results, newlyCompletedLabs, newlyCompletedDebug };
  }

  function autocomplete(prefix) {
    const p = String(prefix || '').trim();
    if (!p) return AUTOCOMPLETE_COMMANDS.slice(0, 6);
    const hits = AUTOCOMPLETE_COMMANDS.filter((c) => c.toLowerCase().startsWith(p.toLowerCase()));
    return hits.length ? hits : AUTOCOMPLETE_COMMANDS.filter((c) => c.toLowerCase().includes(p.toLowerCase())).slice(0, 6);
  }

  function applyYAML(sim, yamlText) {
    const docs = String(yamlText || '').split(/^---\s*$/m).map((d) => d.trim()).filter(Boolean);
    const messages = [];
    for (const doc of docs) {
      const kindMatch = doc.match(/^kind:\s*([A-Za-z0-9]+)/m);
      // Extract metadata block first so container/template names are never mistaken for metadata.name
      const metaBlockMatch = doc.match(/^metadata:\s*\n((?:[ \t]+.*\n?)*)/m);
      const metaBlock = metaBlockMatch ? metaBlockMatch[1] : doc;
      const nameMatch = metaBlock.match(/^\s*name:\s*["']?([a-z0-9-]+)["']?/m);
      const nsMatch = metaBlock.match(/^\s*namespace:\s*["']?([a-z0-9-]+)["']?/m);
      if (!kindMatch || !nameMatch) continue;
      const kind = kindMatch[1];
      const name = nameMatch[1];
      const ns = nsMatch ? nsMatch[1] : sim.namespace;
      if (!sim.namespaces.includes(ns)) sim.namespaces.push(ns);

      if (kind === 'Deployment') {
        const repMatch = doc.match(/replicas:\s*(\d+)/);
        const imgMatch = doc.match(/image:\s*["']?([^\s"']+)["']?/);
        const replicas = repMatch ? Math.max(1, Math.min(12, Number(repMatch[1]))) : 1;
        const image = imgMatch ? imgMatch[1] : 'nginx:1.27-alpine';
        const existing = sim.deployments.find((d) => d.name === name && d.namespace === ns);
        if (existing) {
          existing.image = image;
          existing.replicas = replicas;
          existing.revisions.push(image);
          syncPodsForDeployment(sim, existing);
          messages.push(`deployment.apps/${name} configured (ns: ${ns}, replicas: ${replicas})`);
        } else {
          const dep = { name, namespace: ns, image, replicas, ready: replicas, labels: { app: name }, revisions: [image] };
          sim.deployments.push(dep);
          syncPodsForDeployment(sim, dep);
          messages.push(`deployment.apps/${name} created (ns: ${ns}, replicas: ${replicas})`);
        }
      } else if (kind === 'Service') {
        const portMatch = doc.match(/\bport:\s*(\d+)/);
        const tPortMatch = doc.match(/targetPort:\s*(\d+)/);
        const appSel = doc.match(/selector:\s*\n\s*app:\s*([a-z0-9-]+)/);
        const port = portMatch ? Number(portMatch[1]) : 80;
        const targetPort = tPortMatch ? Number(tPortMatch[1]) : port;
        sim.services = sim.services.filter((s) => !(s.name === name && s.namespace === ns));
        sim.services.push({
          name, namespace: ns, type: 'ClusterIP',
          clusterIP: `10.96.${Math.floor(20 + Math.random() * 180)}.${Math.floor(20 + Math.random() * 180)}`,
          port, targetPort, selector: appSel ? { app: appSel[1] } : { app: name.replace(/-svc$/, '') },
        });
        messages.push(`service/${name} created (ns: ${ns}, :${port}->${targetPort})`);
      } else if (kind === 'Ingress') {
        const hostMatch = doc.match(/host:\s*["']?([^\s"']+)["']?/);
        sim.ingresses = sim.ingresses.filter((i) => i.name !== name);
        sim.ingresses.push({ name, namespace: ns, host: hostMatch ? hostMatch[1] : `${name}.local`, path: '/', service: name });
        messages.push(`ingress.networking.k8s.io/${name} created`);
      } else if (kind === 'Namespace') {
        messages.push(`namespace/${name} active`);
      } else {
        messages.push(`${kind.toLowerCase()}/${name} applied (ns: ${ns})`);
      }
    }
    if (!messages.length) {
      return { output: 'No valid Kubernetes resource documents (kind + metadata.name) found.', type: 'warn' };
    }
    sim.events.unshift({ time: 'now', type: 'Normal', object: 'apply', reason: 'Applied', msg: `Applied ${messages.length} manifest(s)` });
    saveSimState(sim);
    return { output: messages.join('\n'), type: 'success' };
  }

  const Simulator = {
    GUIDED_LABS,
    DEBUG_SCENARIOS,
    AUTOCOMPLETE_COMMANDS,
    createInitialState,
    loadSimState,
    saveSimState,
    runCommand,
    applyYAML,
    autocomplete,
  };

  global.K8sSimulator = Simulator;
  if (typeof module !== 'undefined' && module.exports) {
    module.exports = Simulator;
  }
})(typeof window !== 'undefined' ? window : globalThis);
