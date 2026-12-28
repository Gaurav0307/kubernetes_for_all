'use strict';

module.exports = {
  id: 'advanced',
  title: 'Advanced & Production',
  level: 'Advanced',
  tagline: 'Harden security, master scheduling, automate with Helm & GitOps, and operate at scale.',
  description: 'Dive into RBAC, NetworkPolicies, container hardening (`SecurityContext`), taints & affinity, PodDisruptionBudgets, Helm, CRDs/Operators, and GitOps workflows.',
  color: '#8b5cf6',
  icon: 'shield',
  lessons: [
    {
      id: 'adv-01',
      slug: 'rbac-and-serviceaccounts',
      number: 25,
      title: 'RBAC & ServiceAccounts: Least-Privilege Access',
      summary: 'Control exactly who—human or Pod—can touch which cluster resources.',
      durationMinutes: 12,
      xp: 190,
      objectives: [
        'Distinguish `Role` (namespace) vs. `ClusterRole` (cluster-wide).',
        'Bind minimal permissions to a dedicated `ServiceAccount`.',
        'Audit effective permissions accurately using `kubectl auth can-i --as=...`.',
      ],
      plainEnglish: 'Imagine a hospital. A **visitor** can enter the lobby. A **nurse** (`Role`) can read patient charts on Floor 3 (`namespace: floor-3`). Only a **facility engineer** (`ClusterRole`) can unlock electrical rooms across all floors. **RoleBindings** simply print those permissions onto each person’s or robot’s (`ServiceAccount`) badge.',
      keyTerms: ['rbac', 'serviceaccount', 'namespace', 'api-server'],
      sections: [
        {
          heading: 'Read-Only Pod Viewer Role + Binding',
          body: 'Grant only the exact `verbs` and `resources` needed—never default to `cluster-admin`:',
          language: 'yaml',
          code: `apiVersion: rbac.authorization.k8s.io/v1
kind: Role
metadata:
  name: pod-reader
  namespace: prod
rules:
  - apiGroups: [""]
    resources: ["pods", "pods/log"]
    verbs: ["get", "list", "watch"]
---
apiVersion: rbac.authorization.k8s.io/v1
kind: RoleBinding
metadata:
  name: read-pods-binding
  namespace: prod
subjects:
  - kind: ServiceAccount
    name: debug-sa
    namespace: prod
roleRef:
  kind: Role
  name: pod-reader
  apiGroup: rbac.authorization.k8s.io`,
          breakdown: [
            { token: 'apiGroups: [""]', desc: 'Empty string represents the core Kubernetes API group (Pods, Services, Secrets).' },
            { token: 'resources: ["pods", "pods/log"]', desc: 'Allows inspecting Pods and streaming their logs—nothing else.' },
            { token: 'verbs: ["get", "list", "watch"]', desc: 'Strictly read-only; blocks `delete`, `create`, and `patch`.' },
            { token: 'RoleBinding.subjects', desc: 'Attaches the permissions to the `debug-sa` ServiceAccount inside `prod`.' },
          ],
        },
        {
          heading: 'Auditing Permissions Before Deploy',
          body: 'Always verify least privilege directly against the API server:',
          language: 'bash',
          code: `kubectl auth can-i get pods -n prod --as=system:serviceaccount:prod:debug-sa
kubectl auth can-i delete pods -n prod --as=system:serviceaccount:prod:debug-sa
kubectl auth can-i get secrets -n prod --as=system:serviceaccount:prod:debug-sa`,
          breakdown: [
            { token: 'auth can-i', desc: 'Asks the API server’s RBAC engine directly whether an action is permitted.' },
            { token: '--as=system:serviceaccount:...', desc: 'Impersonates any ServiceAccount so you can prove both what *works* and what is *denied*.' },
          ],
        },
      ],
      proTip: 'Set `automountServiceAccountToken: false` on every app ServiceAccount that does **not** talk to the Kubernetes API. If a container is compromised, there is no bearer token sitting inside `/var/run/secrets` to steal!',
      dosAndDonts: {
        dos: [
          'Create one dedicated `ServiceAccount` per microservice.',
          'Prefer namespace-scoped `Role` over cluster-wide `ClusterRole`.',
          'Audit unused `cluster-admin` bindings quarterly.',
        ],
        donts: [
          'Do not hand out `verbs: ["*"]` or `cluster-admin` just to silence a permission error.',
          'Do not run application Pods under the `default` ServiceAccount with elevated rights.',
          'Do not grant `get secrets` broadly across all namespaces.',
        ],
      },
      miniQuiz: {
        question: 'Which RBAC object grants read-only access to Pods **only inside the `staging` namespace**?',
        options: [
          '`Role` + `RoleBinding` in `staging`',
          '`ClusterRoleBinding` targeting `*`',
          '`NetworkPolicy`',
        ],
        answerIndex: 0,
        explanation: 'A `Role` bound by a `RoleBinding` restricts permissions strictly to a single namespace.',
      },
    },
    {
      id: 'adv-02',
      slug: 'network-policies',
      number: 26,
      title: 'NetworkPolicies: Zero-Trust Pod Firewalls',
      summary: 'Replace Kubernetes’s flat open network with explicit allow-only rules.',
      durationMinutes: 11,
      xp: 180,
      objectives: [
        'Explain why every Pod can talk to every other Pod by default.',
        'Apply a default-deny `NetworkPolicy` inside a namespace.',
        'Allow only explicit `api` → `postgres` and DNS egress traffic.',
      ],
      plainEnglish: 'Out of the box, Kubernetes is like an open-plan office with **zero interior walls**—the coffee intern can walk straight into the payroll vault. A **NetworkPolicy** puts locked glass doors between teams: start by locking every door (`default-deny`), then hand out keys strictly to pairs that truly need to talk (`api` → `db`).',
      keyTerms: ['networkpolicy', 'selector', 'namespace', 'coredns'],
      sections: [
        {
          heading: 'Step 1: Default-Deny + Step 2: Allow DB Ingress',
          body: 'NetworkPolicies are **additive**: once any policy selects a Pod, only explicitly allowed connections pass:',
          language: 'yaml',
          code: `apiVersion: networking.k8s.io/v1
kind: NetworkPolicy
metadata:
  name: allow-api-to-db
  namespace: prod
spec:
  podSelector:
    matchLabels:
      app: postgres
  policyTypes:
    - Ingress
  ingress:
    - from:
        - podSelector:
            matchLabels:
              app: api
      ports:
        - protocol: TCP
          port: 5432`,
          breakdown: [
            { token: 'podSelector.app: postgres', desc: 'Attaches this firewall rule specifically to Postgres Pods.' },
            { token: 'policyTypes: [Ingress]', desc: 'Restricts incoming connections while leaving outgoing traffic unchanged by this rule.' },
            { token: 'ingress.from.podSelector', desc: 'Allows incoming packets **only** from Pods carrying `app=api` in the same namespace.' },
            { token: 'port: 5432', desc: 'Opens only TCP port `5432`—every other port on Postgres stays blocked.' },
          ],
          callout: {
            type: 'warning',
            title: 'Do not accidentally block CoreDNS!',
            text: 'Whenever you enable a default-deny **Egress** policy, remember to allow **UDP/TCP port `53`** to `kube-system` DNS Pods—otherwise Service names stop resolving!',
          },
        },
      ],
      proTip: 'Check your CNI plugin first! Basic plugins like `flannel` silently ignore `NetworkPolicy` objects unless paired with a policy-enforcing engine such as **Calico**, **Cilium**, or cloud VPC CNI.',
      dosAndDonts: {
        dos: [
          'Start production namespaces with a default-deny `Ingress` policy.',
          'Always whitelist DNS port `53` when applying egress restrictions.',
          'Verify enforcement with a throwaway `curl` / `nc` Pod test.',
        ],
        donts: [
          'Do not assume `NetworkPolicy` works if your CNI does not enforce it.',
          'Do not forget `namespaceSelector` when allowing traffic from another namespace (like Ingress).',
          'Do not block Prometheus scrape ports accidentally.',
        ],
      },
      miniQuiz: {
        question: 'After applying a default-deny **Egress** NetworkPolicy, all Pods suddenly fail to resolve `http://api-svc`. Why?',
        options: [
          'You forgot to allow egress traffic on port `53` to CoreDNS',
          'Secrets expired automatically',
          'The Service changed type to `NodePort`',
        ],
        answerIndex: 0,
        explanation: 'DNS lookups use UDP/TCP port `53`. Blocking all egress cuts off Pods from querying CoreDNS until port `53` is explicitly allowed.',
      },
    },
    {
      id: 'adv-03',
      slug: 'container-hardening',
      number: 27,
      title: 'Container Security & Hardening (`SecurityContext`)',
      summary: 'Lock down containers with non-root UIDs, read-only root filesystems, and Pod Security Admission.',
      durationMinutes: 11,
      xp: 190,
      objectives: [
        'Harden a Pod and container spec using `securityContext`.',
        'Explain why `readOnlyRootFilesystem: true` pairs with an `emptyDir` `/tmp` mount.',
        'Enforce baseline or restricted rules cluster-wide via Pod Security Admission labels.',
      ],
      plainEnglish: 'Think of a container like a delivery courier visiting your warehouse. You should never give them the **master building key** (`root`), let them **rearrange shelves permanently** (writable root filesystem), or carry **power tools** (Linux capabilities). Hand them a visitor badge (`runAsNonRoot`), a tiny clipboard (`/tmp` `emptyDir`), and nothing else.',
      keyTerms: ['security-context', 'volume', 'namespace'],
      sections: [
        {
          heading: 'Restricted-Grade Hardened Pod Snippet',
          body: 'This configuration passes Kubernetes’s strictest built-in **Pod Security Admission (`restricted`)** profile:',
          language: 'yaml',
          code: `spec:
  securityContext:
    runAsNonRoot: true
    runAsUser: 10001
    fsGroup: 10001
    seccompProfile:
      type: RuntimeDefault
  containers:
    - name: api
      image: ghcr.io/acme/api:1.2.0
      securityContext:
        allowPrivilegeEscalation: false
        readOnlyRootFilesystem: true
        capabilities:
          drop: ["ALL"]
      volumeMounts:
        - name: tmp
          mountPath: /tmp
  volumes:
    - name: tmp
      emptyDir: {}`,
          breakdown: [
            { token: 'runAsNonRoot: true', desc: 'Refuses to start if the container image tries to run as UID `0` (root).' },
            { token: 'seccompProfile: RuntimeDefault', desc: 'Blocks dangerous Linux system calls via the default kernel syscall filter.' },
            { token: 'allowPrivilegeEscalation: false', desc: 'Prevents child processes (like `sudo` binaries) from gaining extra privileges.' },
            { token: 'readOnlyRootFilesystem: true', desc: 'Prevents attackers from writing malware or editing app code on disk.' },
            { token: 'capabilities.drop: ["ALL"]', desc: 'Strips all unnecessary Linux root capabilities.' },
            { token: 'emptyDir at /tmp', desc: 'Gives well-behaved apps a clean writable scratch directory without exposing the rest of disk.' },
          ],
        },
      ],
      proTip: 'Label new namespaces with `pod-security.kubernetes.io/warn=restricted` first to preview violations safely in `kubectl apply` output before switching to `enforce=restricted`.',
      dosAndDonts: {
        dos: [
          'Build images running as a non-root numeric UID (`USER 10001`).',
          'Scan container images automatically in CI with tools like Trivy.',
          'Listen on unprivileged ports (`> 1024`, like `8080`) instead of port `80`.',
        ],
        donts: [
          'Do not set `privileged: true` on application workloads.',
          'Do not mount `/var/run/docker.sock` inside ordinary Pods.',
          'Do not disable `seccompProfile` without a documented kernel requirement.',
        ],
      },
      miniQuiz: {
        question: 'Your app crashes after enabling `readOnlyRootFilesystem: true` because it tries to write temp files to `/tmp`. What is the cleanest fix?',
        options: [
          'Mount an `emptyDir` volume at `/tmp`',
          'Set `privileged: true`',
          'Remove `readOnlyRootFilesystem` completely',
        ],
        answerIndex: 0,
        explanation: 'An `emptyDir` volume mounted at `/tmp` keeps the rest of the root filesystem locked read-only while letting temp files work cleanly.',
      },
    },
    {
      id: 'adv-04',
      slug: 'scheduling-taints-affinity',
      number: 28,
      title: 'Advanced Scheduling: Taints, Tolerations & Affinity',
      summary: 'Pin workloads to specialized hardware and spread replicas across failure domains.',
      durationMinutes: 11,
      xp: 180,
      objectives: [
        'Use **taints & tolerations** to reserve GPU or high-RAM nodes exclusively.',
        'Spread replicas across nodes/zones using **pod anti-affinity** or **topologySpreadConstraints**.',
        'Explain why a toleration *allows* scheduling without *guaranteeing* placement.',
      ],
      plainEnglish: 'A **taint** is a "VIP / GPU Only" sign on a table—ordinary diners keep walking past. A **toleration** is a special pass saying "I *may* sit there," though the guest might still choose a normal seat. **Affinity** is the magnet saying "Actually, seat me **strictly at** the GPU table"—and **anti-affinity** says "Never seat two of my twins at the same table so one spilled drink doesn’t soak both!"',
      keyTerms: ['taint-toleration', 'affinity', 'scheduler', 'node'],
      sections: [
        {
          heading: 'Spreading Replicas Across Nodes & Tolerating GPUs',
          body: 'Combine `tolerations` (permission) with `nodeAffinity` (attraction) or `topologySpreadConstraints` (resilience):',
          language: 'yaml',
          code: `tolerations:
  - key: "gpu"
    operator: "Equal"
    value: "true"
    effect: "NoSchedule"
topologySpreadConstraints:
  - maxSkew: 1
    topologyKey: kubernetes.io/hostname
    whenUnsatisfiable: DoNotSchedule
    labelSelector:
      matchLabels:
        app: web-app`,
          breakdown: [
            { token: 'tolerations.effect: NoSchedule', desc: 'Allows this Pod onto nodes tainted with `gpu=true:NoSchedule`.' },
            { token: 'maxSkew: 1', desc: 'Ensures replica counts never differ by more than 1 across nodes.' },
            { token: 'topologyKey: .../hostname', desc: 'Spreads Pods evenly across distinct worker nodes (use `topology.kubernetes.io/zone` for AZs!).' },
            { token: 'whenUnsatisfiable: DoNotSchedule', desc: 'Hard rule keeping availability guaranteed (use `ScheduleAnyway` for a soft preference).' },
          ],
        },
      ],
      proTip: 'In modern Kubernetes, prefer **`topologySpreadConstraints`** over complex `podAntiAffinity` rules—it distributes large replica counts evenly across zones without accidentally blocking a 4th replica on a 3-zone cluster.',
      dosAndDonts: {
        dos: [
          'Spread critical stateless APIs across multiple availability zones.',
          'Pair a `taint` with `nodeSelector` or `nodeAffinity` if Pods *must* land on GPU nodes.',
          'Remember `NoExecute` evicts *already running* Pods that lack the toleration.',
        ],
        donts: [
          'Do not assume a `toleration` forces a Pod onto a tainted node—it only allows it.',
          'Do not create impossible hard `DoNotSchedule` constraints on tiny single-node dev clusters.',
        ],
      },
      miniQuiz: {
        question: 'If you taint Node A with `gpu=true:NoSchedule` and add a matching `toleration` to your Pod, could the Pod still land on Node B (non-GPU)?',
        options: [
          'Yes—tolerations only *permit* scheduling, they do not *force* it',
          'No—tolerations strictly pin Pods to Node A',
          'Only if Node A is completely full',
        ],
        answerIndex: 0,
        explanation: 'Combine a toleration with `nodeSelector` or `nodeAffinity` when you want Pods strictly attracted to the dedicated node pool.',
      },
    },
    {
      id: 'adv-05',
      slug: 'disruption-budgets-upgrades',
      number: 29,
      title: 'Zero-Downtime Node Drains & PodDisruptionBudgets',
      summary: 'Upgrade cluster nodes confidently without taking customer traffic offline.',
      durationMinutes: 9,
      xp: 170,
      objectives: [
        'Explain the difference between voluntary and involuntary disruptions.',
        'Protect replicas during upgrades with a `PodDisruptionBudget` (`PDB`).',
        'Execute the safe `cordon` → `drain` → upgrade → `uncordon` workflow.',
      ],
      plainEnglish: 'When city engineers repave a busy bridge, they never close **all four lanes at once**—they keep at least two lanes open while working on the others. A **PodDisruptionBudget (PDB)** writes that exact promise into Kubernetes so automated node upgrades and `kubectl drain` wait politely until replacement Pods are healthy.',
      keyTerms: ['pdb', 'node', 'deployment'],
      sections: [
        {
          heading: 'Adding a `PodDisruptionBudget` (`pdb.yaml`)',
          body: 'Use `minAvailable` or `maxUnavailable` (never both!) matching your Deployment’s Pod labels:',
          language: 'yaml',
          code: `apiVersion: policy/v1
kind: PodDisruptionBudget
metadata:
  name: api-pdb
spec:
  minAvailable: 2
  selector:
    matchLabels:
      app: api`,
          breakdown: [
            { token: 'apiVersion: policy/v1', desc: 'Stable API group for PodDisruptionBudgets.' },
            { token: 'minAvailable: 2', desc: 'Guarantees at least 2 matching healthy Pods remain online during drains.' },
            { token: 'selector.matchLabels', desc: 'Must match your Deployment’s Pod labels accurately.' },
          ],
        },
        {
          heading: 'Draining a Node Safely for Maintenance',
          body: 'Follow this 3-step sequence for predictable patching:',
          language: 'bash',
          code: `kubectl cordon worker-2
kubectl drain worker-2 --ignore-daemonsets --delete-emptydir-data
kubectl uncordon worker-2`,
          breakdown: [
            { token: 'cordon worker-2', desc: 'Stops *new* Pods from scheduling onto `worker-2` immediately.' },
            { token: 'drain --ignore-daemonsets', desc: 'Gracefully evicts Pods while respecting PDBs and skipping node-tied DaemonSets.' },
            { token: 'uncordon worker-2', desc: 'Returns `worker-2` to service once OS patching finishes.' },
          ],
        },
      ],
      proTip: 'Watch out for the classic trap: setting **`minAvailable: 1`** on a **`replicas: 1`** Deployment permanently blocks `kubectl drain`! Always run at least `2` replicas before requiring `minAvailable: 1`.',
      dosAndDonts: {
        dos: [
          'Add PDBs to every multi-replica production Deployment and StatefulSet.',
          'Check `kubectl get pdb` to verify `ALLOWED DISRUPTIONS` is `>= 1`.',
          'Test node drains periodically in staging before cluster upgrades.',
        ],
        donts: [
          'Do not set `minAvailable: 100%` or `maxUnavailable: 0` unless you want drains stuck forever.',
          'Do not delete Pods directly with `--force` during routine maintenance.',
        ],
      },
      miniQuiz: {
        question: 'A Deployment has `replicas: 3` and a PDB with `minAvailable: 2`. How many Pods may `kubectl drain` evict simultaneously?',
        options: ['1 Pod at a time', 'All 3 Pods at once', '0 Pods (blocked forever)'],
        answerIndex: 0,
        explanation: 'Evicting 1 Pod leaves 2 healthy replicas running, honoring `minAvailable: 2`. It waits for a replacement before evicting another.',
      },
    },
    {
      id: 'adv-06',
      slug: 'helm-packaging',
      number: 30,
      title: 'Helm: Packaging & Templating Apps Cleanly',
      summary: 'Bundle dozens of YAML files into one reusable, versioned Chart.',
      durationMinutes: 11,
      xp: 180,
      objectives: [
        'Explain the structure of a Helm **Chart**, **values file**, and **release**.',
        'Install, preview (`--dry-run` / `template`), upgrade, and roll back a Helm release.',
        'Compare when to use Helm vs. Kustomize.',
      ],
      plainEnglish: 'Imagine sending a flat-pack desk to 10 offices around the world. You do not rewrite 20 instruction sheets for every color and desk size! You ship **one master blueprint** (a **Helm Chart**) with a tiny customization card (`values.yaml`: `color: walnut`, `replicas: 5`). Helm merges them cleanly and remembers every past version for one-command rollback.',
      keyTerms: ['helm', 'manifest', 'deployment'],
      sections: [
        {
          heading: 'Essential Helm Workflow Commands',
          body: 'Preview rendered YAML locally before applying any upgrade to production:',
          language: 'bash',
          code: `helm template my-api ./charts/api -f values-prod.yaml
helm upgrade --install my-api ./charts/api -n prod --create-namespace -f values-prod.yaml
helm list -n prod
helm rollback my-api 1 -n prod`,
          breakdown: [
            { token: 'helm template', desc: 'Renders the final pure Kubernetes YAML locally so you can inspect every line safely.' },
            { token: 'upgrade --install', desc: 'Idempotent deploy: installs if missing, upgrades cleanly if the release already exists.' },
            { token: '--create-namespace', desc: 'Creates the target namespace automatically on first install.' },
            { token: 'helm rollback my-api 1', desc: 'Reverts the release back to revision `1` cleanly.' },
          ],
          table: {
            headers: ['Tool', 'Approach', 'Shines Best When'],
            rows: [
              ['**Helm**', 'Go templates + `values.yaml` + release history', 'Sharing reusable apps & installing third-party stacks (Prometheus, cert-manager)'],
              ['**Kustomize**', 'Template-free YAML overlays (`base/` + `overlays/prod/`)', 'Light environment tweaks on your own team’s manifests'],
            ],
          },
        },
      ],
      proTip: 'Always pin explicit **`--version`** numbers when installing third-party Helm charts in CI/CD so an unexpected major chart upgrade never breaks production overnight.',
      dosAndDonts: {
        dos: [
          'Run `helm diff` or `helm template` in pull requests before deploying.',
          'Commit environment-specific `values-*.yaml` files to Git.',
          'Check `helm status` and `helm history` when troubleshooting failed releases.',
        ],
        donts: [
          'Do not over-template tiny 2-file apps where plain YAML or Kustomize stays simpler.',
          'Do not store plaintext Secrets inside committed `values-prod.yaml`.',
          'Do not skip `--version` pinning on third-party charts.',
        ],
      },
      miniQuiz: {
        question: 'Which Helm command shows the **exact rendered Kubernetes YAML** on your screen without touching the cluster?',
        options: ['`helm template`', '`helm rollback`', '`helm list`'],
        answerIndex: 0,
        explanation: '`helm template` renders all templates with your values file locally so you can inspect or pipe into linters.',
      },
    },
    {
      id: 'adv-07',
      slug: 'gitops-argo-flux',
      number: 31,
      title: 'GitOps: Self-Syncing Clusters from Git',
      summary: 'Turn pull requests into your single safe deployment button with automatic drift healing.',
      durationMinutes: 10,
      xp: 180,
      objectives: [
        'Explain the core difference between **push-based CI** and **pull-based GitOps**.',
        'Describe how Argo CD or Flux continuously detects and heals cluster drift.',
        'Organize separate app code repos and cluster manifest repos cleanly.',
      ],
      plainEnglish: 'Traditional CI/CD hands your cluster’s master key to a build server that **pushes** commands inside. **GitOps** flips the script: a trusted agent living *inside* your cluster **pulls** the desired blueprint from Git every couple of minutes—like a self-playing piano reading fresh sheet music. If someone tweaks a knob manually in production, the agent spots the mismatch and smoothly plays it back into tune.',
      keyTerms: ['gitops', 'declarative', 'helm', 'rbac'],
      sections: [
        {
          heading: 'An Argo CD `Application` Blueprint',
          body: 'Point an Application at a Git folder and enable automated drift correction:',
          language: 'yaml',
          code: `apiVersion: argoproj.io/v1alpha1
kind: Application
metadata:
  name: web-prod
  namespace: argocd
spec:
  project: default
  source:
    repoURL: https://github.com/acme/k8s-infra.git
    targetRevision: main
    path: apps/web/overlays/prod
  destination:
    server: https://kubernetes.default.svc
    namespace: prod
  syncPolicy:
    automated:
      prune: true
      selfHeal: true`,
          breakdown: [
            { token: 'kind: Application', desc: 'A Custom Resource added by Argo CD representing one synced app stack.' },
            { token: 'source.path', desc: 'Exact directory inside your Git repo holding YAML, Kustomize, or Helm files.' },
            { token: 'prune: true', desc: 'Deletes cluster objects automatically when their YAML file is removed from Git.' },
            { token: 'selfHeal: true', desc: 'Reverts any manual `kubectl edit` / `scale` drift back to what Git declares.' },
          ],
        },
      ],
      proTip: 'Never give humans write `kubectl apply` access to production once GitOps is running—keep human access **read-only** and let every change flow through audited pull requests!',
      dosAndDonts: {
        dos: [
          'Keep your GitOps config repo protected with branch rules and PR reviews.',
          'Pin image tags (no `:latest`) so Git history truly reflects what is running.',
          'Rollback releases via `git revert`, not emergency `kubectl edit`.',
        ],
        donts: [
          'Do not commit unencrypted Secrets to your GitOps repo.',
          'Do not enable `prune: true` blindly on stateful database namespaces without double-checking.',
        ],
      },
      miniQuiz: {
        question: 'With GitOps `selfHeal: true`, what happens if an engineer runs `kubectl scale deploy/web --replicas=10` manually while Git says `replicas: 3`?',
        options: [
          'The GitOps controller detects drift and scales it back to `3`',
          'Git automatically edits `main` to `10`',
          'The cluster shuts down',
        ],
        answerIndex: 0,
        explanation: 'Git is the single source of truth—the pull-based controller reconciles manual drift back to the Git state automatically.',
      },
    },
    {
      id: 'adv-08',
      slug: 'crds-operators-observability',
      number: 32,
      title: 'CRDs, Operators & Production Observability',
      summary: 'Extend Kubernetes with custom APIs and monitor logs, metrics, and traces.',
      durationMinutes: 12,
      xp: 200,
      objectives: [
        'Explain how a **CRD** and an **Operator** work together to automate complex apps.',
        'Outline the **3 pillars of observability** (Metrics, Logs, Traces) in Kubernetes.',
        'Inspect custom resources installed in any cluster with `kubectl api-resources`.',
      ],
      plainEnglish: 'Out of the box, Kubernetes knows nouns like `Pod`, `Service`, and `Deployment`. A **CRD** teaches Kubernetes a brand-new noun (like `Certificate` or `PostgresCluster`). An **Operator** is the tireless specialist robot watching those new objects 24/7—automatically rotating TLS certs, taking nightly database snapshots, and promoting a backup database if the primary crashes.',
      keyTerms: ['crd-operator', 'controller-manager', 'daemonset', 'api-server'],
      sections: [
        {
          heading: 'The 3 Pillars of Kubernetes Observability',
          body: 'Combine signals so you catch slowdowns before users ever notice:',
          table: {
            headers: ['Pillar', 'Answers', 'Common Open-Source Stack'],
            rows: [
              ['**Metrics**', '"How much CPU, RAM, latency, or 5xx errors?"', 'Prometheus + Grafana'],
              ['**Logs**', '"What exact error line did Pod X print?"', 'Fluent Bit (`DaemonSet`) + Loki / OpenSearch'],
              ['**Traces**', '"Which microservice hop caused the 2s delay?"', 'OpenTelemetry + Tempo / Jaeger'],
            ],
          },
        },
        {
          heading: 'Exploring Installed CRDs & Custom Objects',
          body: 'See every extension teaching your cluster new tricks right now:',
          language: 'bash',
          code: `kubectl get crds
kubectl api-resources --verbs=list --namespaced -o name
kubectl get events -A --field-selector type=Warning`,
          breakdown: [
            { token: 'get crds', desc: 'Lists every CustomResourceDefinition registered on `kube-apiserver`.' },
            { token: 'api-resources', desc: 'Prints all built-in *and* custom resource types available for `kubectl`.' },
            { token: '--field-selector type=Warning', desc: 'Filters cluster-wide events down strictly to actionable warnings and failures.' },
          ],
          callout: {
            type: 'tip',
            title: 'Almost at the finish line!',
            text: 'Four more deep-dive lessons ahead: **Service Meshes & mTLS**, **Admission Controllers**, **`etcd` Backups & Upgrades**, and **Kubernetes FinOps**.',
          },
        },
      ],
      proTip: 'Before writing your own custom Operator from scratch, always check **OperatorHub.io** or Helm—mature community Operators already exist for Postgres, cert-manager, Prometheus, Redis, and Kafka.',
      dosAndDonts: {
        dos: [
          'Alert on **user-facing symptoms** (error rate, p99 latency) rather than noisy single-Pod CPU blips.',
          'Correlate logs, metrics, and traces with a shared `trace_id`.',
          'Keep Operator CRDs versioned cleanly when upgrading cluster Kubernetes versions.',
        ],
        donts: [
          'Do not skip monitoring `etcd` latency and certificate expiration dates.',
          'Do not store logs only inside Pod local disks—they vanish when Pods get replaced.',
        ],
      },
      miniQuiz: {
        question: 'Which pair extends Kubernetes by adding a **new YAML `kind`** and running an automated loop to manage it?',
        options: ['CRD + Operator', 'ConfigMap + Secret', 'NodePort + ClusterIP'],
        answerIndex: 0,
        explanation: 'The **CRD** defines the custom API schema (`kind`), and the **Operator** runs the reconciliation controller loop watching those objects.',
      },
    },
    {
      id: 'adv-09',
      slug: 'service-mesh-and-mtls',
      number: 33,
      title: 'Service Meshes & Mutual TLS (mTLS)',
      summary: 'Add automatic Pod-to-Pod encryption, smart retries, and observability with zero app changes.',
      durationMinutes: 11,
      xp: 190,
      objectives: [
        'Explain what problems a **service mesh** (Istio, Linkerd, Cilium) solves.',
        'Describe **mutual TLS (mTLS)** in plain English compared to regular HTTPS.',
        'Decide honestly when your team actually needs a mesh—and when it is overkill.',
      ],
      plainEnglish: 'Imagine a bustling office where employees pass plain paper notes (`HTTP`) down the hallway—anyone listening can read them. A **service mesh** gives every employee an armored walkie-talkie with **two-way ID checks** (**mTLS**): both sender *and* receiver prove who they are before speaking, while automatically retrying dropped words and recording call timings.',
      keyTerms: ['service-mesh', 'mtls', 'networkpolicy', 'pod', 'service'],
      sections: [
        {
          heading: 'Regular TLS vs. Mutual TLS (mTLS)',
          body: 'Understanding the difference explains why regulated industries love service meshes:',
          table: {
            headers: ['Property', 'Standard HTTPS (TLS)', 'Mutual TLS (mTLS)'],
            rows: [
              ['Server proves identity?', '**Yes** (certificate)', '**Yes** (auto-rotated short-lived cert)'],
              ['Client proves identity?', 'No (usually API keys/tokens)', '**Yes** (cryptographic ServiceAccount identity)'],
              ['Traffic encrypted?', 'Yes', 'Yes, between every Pod automatically'],
            ],
          },
        },
        {
          heading: 'Enabling Strict mTLS (Example Istio Policy)',
          body: 'Reject unencrypted plaintext Pod traffic inside the `prod` namespace automatically:',
          language: 'yaml',
          code: `apiVersion: security.istio.io/v1beta1
kind: PeerAuthentication
metadata:
  name: default-strict
  namespace: prod
spec:
  mtls:
    mode: STRICT`,
          breakdown: [
            { token: 'kind: PeerAuthentication', desc: 'Mesh policy defining how services authenticate each other.' },
            { token: 'namespace: prod', desc: 'Applies strictly to every meshed workload inside `prod`.' },
            { token: 'mode: STRICT', desc: 'Drops unencrypted plaintext requests—only valid mTLS traffic succeeds.' },
          ],
        },
      ],
      proTip: 'Do **not** install a service mesh on day one! Start with clean `NetworkPolicy`, good probes, and OpenTelemetry. Add a lightweight mesh (like **Linkerd** or **Cilium** ambient mode) only when compliance mandates mTLS or microservice traffic grows complex.',
      dosAndDonts: {
        dos: [
          'Evaluate sidecar-less options (Cilium/Istio Ambient) to cut memory overhead.',
          'Roll out `PERMISSIVE` mode before switching straight to `STRICT` mTLS.',
          'Monitor proxy CPU/RAM latency added per request hop.',
        ],
        donts: [
          'Do not adopt a heavy mesh for 3 tiny microservices unless you strictly need mTLS.',
          'Do not ignore mesh upgrade cycles and certificate CA expiration.',
        ],
      },
      miniQuiz: {
        question: 'What does the **"mutual"** in mutual TLS (**mTLS**) guarantee?',
        options: [
          'Both the **client** and the **server** verify each other’s cryptographic certificates',
          'Traffic is routed through two clouds simultaneously',
          'No DNS lookups are required',
        ],
        answerIndex: 0,
        explanation: 'Standard TLS verifies only the server; **mTLS** verifies both sides so impersonated Pods cannot talk to sensitive services.',
      },
    },
    {
      id: 'adv-10',
      slug: 'admission-controllers-opa',
      number: 34,
      title: 'Admission Controllers & Policy as Code',
      summary: 'Block insecure YAML automatically before it ever enters `etcd`.',
      durationMinutes: 11,
      xp: 190,
      objectives: [
        'Trace where **Mutating** and **Validating** admission controllers sit in the API pipeline.',
        'Enforce guardrails ("no `:latest` tags", "must set requests") using **Kyverno** or **OPA Gatekeeper**.',
        'Roll out new policies safely in `Audit` mode before flipping to `Enforce`.',
      ],
      plainEnglish: 'Think of **Admission Controllers** as the security gate right outside `etcd`. First a **Mutating** guard checks your bag and stamps any missing default label (`env: prod`). Next a **Validating** guard checks the strict rulebook: "Sorry, you used `:latest` and have no memory limit—denied!" Bad YAML never touches your cluster.',
      keyTerms: ['admission-controller', 'api-server', 'etcd', 'rbac', 'security-context'],
      sections: [
        {
          heading: 'Blocking `:latest` Images with a Kyverno Policy',
          body: 'Write cluster guardrails in plain YAML without learning a new programming language:',
          language: 'yaml',
          code: `apiVersion: kyverno.io/v1
kind: ClusterPolicy
metadata:
  name: disallow-latest-tag
spec:
  validationFailureAction: Audit
  rules:
    - name: require-pinned-tag
      match:
        any:
          - resources:
              kinds: ["Pod"]
      validate:
        message: "Using ':latest' image tag is not allowed."
        pattern:
          spec:
            containers:
              - image: "!*:latest"`,
          breakdown: [
            { token: 'validationFailureAction: Audit', desc: 'Logs violations safely without breaking deploys—flip to `Enforce` once teams are ready.' },
            { token: 'match.resources.kinds', desc: 'Inspects Pods (and auto-generated rules cover Deployments, StatefulSets, Jobs too!).' },
            { token: 'image: "!*:latest"', desc: 'Rejects any container image ending in `:latest`.' },
          ],
        },
      ],
      proTip: 'For simple checks, Kubernetes 1.30+ now includes **ValidatingAdmissionPolicy** powered by CEL expressions natively inside `kube-apiserver`—no extra webhook servers needed!',
      dosAndDonts: {
        dos: [
          'Always start new cluster policies in **`Audit`** mode to catch surprises safely.',
          'Exempt critical namespaces like `kube-system` carefully where needed.',
          'Return clear, friendly error messages telling developers *how* to fix the violation.',
        ],
        donts: [
          'Do not set `failurePolicy: Fail` blindly on non-critical webhooks—an outage can block *all* deploys.',
          'Do not enforce 40 policies overnight without communicating with app teams.',
        ],
      },
      miniQuiz: {
        question: 'Which admission mode lets you **preview** which existing workloads violate a new policy without blocking deployments?',
        options: ['`Audit` mode', '`Enforce` mode', '`Delete` mode'],
        answerIndex: 0,
        explanation: 'Starting in `Audit` mode records policy reports safely so teams can remediate before switching to `Enforce`.',
      },
    },
    {
      id: 'adv-11',
      slug: 'cluster-upgrades-etcd-backup',
      number: 35,
      title: '`etcd` Backups, Disaster Recovery & Cluster Upgrades',
      summary: 'Snapshot your cluster brain safely and upgrade Kubernetes versions with zero panic.',
      durationMinutes: 12,
      xp: 200,
      objectives: [
        'Take and verify an `etcd` snapshot using `etcdctl`.',
        'Follow Kubernetes’s **version skew** rule (upgrade one minor version at a time!).',
        'Sequence upgrades cleanly: Backup → Control Plane → `cordon`/`drain` Workers → Verify.',
      ],
      plainEnglish: 'Backing up **`etcd`** is like backing up the **save file** of a massive city-builder game right before installing an expansion pack. If the upgrade hits a glitch, you simply load the snapshot and every building, road, and policy comes right back instantly.',
      keyTerms: ['etcdctl', 'etcd', 'control-plane', 'node', 'pdb'],
      sections: [
        {
          heading: 'Saving & Inspecting an `etcd` Snapshot',
          body: 'Automate this on a schedule and ship encrypted snapshots **off-cluster** (S3/object storage):',
          language: 'bash',
          code: `ETCDCTL_API=3 etcdctl snapshot save /backup/etcd.db \\
  --endpoints=https://127.0.0.1:2379 \\
  --cacert=/etc/kubernetes/pki/etcd/ca.crt \\
  --cert=/etc/kubernetes/pki/etcd/server.crt \\
  --key=/etc/kubernetes/pki/etcd/server.key
ETCDCTL_API=3 etcdctl snapshot status /backup/etcd.db --write-out=table`,
          breakdown: [
            { token: 'ETCDCTL_API=3', desc: 'Ensures `etcdctl` uses the v3 API required by modern Kubernetes.' },
            { token: 'snapshot save', desc: 'Writes a consistent point-in-time binary backup of all cluster state.' },
            { token: '--cacert / --cert / --key', desc: 'Mutual TLS credentials authenticating you safely to `etcd`.' },
            { token: 'snapshot status', desc: 'Verifies integrity, revision number, key count, and hash of your backup.' },
          ],
          callout: {
            type: 'warning',
            title: 'Never skip minor versions!',
            text: 'Upgrade **one minor version at a time** (e.g., `1.29 → 1.30 → 1.31`). Skipping straight from `1.29` to `1.31` violates the Kubernetes version skew policy and can break API compatibility.',
          },
        },
      ],
      proTip: 'An untested backup is just a **wish**! Practice restoring an `etcd` snapshot into a temporary staging cluster at least twice a year so muscle memory is ready during a real incident.',
      dosAndDonts: {
        dos: [
          'Always snapshot `etcd` **before** every control-plane upgrade.',
          'Check deprecated API versions (`kubent` / `pluto`) before bumping minor versions.',
          'Store encrypted backups outside the cluster’s own failure zone.',
        ],
        donts: [
          'Do not skip minor versions (`1.29 → 1.31`).',
          'Do not upgrade worker nodes *before* upgrading the control plane.',
          'Do not forget that `etcd` backups do **not** back up your PersistentVolume disk files—back those up separately (e.g., Velero)!',
        ],
      },
      miniQuiz: {
        question: 'When upgrading a Kubernetes cluster from **`v1.29`**, what is the safest next target version?',
        options: ['`v1.30` (one minor version at a time)', '`v1.32` (skip straight ahead)', 'Downgrade to `v1.28` first'],
        answerIndex: 0,
        explanation: 'Always step one minor version at a time (`1.29 → 1.30 → 1.31`) to respect the supported component version skew policy.',
      },
    },
    {
      id: 'adv-12',
      slug: 'finops-and-rightsizing',
      number: 36,
      title: 'Kubernetes FinOps: Rightsizing & Cost Optimization',
      summary: 'Stop paying for idle RAM and CPU by measuring real usage and scaling smartly.',
      durationMinutes: 10,
      xp: 200,
      objectives: [
        'Spot over-provisioned containers where `requests` dwarf real `kubectl top` usage.',
        'Explain when to pair **HPA** (horizontal), **VPA** (vertical), and **Cluster Autoscaler/Karpenter**.',
        'Cut compute bills up to 60% safely using Spot/Preemptible node pools for fault-tolerant workers.',
      ],
      plainEnglish: 'Imagine renting a **50-seat tour bus** every morning just to drive 4 commuters to work. That is what happens when teams blindly copy `requests.memory: 4Gi` into 30 microservices that only use `180Mi`! **Kubernetes FinOps** is checking who actually rides the bus, picking the right van size (**rightsizing**), and using discounted standby seats (**Spot nodes**) for flexible errands.',
      keyTerms: ['vpa', 'karpenter', 'requests-limits', 'hpa', 'taint-toleration'],
      sections: [
        {
          heading: 'Finding Top Wasted Capacity Quickly',
          body: 'Compare actual usage via `kubectl top` against your reserved requests to spot low-hanging savings:',
          language: 'bash',
          code: `kubectl top pods -A --sort-by=memory | head -n 15
kubectl top nodes
kubectl describe node worker-1 | grep -A 6 "Allocated resources"`,
          breakdown: [
            { token: 'top pods -A --sort-by=memory', desc: 'Ranks your heaviest memory consumers across every namespace.' },
            { token: 'top nodes', desc: 'Reveals real node CPU/RAM utilization (often surprisingly under 20%!).' },
            { token: 'grep -A 6 "Allocated resources"', desc: 'Shows how much of the node is *reserved* by requests versus actually *used*.' },
          ],
          table: {
            headers: ['Scaling Tool', 'What It Changes', 'Best Fit'],
            rows: [
              ['**HPA**', 'Number of Pod replicas (horizontal)', 'Stateless HTTP APIs & bursty queues'],
              ['**VPA**', 'Per-Pod CPU/RAM requests (vertical)', 'Recommending right-sized requests safely'],
              ['**Karpenter / CA**', 'Number & size of worker nodes', 'Auto-packing nodes tightly & shrinking idle servers'],
            ],
          },
        },
      ],
      proTip: 'Run **VPA** in `updateMode: "Off"` (recommendation-only) first! It silently watches real load for a week and prints exact optimal CPU/RAM numbers without restarting a single Pod.',
      dosAndDonts: {
        dos: [
          'Tag namespaces and Pods with `team` / `cost-center` labels for clean cost showback (OpenCost/Kubecost).',
          'Schedule stateless batch workers onto **Spot / Preemptible** nodes using taints + tolerations.',
          'Review `Allocated resources` vs `kubectl top` monthly to reclaim zombie requests.',
        ],
        donts: [
          'Do not put single-instance databases on Spot nodes that can vanish with 30 seconds notice.',
          'Do not run both **HPA and VPA on CPU** for the same Deployment—they fight each other!',
        ],
      },
      miniQuiz: {
        question: 'Which VPA setting gives you **rightsizing recommendations** safely without restarting any running Pods?',
        options: ['`updateMode: "Off"`', '`updateMode: "Auto"`', '`replicas: 0`'],
        answerIndex: 0,
        explanation: 'Setting `updateMode: "Off"` collects utilization metrics and publishes recommended `requests` in status with zero disruption.',
      },
    },
  ],
  commonMistakes: [
    {
      title: 'Over-granting `cluster-admin` RBAC permissions',
      symptom: 'Every microservice runs with full keys to read Secrets and delete nodes cluster-wide.',
      fix: 'Create dedicated minimal `ServiceAccounts`, use namespace-scoped `Roles`, and disable `automountServiceAccountToken` when unused.',
    },
    {
      title: 'Blocking CoreDNS port `53` in egress NetworkPolicies',
      symptom: 'Pods can reach raw IP addresses, yet every Service hostname lookup times out.',
      fix: 'Always include an egress allow rule for UDP/TCP port `53` targeting `kube-system` DNS Pods.',
    },
    {
      title: 'Setting `minAvailable: 1` on a single-replica Deployment PDB',
      symptom: '`kubectl drain` hangs indefinitely during cluster upgrades.',
      fix: 'Run at least `2` replicas before setting `minAvailable: 1`, or allow `maxUnavailable: 1`.',
    },
    {
      title: 'Forgetting `emptyDir` `/tmp` with `readOnlyRootFilesystem: true`',
      symptom: 'Hardened containers crash immediately trying to write temporary cache or PID files.',
      fix: 'Keep the root filesystem read-only and mount a tiny `emptyDir` volume at `/tmp`.',
    },
  ],
  interviewPrep: [
    {
      q: 'How does Kubernetes enforce zero-trust Pod-to-Pod networking?',
      a: 'By default Kubernetes networking is flat and open. Apply default-deny `NetworkPolicy` resources (enforced by a compatible CNI like Calico or Cilium) and explicitly whitelist required ingress/egress flows plus port `53` for CoreDNS.',
    },
    {
      q: 'What is the difference between a `Taint` + `Toleration` and `Node Affinity`?',
      a: 'Taints repel Pods from specialized nodes unless they carry a matching toleration. Node Affinity actively attracts Pods to matching node labels. Together they guarantee dedicated hardware isolation.',
    },
    {
      q: 'Why do teams prefer pull-based GitOps (Argo CD / Flux) over push-based CI scripts?',
      a: 'Cluster credentials stay inside the cluster instead of living inside external CI systems. The GitOps agent continuously detects manual drift, enforces audited PR approvals, and simplifies rollbacks via `git revert`.',
    },
    {
      q: 'What is the difference between a CRD and an Operator?',
      a: 'A CRD extends the Kubernetes API server with a new resource type (`kind`). An Operator is a custom controller watching those custom resources and automating domain tasks like backups, scaling, and failover.',
    },
  ],
};
