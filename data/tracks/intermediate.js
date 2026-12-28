'use strict';

module.exports = {
  id: 'intermediate',
  title: 'Intermediate Operations',
  level: 'Intermediate',
  tagline: 'Build resilient, configurable, stateful, and internet-facing applications.',
  description: 'Master ConfigMaps, Secrets, Ingress routing, health probes, CPU/RAM requests & limits, persistent storage, StatefulSets, DaemonSets, Jobs, and HPA autoscaling.',
  color: '#3b82f6',
  icon: 'layers',
  lessons: [
    {
      id: 'int-01',
      slug: 'configmaps-and-secrets',
      number: 13,
      title: 'ConfigMaps & Secrets: Separate Config from Code',
      summary: 'Reuse one container image across dev, staging, and prod safely.',
      durationMinutes: 11,
      xp: 160,
      objectives: [
        'Inject non-sensitive settings from a `ConfigMap` via env vars or mounted files.',
        'Explain why Kubernetes `Secret` objects are base64-encoded—not encrypted by default.',
        'Avoid accidental Secret leaks in Git repositories and logs.',
      ],
      plainEnglish: 'Imagine buying a universal coffee maker. The machine itself (your **container image**) stays identical everywhere. What changes per house is the **settings dial** (`ConfigMap`: light roast, 8 AM timer) and the **door passcode** (`Secret`: locked away carefully). Separating settings from code means you build once and run anywhere.',
      keyTerms: ['configmap', 'secret', 'volume', 'etcd'],
      sections: [
        {
          heading: 'Mounting a `ConfigMap` and a `Secret` in a Deployment',
          body: 'Use `envFrom` to load keys cleanly as environment variables without typing repetitive blocks:',
          language: 'yaml',
          code: `apiVersion: v1
kind: ConfigMap
metadata:
  name: api-settings
data:
  LOG_LEVEL: "info"
  PORT: "8080"
---
envFrom:
  - configMapRef:
      name: api-settings
  - secretRef:
      name: api-secrets`,
          breakdown: [
            { token: 'kind: ConfigMap', desc: 'Stores plain-text key-value configuration or full config files.' },
            { token: 'data.LOG_LEVEL', desc: 'Always quote values that could parse as numbers or booleans (`"8080"`, `"true"`).' },
            { token: 'envFrom', desc: 'Injects every key from the referenced ConfigMap or Secret as an environment variable.' },
            { token: 'secretRef', desc: 'Pulls sensitive values (API tokens, DB passwords) from the named `Secret`.' },
          ],
          callout: {
            type: 'warning',
            title: 'Base64 is NOT encryption!',
            text: 'Anyone with read access to a `Secret` can decode it in one command (`base64 -d`). Always enable `etcd` encryption at rest, restrict RBAC, and consider tools like External Secrets Operator or Sealed Secrets for Git.',
          },
        },
        {
          heading: 'Creating & Verifying Secrets Safely',
          body: 'Generate Secrets directly or via an external vault rather than committing plaintext credentials to Git:',
          language: 'bash',
          code: `kubectl create secret generic api-secrets --from-literal=API_KEY=demo-token-123
kubectl get secret api-secrets -o jsonpath="{.data.API_KEY}" | base64 -d
kubectl rollout restart deploy/api`,
          breakdown: [
            { token: 'create secret generic', desc: 'Creates an opaque Secret object holding arbitrary key-value credentials.' },
            { token: '--from-literal=...', desc: 'Supplies the key/value inline (prefer reading from files in real CI pipelines to avoid shell history).' },
            { token: 'jsonpath + base64 -d', desc: 'Extracts and decodes a single key to verify it was stored properly.' },
            { token: 'rollout restart', desc: 'Restarts Pods smoothly because **env var** updates do not reload automatically until a container restarts.' },
          ],
        },
      ],
      proTip: 'ConfigMaps mounted as **files** (`volumeMounts`) update automatically inside the container within ~60 seconds, whereas ConfigMaps loaded as **environment variables** require a Pod restart.',
      dosAndDonts: {
        dos: [
          'Enable `etcd` encryption at rest on production clusters.',
          'Use `rollout restart` after updating ConfigMaps/Secrets injected as env vars.',
          'Use GitOps-safe secret workflows like Sealed Secrets, SOPS, or Vault.',
        ],
        donts: [
          'Do not commit raw `Secret` YAML files containing real passwords into Git.',
          'Do not assume base64 encoding protects Secrets from unauthorized RBAC readers.',
          'Do not bake environment-specific URLs directly into Dockerfiles.',
        ],
      },
      miniQuiz: {
        question: 'You update a value inside a `ConfigMap` that a running Deployment reads via `envFrom`. When does the running app see the new value?',
        options: [
          'Immediately without restarting',
          'Only after the Pod restarts (e.g. `kubectl rollout restart`)',
          'Never—ConfigMaps are immutable forever',
        ],
        answerIndex: 1,
        explanation: 'Linux process environment variables are frozen when a container starts, so a restart is needed to pick up updated env-based ConfigMaps.',
      },
    },
    {
      id: 'int-02',
      slug: 'ingress-routing',
      number: 14,
      title: 'Ingress: Smart HTTP Routing & TLS',
      summary: 'Expose dozens of services cleanly behind one public IP and domain rules.',
      durationMinutes: 11,
      xp: 160,
      objectives: [
        'Explain why `Ingress` requires an **Ingress Controller** running in the cluster.',
        'Route requests by hostname (`api.example.com`) and URL path (`/v1`).',
        'Terminate HTTPS TLS certificates cleanly at the Ingress edge.',
      ],
      plainEnglish: 'Imagine an office skyscraper with 40 companies inside. You do not build 40 separate front doors facing the highway (`LoadBalancer` Services). Instead, you build **one main lobby** with a smart receptionist (**Ingress Controller**). Visitors ask for "Floor 3 — Billing" (`/billing`) or "Acme Corp" (`acme.example.com`), and the receptionist sends them straight down the right hallway.',
      keyTerms: ['ingress', 'loadbalancer', 'service', 'clusterip'],
      sections: [
        {
          heading: 'An HTTP Host + Path Ingress Rule',
          body: 'An `Ingress` resource is just the rulebook; a controller such as **NGINX Ingress** or **Traefik** watches it and configures reverse-proxy rules automatically:',
          language: 'yaml',
          code: `apiVersion: networking.k8s.io/v1
kind: Ingress
metadata:
  name: app-ingress
spec:
  ingressClassName: nginx
  tls:
    - hosts:
        - shop.example.com
      secretName: shop-tls-cert
  rules:
    - host: shop.example.com
      http:
        paths:
          - path: /api
            pathType: Prefix
            backend:
              service:
                name: api-svc
                port:
                  number: 80`,
          breakdown: [
            { token: 'apiVersion: networking.k8s.io/v1', desc: 'Current stable API version for Ingress resources.' },
            { token: 'ingressClassName: nginx', desc: 'Selects which Ingress Controller should enforce these routing rules.' },
            { token: 'tls.secretName', desc: 'References a `kubernetes.io/tls` Secret containing the certificate and private key.' },
            { token: 'path: /api', desc: 'Matches incoming requests whose URL begins with `/api`.' },
            { token: 'pathType: Prefix', desc: 'Matches `/api`, `/api/`, and `/api/users` cleanly.' },
            { token: 'backend.service', desc: 'Points to the internal `ClusterIP` Service name and port receiving forwarded traffic.' },
          ],
          callout: {
            type: 'info',
            title: 'Automate TLS with `cert-manager`',
            text: 'In production, pair Ingress with **cert-manager** so Let’s Encrypt certificates issue and renew automatically before they expire.',
          },
        },
      ],
      proTip: 'Remember that `Ingress` only handles **HTTP/HTTPS (Layer 7)**. For raw TCP/UDP protocols like PostgreSQL or MQTT, use a `LoadBalancer` Service or the newer Kubernetes **Gateway API**.',
      dosAndDonts: {
        dos: [
          'Always specify `ingressClassName` explicitly when multiple controllers exist.',
          'Terminate TLS with automated certificate renewal (`cert-manager`).',
          'Keep backend Services as `ClusterIP` behind the Ingress.',
        ],
        donts: [
          'Do not apply an `Ingress` without installing an Ingress Controller and expect traffic to work.',
          'Do not forget `pathType`—modern `networking.k8s.io/v1` requires it.',
          'Do not route sensitive admin dashboards publicly without auth/IP restrictions.',
        ],
      },
      miniQuiz: {
        question: 'You created a valid `Ingress` YAML, yet requests to the domain return nothing. What essential component might be missing?',
        options: ['An `Ingress Controller` deployed in the cluster', 'A `StatefulSet`', 'A `CronJob`'],
        answerIndex: 0,
        explanation: 'An `Ingress` resource is only configuration; without an Ingress Controller (like NGINX or Traefik) reading it, no proxy serves the rules.',
      },
    },
    {
      id: 'int-03',
      slug: 'health-probes',
      number: 15,
      title: 'Health Probes: Liveness, Readiness & Startup',
      summary: 'Stop sending users to half-booted apps and automatically heal frozen containers.',
      durationMinutes: 10,
      xp: 160,
      objectives: [
        'Distinguish the exact job of `startupProbe`, `readinessProbe`, and `livenessProbe`.',
        'Prevent restart loops on slow-starting apps using a `startupProbe`.',
        'Protect zero-downtime rolling updates with a real HTTP `/readyz` check.',
      ],
      plainEnglish: 'Think of a restaurant kitchen before opening. **`startupProbe`** asks: "Has the oven warmed up yet?" **`readinessProbe`** asks: "Are you ready to take customer orders right now?" (if not, waiters skip your station temporarily). **`livenessProbe`** asks: "Is the chef still conscious?" (if frozen, management calls a replacement).',
      keyTerms: ['probe', 'kubelet', 'service', 'rolling-update'],
      sections: [
        {
          heading: 'Configuring All 3 Probes Cleanly',
          body: 'Combine probes wisely so slow startups never trigger false-positive restarts:',
          language: 'yaml',
          code: `startupProbe:
  httpGet:
    path: /healthz
    port: 8080
  failureThreshold: 30
  periodSeconds: 5
readinessProbe:
  httpGet:
    path: /readyz
    port: 8080
  periodSeconds: 10
livenessProbe:
  httpGet:
    path: /healthz
    port: 8080
  periodSeconds: 15
  failureThreshold: 3`,
          breakdown: [
            { token: 'startupProbe', desc: 'Runs first; gives slow apps up to `30 × 5s = 150s` to boot before liveness checks start.' },
            { token: 'readinessProbe', desc: 'If failing, removes the Pod IP from Service endpoints **without** restarting the container.' },
            { token: 'livenessProbe', desc: 'If failing `3` times in a row, `kubelet` kills and restarts the container.' },
            { token: 'httpGet', desc: 'Succeeds on any HTTP status code between `200` and `399`.' },
          ],
          callout: {
            type: 'warning',
            title: 'Never check your database inside `livenessProbe`!',
            text: 'If PostgreSQL blips for 10 seconds and your API’s **liveness** probe fails, Kubernetes will restart **every** API Pod simultaneously (a cascading outage). Check downstream dependencies in `readinessProbe` instead.',
          },
        },
      ],
      proTip: 'Keep `/healthz` ultra-lightweight ("is my HTTP event loop alive?") and let `/readyz` verify whether critical caches, migrations, or dependencies are ready to serve traffic.',
      dosAndDonts: {
        dos: [
          'Always define a `readinessProbe` on every HTTP Deployment.',
          'Use `startupProbe` for Java/Spring or ML apps with slow initialization.',
          'Set sensible `periodSeconds` and `failureThreshold` to tolerate brief CPU spikes.',
        ],
        donts: [
          'Do not put expensive SQL queries inside a `livenessProbe`.',
          'Do not skip `readinessProbe` on rolling updates—traffic will hit booting Pods.',
          'Do not set `timeoutSeconds: 1` on busy servers that occasionally pause for 1.2s.',
        ],
      },
      miniQuiz: {
        question: 'When a container fails its **`readinessProbe`** (but passes `livenessProbe`), what does Kubernetes do?',
        options: [
          'Deletes the container immediately',
          'Temporarily removes the Pod IP from Service endpoints so traffic stops flowing to it',
          'Scales the node down',
        ],
        answerIndex: 1,
        explanation: 'A failed readiness check drains traffic away gracefully without forcing a disruptive container restart.',
      },
    },
    {
      id: 'int-04',
      slug: 'requests-and-limits',
      number: 16,
      title: 'Resource Requests, Limits & QoS Classes',
      summary: 'Stop noisy neighbors from starving your cluster or causing sudden OOMKills.',
      durationMinutes: 11,
      xp: 170,
      objectives: [
        'Explain the difference between `requests` (scheduling) and `limits` (enforcement).',
        'Contrast what happens when CPU vs. memory exceeds its limit.',
        'Predict a Pod’s QoS class (`Guaranteed`, `Burstable`, `BestEffort`).',
      ],
      plainEnglish: 'Imagine booking a coworking table. Your **request** is the desk size guaranteed to you before you walk in—if no room fits, you wait outside (`Pending`). Your **limit** is the hard boundary fence—you cannot spill laptops onto your neighbor’s desk. If you exceed **CPU** limit, you simply type slower (throttled). If you exceed **memory** limit, security politely escorts you out (`OOMKilled`).',
      keyTerms: ['requests-limits', 'qos', 'scheduler'],
      sections: [
        {
          heading: 'Setting Balanced Container Resources',
          body: 'Units matter: `1000m` CPU equals `1` full core; `Mi` is mebibytes (binary megabytes):',
          language: 'yaml',
          code: `resources:
  requests:
    cpu: "250m"
    memory: "256Mi"
  limits:
    cpu: "500m"
    memory: "512Mi"`,
          breakdown: [
            { token: 'requests.cpu: "250m"', desc: 'Reserves 0.25 of one CPU core (250 millicores) for scheduling decisions.' },
            { token: 'requests.memory: "256Mi"', desc: 'Reserves 256 MiB of RAM on the chosen worker node.' },
            { token: 'limits.cpu: "500m"', desc: 'Throttles CPU speed if the container bursts past 0.5 core.' },
            { token: 'limits.memory: "512Mi"', desc: 'Triggers kernel `OOMKilled` (exit code 137) if RAM crosses 512 MiB.' },
          ],
          table: {
            headers: ['QoS Class', 'How You Get It', 'Eviction Order'],
            rows: [
              ['`Guaranteed`', '`requests == limits` for both CPU & RAM on every container', 'Last (most protected)'],
              ['`Burstable`', '`requests < limits` or only partial values set', 'Middle'],
              ['`BestEffort`', 'Neither `requests` nor `limits` defined', 'First to be evicted'],
            ],
          },
        },
      ],
      proTip: 'Many experienced SREs set **memory `requests == limits`** to prevent surprise eviction storms, while setting generous or omitted **CPU limits** carefully if latency-sensitive services suffer unfair CFS throttling.',
      dosAndDonts: {
        dos: [
          'Set CPU and memory `requests` on every single container in production.',
          'Measure real consumption with `kubectl top pods` before tuning limits.',
          'Match JVM/Node heap flags (e.g. `NODE_OPTIONS=--max-old-space-size=...`) below the container memory limit.',
        ],
        donts: [
          'Do not leave critical production Pods as `BestEffort` (no requests/limits).',
          'Do not set `requests.memory: 16Gi` blindly—your Pod will sit stuck in `Pending`.',
          'Do not confuse `m` (millicores) with `Mi` (mebibytes).',
        ],
      },
      miniQuiz: {
        question: 'A container hits **100% of its CPU limit** vs **100% of its Memory limit**. What happens in each case?',
        options: [
          'CPU is throttled; Memory triggers `OOMKilled`',
          'Both trigger immediate node reboot',
          'Memory is throttled; CPU triggers `OOMKilled`',
        ],
        answerIndex: 0,
        explanation: 'CPU can be safely slowed down (throttled), whereas memory cannot simply be paused—exceeding RAM limits kills the container.',
      },
    },
    {
      id: 'int-05',
      slug: 'persistent-storage',
      number: 17,
      title: 'Persistent Storage: Volumes, PV, PVC & StorageClasses',
      summary: 'Keep database files and uploads completely safe even when Pods restart or move.',
      durationMinutes: 11,
      xp: 170,
      objectives: [
        'Explain why container filesystems vanish on restart and how Volumes fix it.',
        'Distinguish `PersistentVolume`, `PersistentVolumeClaim`, and `StorageClass`.',
        'Choose between `ReadWriteOnce`, `ReadOnlyMany`, and `ReadWriteMany`.',
      ],
      plainEnglish: 'A container’s built-in hard drive is like a hotel notepad—cleanly shredded when the guest checks out. A **PersistentVolume (PV)** is a real storage unit down the hall. A **PersistentVolumeClaim (PVC)** is your lease ticket asking for "at least 10 GB." And a **StorageClass** is the automated builder that creates a brand-new locker the instant your ticket arrives.',
      keyTerms: ['volume', 'pv-pvc', 'storageclass', 'pod'],
      sections: [
        {
          heading: 'Claiming Durable Storage (`pvc.yaml`)',
          body: 'Request storage declaratively and attach it inside `spec.volumes` + `volumeMounts`:',
          language: 'yaml',
          code: `apiVersion: v1
kind: PersistentVolumeClaim
metadata:
  name: app-uploads-pvc
spec:
  accessModes:
    - ReadWriteOnce
  storageClassName: gp3
  resources:
    requests:
      storage: 10Gi`,
          breakdown: [
            { token: 'kind: PersistentVolumeClaim', desc: 'Your request ticket asking Kubernetes for durable disk space.' },
            { token: 'ReadWriteOnce', desc: 'Can be mounted read/write by a single node at a time (standard for cloud block SSDs).' },
            { token: 'storageClassName: gp3', desc: 'Asks the `gp3` StorageClass driver to dynamically provision the underlying cloud disk.' },
            { token: 'storage: 10Gi', desc: 'Minimum requested capacity (10 gibibytes).' },
          ],
          callout: {
            type: 'tip',
            title: 'Check `reclaimPolicy` before deleting a PVC!',
            text: 'If a StorageClass uses `Delete`, deleting the PVC deletes the real disk and all data! Use `Retain` for critical production databases.',
          },
        },
      ],
      proTip: 'If your PVC stays `Pending` with `WaitForFirstConsumer`, that is actually normal! It waits until a Pod using the PVC is scheduled so the disk is created in the **exact same availability zone** as the node.',
      dosAndDonts: {
        dos: [
          'Use `Retain` reclaim policy and automated off-cluster backups for production data.',
          'Use `emptyDir` for temporary scratch caches shared between sidecar containers.',
          'Verify access modes—block SSDs rarely support `ReadWriteMany` across multiple nodes.',
        ],
        donts: [
          'Do not store user uploads or database tables on a container’s ephemeral root filesystem.',
          'Do not assume Kubernetes PVs replace real disaster-recovery backups.',
          'Do not delete a PVC in production without verifying its reclaim policy first.',
        ],
      },
      miniQuiz: {
        question: 'Which object lets cloud clusters **automatically create** a brand-new disk the moment a Pod asks for a PVC?',
        options: ['`StorageClass`', '`ConfigMap`', '`Ingress`'],
        answerIndex: 0,
        explanation: 'A `StorageClass` defines the storage provisioner plugin so PVs are created dynamically on demand.',
      },
    },
    {
      id: 'int-06',
      slug: 'statefulsets',
      number: 18,
      title: 'StatefulSets: Databases & Sticky Identities',
      summary: 'Know exactly when to pick StatefulSet instead of Deployment.',
      durationMinutes: 10,
      xp: 160,
      objectives: [
        'Explain the 3 guarantees a `StatefulSet` adds over a `Deployment`.',
        'Understand stable DNS names (`db-0.db-svc`) using headless Services.',
        'Decide when to self-host databases vs. use managed cloud databases.',
      ],
      plainEnglish: 'Deployments treat Pods like **cattle**—interchangeable workers with random names (`web-x8f2k`) sharing the same desk. StatefulSets treat Pods like **pets with assigned lockers**: `db-0`, `db-1`, `db-2`. If `db-1` restarts, it comes back with the **exact same name** and unlocks **its exact own disk** containing its replicated data.',
      keyTerms: ['statefulset', 'deployment', 'pv-pvc', 'service'],
      sections: [
        {
          heading: 'Deployment vs. StatefulSet',
          body: 'Use this quick decision table before writing your next workload manifest:',
          table: {
            headers: ['Feature', 'Deployment', 'StatefulSet'],
            rows: [
              ['Pod Names', 'Random (`web-6f9c8-ab12z`)', 'Ordered & sticky (`db-0`, `db-1`, `db-2`)'],
              ['Startup Order', 'All at once in parallel', 'One by one (`0` → `1` → `2`)'],
              ['Storage per Pod', 'Shared PVC (if any)', 'Dedicated PVC via `volumeClaimTemplates`'],
              ['Best For', 'Stateless APIs, frontends, workers', 'Postgres, Kafka, ZooKeeper, Redis clusters'],
            ],
          },
        },
        {
          heading: 'Minimal Headless Service + StatefulSet Pattern',
          body: 'Setting `clusterIP: None` creates direct DNS records pointing straight to each numbered Pod:',
          language: 'yaml',
          code: `apiVersion: v1
kind: Service
metadata:
  name: pg-headless
spec:
  clusterIP: None
  selector:
    app: postgres
  ports:
    - port: 5432`,
          breakdown: [
            { token: 'clusterIP: None', desc: 'Makes it a **headless Service**: DNS returns each Pod’s own IP (`pg-0.pg-headless`) instead of load-balancing blindly.' },
            { token: 'selector.app: postgres', desc: 'Binds directly to the StatefulSet Pods matching this label.' },
            { token: 'port: 5432', desc: 'Documents the database port exposed internally.' },
          ],
        },
      ],
      proTip: 'Deleting a `StatefulSet` does **not** automatically delete its PVCs—a thoughtful safety net protecting your database files from accidental `kubectl delete`.',
      dosAndDonts: {
        dos: [
          'Use `volumeClaimTemplates` so every replica automatically gets its own private disk.',
          'Consider battle-tested Operators (like CloudNativePG) before hand-rolling DB failover.',
          'Remember managed cloud databases (RDS/Cloud SQL) often beat self-hosting for tiny teams.',
        ],
        donts: [
          'Do not put 3 Postgres replicas inside a Deployment sharing one `ReadWriteOnce` PVC.',
          'Do not delete StatefulSet PVCs until backups are verified.',
          'Do not ignore shutdown order (`podManagementPolicy`).',
        ],
      },
      miniQuiz: {
        question: 'Why does a `StatefulSet` usually pair with a **headless Service** (`clusterIP: None`)?',
        options: [
          'To expose the database directly to the public internet',
          'So each Pod receives its own predictable DNS name like `db-0.db-svc`',
          'To save memory on `kube-apiserver`',
        ],
        answerIndex: 1,
        explanation: 'Primary/replica database clusters need peers to address each individual member by stable hostname, not a random load-balanced IP.',
      },
    },
    {
      id: 'int-07',
      slug: 'daemonsets-jobs-cronjobs',
      number: 19,
      title: 'DaemonSets, Jobs & CronJobs',
      summary: 'Run node-wide agents, one-off migrations, and scheduled backups cleanly.',
      durationMinutes: 9,
      xp: 150,
      objectives: [
        'Use a `DaemonSet` to deploy exactly one monitoring or logging Pod per node.',
        'Run finite tasks safely to completion using a `Job`.',
        'Schedule recurring maintenance jobs with a `CronJob` and cron expressions.',
      ],
      plainEnglish: 'Not every app is a web server running forever! A **DaemonSet** is like placing one **smoke alarm in every room** automatically whenever a new room is built. A **Job** is a **one-time errand** (run a database migration and clock out). A **CronJob** is a **recurring calendar reminder** ("back up the database every night at 2 AM").',
      keyTerms: ['daemonset', 'job', 'cronjob', 'pod'],
      sections: [
        {
          heading: 'A Safe Nightly `CronJob` Blueprint',
          body: 'Notice `concurrencyPolicy: Forbid` so overlapping backups never trample each other:',
          language: 'yaml',
          code: `apiVersion: batch/v1
kind: CronJob
metadata:
  name: nightly-backup
spec:
  schedule: "0 2 * * *"
  concurrencyPolicy: Forbid
  successfulJobsHistoryLimit: 3
  jobTemplate:
    spec:
      template:
        spec:
          restartPolicy: OnFailure
          containers:
            - name: backup
              image: alpine:3.20
              command: ["sh", "-c", "echo Running nightly backup"]`,
          breakdown: [
            { token: 'apiVersion: batch/v1', desc: 'Both `Job` and `CronJob` live in the `batch/v1` API group.' },
            { token: 'schedule: "0 2 * * *"', desc: 'Standard 5-field cron: minute 0, hour 2 (02:00 UTC every day).' },
            { token: 'concurrencyPolicy: Forbid', desc: 'Skips the next run if the previous backup Job is still running.' },
            { token: 'successfulJobsHistoryLimit: 3', desc: 'Keeps only the last 3 completed Jobs so the cluster stays tidy.' },
            { token: 'restartPolicy: OnFailure', desc: 'Jobs must use `OnFailure` or `Never`—never `Always`!' },
          ],
        },
      ],
      proTip: 'Always check which **timezone** your CronJob runs in! By default it uses `kube-controller-manager` timezone (usually UTC). Modern Kubernetes supports `spec.timeZone: "Asia/Kolkata"` explicitly.',
      dosAndDonts: {
        dos: [
          'Set `activeDeadlineSeconds` on Jobs so a hung script cannot run forever.',
          'Set `backoffLimit` and idempotent logic so retries are safe.',
          'Use `DaemonSet` for log shippers, metrics exporters, and CNI network plugins.',
        ],
        donts: [
          'Do not leave `restartPolicy: Always` inside a Job template—Kubernetes will reject it.',
          'Do not ignore `concurrencyPolicy` on slow CronJobs that might overlap.',
          'Do not accumulate thousands of finished Jobs—tune history limits.',
        ],
      },
      miniQuiz: {
        question: 'Which controller automatically puts **one copy** of a log collector on every existing node—and every new node added next month?',
        options: ['`DaemonSet`', '`Deployment`', '`Job`'],
        answerIndex: 0,
        explanation: '`DaemonSet` watches node additions/removals and maintains one Pod per matching node automatically.',
      },
    },
    {
      id: 'int-08',
      slug: 'autoscaling-hpa',
      number: 20,
      title: 'Autoscaling with HorizontalPodAutoscaler (HPA)',
      summary: 'Scale Pods automatically when traffic spikes—and shrink back down to save cost.',
      durationMinutes: 10,
      xp: 160,
      objectives: [
        'Configure an `HPA` targeting average CPU utilization cleanly.',
        'Explain why CPU `requests` must be defined for HPA percentage math to work.',
        'Verify live metrics with `kubectl top` and watch scaling via `get hpa -w`.',
      ],
      plainEnglish: 'Picture a grocery store with 2 cashiers open on a quiet Tuesday morning. When a sudden Saturday rush hits and lines pass 6 people per lane, the manager opens **5 extra registers** automatically. At 10 PM when the crowd vanishes, they close back down to 2. That manager is the **HorizontalPodAutoscaler (HPA)**.',
      keyTerms: ['hpa', 'requests-limits', 'deployment'],
      sections: [
        {
          heading: 'An `autoscaling/v2` HPA Manifest',
          body: 'Point the HPA at your Deployment and let Metrics Server guide replica counts:',
          language: 'yaml',
          code: `apiVersion: autoscaling/v2
kind: HorizontalPodAutoscaler
metadata:
  name: web-hpa
spec:
  scaleTargetRef:
    apiVersion: apps/v1
    kind: Deployment
    name: web-app
  minReplicas: 2
  maxReplicas: 10
  metrics:
    - type: Resource
      resource:
        name: cpu
        target:
          type: Utilization
          averageUtilization: 70`,
          breakdown: [
            { token: 'apiVersion: autoscaling/v2', desc: 'Modern HPA API supporting CPU, memory, and custom app metrics.' },
            { token: 'scaleTargetRef', desc: 'Points to the `Deployment` (or `StatefulSet`) whose `replicas` HPA controls.' },
            { token: 'minReplicas / maxReplicas', desc: 'Hard floor (stays available) and ceiling (prevents runaway cloud bills).' },
            { token: 'averageUtilization: 70', desc: 'Adds Pods if average CPU usage crosses 70% of the container’s `requests.cpu`.' },
          ],
          callout: {
            type: 'warning',
            title: 'Seeing `<unknown>/70%`?',
            text: 'Ninety percent of the time, either **Metrics Server** is not installed yet or your Deployment forgot to set **`resources.requests.cpu`**.',
          },
        },
      ],
      proTip: 'Remember that `HPA` scales **Pods**—not worker nodes! If all nodes fill up, pair HPA with **Cluster Autoscaler** or **Karpenter** to provision extra servers automatically.',
      dosAndDonts: {
        dos: [
          'Always define `resources.requests.cpu` on every HPA-managed Deployment.',
          'Set `minReplicas >= 2` for resilient high availability.',
          'Use custom metrics (HTTP requests/sec or queue depth) when CPU lags real load.',
        ],
        donts: [
          'Do not hardcode `replicas:` in Git fights with HPA—let HPA own scaling count.',
          'Do not forget to install Metrics Server in bare-metal or `kind` clusters.',
          'Do not omit `maxReplicas`—a bug or DDoS spike should have a cost guardrail.',
        ],
      },
      miniQuiz: {
        question: 'Your HPA shows `TARGETS: <unknown>/70%`. What is the **most common** root cause in the Deployment manifest?',
        options: [
          'Missing `resources.requests.cpu` on the container',
          'Missing `Ingress` annotation',
          'Too many labels on the Namespace',
        ],
        answerIndex: 0,
        explanation: 'HPA calculates percentage utilization relative to `requests.cpu`. Without a CPU request (or Metrics Server), it reports `<unknown>`.',
      },
    },
    {
      id: 'int-09',
      slug: 'resource-quotas-limitranges',
      number: 21,
      title: 'ResourceQuotas & LimitRanges: Fair Cluster Sharing',
      summary: 'Stop one team or runaway deployment from consuming every CPU and gigabyte on the cluster.',
      durationMinutes: 10,
      xp: 160,
      objectives: [
        'Cap total CPU, memory, and object counts per namespace using `ResourceQuota`.',
        'Apply automatic default requests/limits per container using `LimitRange`.',
        'Diagnose `exceeded quota` errors when a Deployment refuses to scale.',
      ],
      plainEnglish: 'Imagine sharing a giant pizza refrigerator across five roommates. A **`ResourceQuota`** puts a strict shelf limit per person ("Team Alpha gets max 4 CPUs and 8 GiB RAM total"). A **`LimitRange`** sets individual portion rules ("if someone drops in a box with no label, default it to 100m CPU / 128Mi RAM so it can still fit").',
      keyTerms: ['resource-quota', 'limit-range', 'namespace', 'requests-limits', 'scheduler'],
      sections: [
        {
          heading: 'Namespace Guardrails (`quota.yaml`)',
          body: 'Pair both objects so developers never get stuck creating Pods without explicit resource blocks:',
          language: 'yaml',
          code: `apiVersion: v1
kind: ResourceQuota
metadata:
  name: team-a-quota
  namespace: team-a
spec:
  hard:
    requests.cpu: "4"
    requests.memory: 8Gi
    limits.cpu: "8"
    limits.memory: 16Gi
    pods: "20"
---
apiVersion: v1
kind: LimitRange
metadata:
  name: default-limits
  namespace: team-a
spec:
  limits:
    - type: Container
      defaultRequest:
        cpu: 100m
        memory: 128Mi
      default:
        cpu: 500m
        memory: 512Mi`,
          breakdown: [
            { token: 'kind: ResourceQuota', desc: 'Caps the combined sum of CPU, memory, and Pod count inside namespace `team-a`.' },
            { token: 'hard.pods: "20"', desc: 'Blocks creation of a 21st Pod until another is removed.' },
            { token: 'kind: LimitRange', desc: 'Auto-injects sane defaults whenever a Pod omits `requests` or `limits`.' },
            { token: 'defaultRequest / default', desc: 'Defines default `requests` and `limits` per individual container.' },
          ],
        },
      ],
      proTip: 'Once you add a `ResourceQuota` for CPU or memory to a namespace, **every new Pod must declare requests/limits**—or Kubernetes rejects it immediately! Always create a `LimitRange` alongside it.',
      dosAndDonts: {
        dos: [
          'Always pair `ResourceQuota` with a matching `LimitRange` providing sane defaults.',
          'Cap object counts like `services.loadbalancers: "2"` to prevent surprise cloud bills.',
          'Inspect live usage anytime with `kubectl describe resourcequota -n <ns>`.',
        ],
        donts: [
          'Do not set overly tiny `ResourceQuota` ceilings that block zero-downtime rolling updates (`maxSurge`).',
          'Do not forget to leave headroom for `kube-system` and monitoring agents.',
        ],
      },
      miniQuiz: {
        question: 'What happens if a namespace has a CPU `ResourceQuota` and someone submits a Pod **with no `requests.cpu` and no `LimitRange`**?',
        options: [
          'The Pod is rejected by the API server',
          'It receives unlimited CPU automatically',
          'Kubernetes disables the ResourceQuota',
        ],
        answerIndex: 0,
        explanation: 'Every container must specify bounded resources when a compute quota is active—otherwise the admission controller rejects it.',
      },
    },
    {
      id: 'int-10',
      slug: 'gateway-api-basics',
      number: 22,
      title: 'Gateway API: The Modern Successor to Ingress',
      summary: 'Route traffic by headers, perform canary splits, and separate platform vs. app roles cleanly.',
      durationMinutes: 10,
      xp: 170,
      objectives: [
        'Explain why Kubernetes created the **Gateway API** to evolve beyond classic `Ingress`.',
        'Map the 3 core resources: `GatewayClass`, `Gateway`, and `HTTPRoute`.',
        'Split live traffic 90/10 between stable and canary Services without vendor annotations.',
      ],
      plainEnglish: 'Classic `Ingress` is like a simple reception desk where everyone scribbled extra rules on sticky notes (custom annotations). The **Gateway API** builds a clean modern highway interchange: the **platform team** builds the bridge (`Gateway` + TLS), while **app developers** simply add clean lane signs (`HTTPRoute`: send 90% to v1, 10% to v2).',
      keyTerms: ['gateway-api', 'ingress', 'service', 'clusterip', 'crd-operator'],
      sections: [
        {
          heading: 'Canary Traffic Splitting with `HTTPRoute`',
          body: 'Zero vendor-specific annotations needed—weighted splitting and header matching are built right into the standard spec:',
          language: 'yaml',
          code: `apiVersion: gateway.networking.k8s.io/v1
kind: HTTPRoute
metadata:
  name: shop-route
spec:
  parentRefs:
    - name: main-gateway
  hostnames:
    - "shop.example.com"
  rules:
    - backendRefs:
        - name: shop-v1
          port: 80
          weight: 90
        - name: shop-v2
          port: 80
          weight: 10`,
          breakdown: [
            { token: 'kind: HTTPRoute', desc: 'Developer-owned routing rule attached to a shared `Gateway`.' },
            { token: 'parentRefs', desc: 'Links this route to the platform team’s `main-gateway` listener.' },
            { token: 'weight: 90 / 10', desc: 'Natively sends 90% of requests to `shop-v1` and 10% to canary `shop-v2`.' },
          ],
          table: {
            headers: ['Feature', 'Classic Ingress', 'Gateway API'],
            rows: [
              ['Canary Weights', 'Requires controller-specific annotations', 'First-class `weight` field'],
              ['Protocols', 'HTTP/HTTPS only', 'HTTP, HTTPS, gRPC, TCP, UDP'],
              ['Role Separation', 'Single mixed file', '`Gateway` (infra) vs `HTTPRoute` (apps)'],
            ],
          },
        },
      ],
      proTip: 'You do not have to rip out working NGINX Ingress overnight—Gateway API runs smoothly side-by-side while you adopt it for new services and canary releases.',
      dosAndDonts: {
        dos: [
          'Use Gateway API for new greenfield clusters needing gRPC, header routing, or weighted canaries.',
          'Grant RBAC on `Gateway` to platform teams and `HTTPRoute` to app teams.',
          'Keep TLS Secrets managed cleanly inside the infrastructure namespace.',
        ],
        donts: [
          'Do not install Gateway manifests without installing its CRDs and controller first.',
          'Do not rewrite stable legacy Ingress rules unless you need Gateway features.',
        ],
      },
      miniQuiz: {
        question: 'In the Gateway API, which resource do **application developers** typically create to define paths and canary traffic weights?',
        options: ['`HTTPRoute`', '`GatewayClass`', '`StorageClass`'],
        answerIndex: 0,
        explanation: 'Infrastructure teams manage `GatewayClass` and `Gateway`, while app developers attach their own `HTTPRoute` objects.',
      },
    },
    {
      id: 'int-11',
      slug: 'graceful-shutdown-prestop',
      number: 23,
      title: 'Graceful Shutdowns, `SIGTERM` & `preStop` Hooks',
      summary: 'Eliminate mysterious 502 errors during rolling updates and Pod scale-downs.',
      durationMinutes: 10,
      xp: 170,
      objectives: [
        'Explain the race condition between Pod termination and `kube-proxy` endpoint removal.',
        'Add a short `preStop` sleep hook so in-flight requests finish cleanly.',
        'Tune `terminationGracePeriodSeconds` to match real application drain time.',
      ],
      plainEnglish: 'When a café closes for the night, the waiter **locks the front door first**, lets seated guests finish their coffee, and *then* turns off the lights. If you flip the breaker immediately while `kube-proxy` is still guiding customers inside, diners crash into a dark room (**HTTP 502 errors**). A tiny `preStop` pause gives the door time to close cleanly.',
      keyTerms: ['prestop', 'pod', 'kube-proxy', 'rolling-update', 'kubelet'],
      sections: [
        {
          heading: 'Zero-502 Graceful Termination Snippet',
          body: 'Give endpoints ~5 seconds to propagate removal across all nodes before stopping your HTTP server:',
          language: 'yaml',
          code: `spec:
  terminationGracePeriodSeconds: 45
  containers:
    - name: api
      image: node:22-alpine
      lifecycle:
        preStop:
          exec:
            command: ["sh", "-c", "sleep 5"]`,
          breakdown: [
            { token: 'terminationGracePeriodSeconds: 45', desc: 'Total seconds Kubernetes waits after starting shutdown before sending hard `SIGKILL`.' },
            { token: 'lifecycle.preStop', desc: 'Runs **before** `SIGTERM` is sent to your container process.' },
            { token: 'sleep 5', desc: 'Buys time for `kube-proxy` and Ingress to stop routing *new* traffic to this Pod.' },
          ],
          callout: {
            type: 'warning',
            title: 'Wrap shell apps with `init: true` or `exec`!',
            text: 'If your container starts via `sh -c "node server.js"`, `sh` might swallow `SIGTERM` instead of forwarding it to Node. Use exec-form `CMD ["node", "server.js"]` so signals land straight on your app.',
          },
        },
      ],
      proTip: 'Remember that `preStop` duration **counts inside** `terminationGracePeriodSeconds`. If your app takes 20 seconds to drain jobs and `preStop` sleeps 5 seconds, set `terminationGracePeriodSeconds` to at least `35`.',
      dosAndDonts: {
        dos: [
          'Use exec-form container commands (`["node", "server.js"]`) so `SIGTERM` reaches PID 1 cleanly.',
          'Add a brief `preStop` sleep (`5s`) on busy HTTP APIs behind Ingress/Services.',
          'Stop accepting new connections and finish in-flight requests inside your `SIGTERM` handler.',
        ],
        donts: [
          'Do not ignore `SIGTERM`—Kubernetes will force-kill your Pod with `SIGKILL` (exit 137).',
          'Do not run `sleep 60` inside `preStop` when `terminationGracePeriodSeconds` is only `30`.',
        ],
      },
      miniQuiz: {
        question: 'Why does adding a short `preStop: sleep 5` hook prevent **502 Bad Gateway** errors during rolling updates?',
        options: [
          'It gives Ingress and `kube-proxy` time to remove the Pod IP before the app stops listening',
          'It doubles the container RAM automatically',
          'It skips TLS verification during shutdown',
        ],
        answerIndex: 0,
        explanation: 'Endpoint removal happens asynchronously in parallel with `SIGTERM`; waiting ~5 seconds keeps the server open until new traffic stops arriving.',
      },
    },
    {
      id: 'int-12',
      slug: 'downward-api-and-env',
      number: 24,
      title: 'The Downward API & Dynamic Pod Metadata',
      summary: 'Inject Pod name, IP, node name, and CPU limits into your app with zero API calls.',
      durationMinutes: 9,
      xp: 160,
      objectives: [
        'Expose Pod fields (`name`, `namespace`, `podIP`, `nodeName`) directly as env vars.',
        'Read container CPU/memory limits dynamically using `resourceFieldRef`.',
        'Avoid granting unnecessary RBAC permissions just to read your own metadata.',
      ],
      plainEnglish: 'Imagine wearing a conference lanyard showing your **name**, **room number**, and **assigned table**. You do not have to walk down to the reception desk (`kube-apiserver`) to ask who you are! The **Downward API** pins those exact runtime details right onto your container as environment variables or files automatically.',
      keyTerms: ['downward-api', 'pod', 'rbac', 'serviceaccount', 'configmap'],
      sections: [
        {
          heading: 'Injecting Pod Identity via `fieldRef`',
          body: 'Super useful for structured logs, distributed tracing tags, and tuning worker pool sizes:',
          language: 'yaml',
          code: `env:
  - name: POD_NAME
    valueFrom:
      fieldRef:
        fieldPath: metadata.name
  - name: POD_NAMESPACE
    valueFrom:
      fieldRef:
        fieldPath: metadata.namespace
  - name: POD_IP
    valueFrom:
      fieldRef:
        fieldPath: status.podIP
  - name: MEM_LIMIT_MB
    valueFrom:
      resourceFieldRef:
        resource: limits.memory
        divisor: 1Mi`,
          breakdown: [
            { token: 'fieldRef.fieldPath', desc: 'Pulls live metadata or status values straight from the Pod object without API queries.' },
            { token: 'metadata.name / namespace', desc: 'Great for tagging logs and OpenTelemetry spans with the exact Pod ID.' },
            { token: 'status.podIP', desc: 'Gives clustering tools their own assigned ephemeral IP at boot.' },
            { token: 'resourceFieldRef', desc: 'Reads the container’s configured memory limit converted into clean mebibytes (`1Mi`).' },
          ],
        },
      ],
      proTip: 'Using the Downward API lets you keep **`automountServiceAccountToken: false`** on your Pod—maximum security while still knowing your Pod’s name, node, IP, and limits!',
      dosAndDonts: {
        dos: [
          'Include `POD_NAME` and `POD_NAMESPACE` in structured JSON logs for fast debugging.',
          'Use `resourceFieldRef` to auto-tune thread pools or cache sizes inside containers.',
          'Mount Downward API as a volume when you want live-updating labels/annotations.',
        ],
        donts: [
          'Do not grant `get pods` RBAC just so a container can look up its own name or IP.',
          'Do not put sensitive secrets inside Pod annotations exposed via the Downward API.',
        ],
      },
      miniQuiz: {
        question: 'What is the biggest **security advantage** of using the Downward API instead of querying `kube-apiserver` from app code?',
        options: [
          'Your app needs **zero** Kubernetes API credentials or RBAC permissions',
          'It encrypts all database rows automatically',
          'It eliminates the need for Services',
        ],
        answerIndex: 0,
        explanation: 'Kubernetes injects the Pod’s own identity and resource fields directly, so you can keep `automountServiceAccountToken: false`.',
      },
    },
  ],
  commonMistakes: [
    {
      title: 'Putting database checks inside `livenessProbe`',
      symptom: 'A 10-second database blip causes every single API Pod to restart simultaneously.',
      fix: 'Keep `livenessProbe` checking only process health; check dependencies in `readinessProbe`.',
    },
    {
      title: 'Treating base64 `Secret` objects as encrypted',
      symptom: 'Plaintext passwords are accidentally committed to Git wrapped only in base64.',
      fix: 'Use Sealed Secrets, External Secrets Operator, or SOPS, and enable `etcd` encryption at rest.',
    },
    {
      title: 'Forgetting `requests.cpu` with an HPA',
      symptom: '`kubectl get hpa` shows `<unknown>/70%` and never scales during load spikes.',
      fix: 'Define `resources.requests.cpu` on every container inside the target Deployment.',
    },
    {
      title: 'Expecting `Ingress` to work without an Ingress Controller',
      symptom: 'Ingress object applies cleanly, yet external traffic never connects.',
      fix: 'Install an Ingress Controller (like NGINX Ingress or Traefik) matching `ingressClassName`.',
    },
  ],
  interviewPrep: [
    {
      q: 'What is the practical difference between `livenessProbe` and `readinessProbe`?',
      a: '`readinessProbe` controls whether a Pod receives Service traffic (removes it from endpoints on failure). `livenessProbe` decides whether a stuck container should be killed and restarted.',
    },
    {
      q: 'Why does a Pod stay `Pending` if its `PVC` is `Pending`?',
      a: 'The scheduler will not start a Pod whose required storage is unbound. Common causes include missing `StorageClass`, insufficient disk quota, or wrong `accessMode`.',
    },
    {
      q: 'When would you choose a `StatefulSet` instead of a `Deployment`?',
      a: 'When each replica needs a stable predictable hostname (`db-0`), ordered startup/shutdown, and its own persistent disk that reattaches across restarts—such as databases or message brokers.',
    },
    {
      q: 'What happens if a container exceeds its CPU limit vs. its memory limit?',
      a: 'Exceeding the CPU limit causes CFS throttling (slowdown). Exceeding the memory limit causes the Linux kernel OOM killer to terminate the container with exit code `137` (`OOMKilled`).',
    },
  ],
};
