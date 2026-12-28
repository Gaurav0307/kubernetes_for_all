'use strict';

module.exports = {
  id: 'beginner',
  title: 'Beginner Foundations',
  level: 'Beginner',
  tagline: 'Go from zero to running and debugging your first real apps on Kubernetes.',
  description: 'Understand containers, clusters, Pods, YAML manifests, Deployments, Services, Namespaces, and essential `kubectl` workflows in warm, everyday language.',
  color: '#10b981',
  icon: 'compass',
  lessons: [
    {
      id: 'beg-01',
      slug: 'why-kubernetes',
      number: 1,
      title: 'What Is Kubernetes & Why Does It Exist?',
      summary: 'See how containers evolve into self-healing clusters without drowning in jargon.',
      durationMinutes: 8,
      xp: 100,
      objectives: [
        'Explain in one sentence what problem Kubernetes solves beyond running a single container.',
        'Contrast manual container scripts with declarative cluster orchestration.',
        'Identify real scenarios where Kubernetes shines—and when a simpler setup is better.',
      ],
      plainEnglish: 'Imagine running one tiny food truck: easy to park, cook, and lock up yourself. Now imagine running **200 food trucks** across five cities—when one breaks down at 3 AM, someone must instantly dispatch a replacement, reroute hungry customers, and restock ingredients. Containers are the standardized food trucks; **Kubernetes** is the automated dispatch center that keeps all 200 healthy, balanced, and online while you sleep.',
      keyTerms: ['container', 'image', 'kubernetes', 'cluster', 'declarative'],
      sections: [
        {
          heading: 'From "It Works on My Machine" to Fleet Management',
          body: 'Docker solved packaging: a **container** wraps your app and libraries into one portable box built from a read-only **image**. Running one container on your laptop takes one command. Running fifty containers across multiple servers—restarting crashes, rolling out updates with zero downtime, and splitting traffic evenly—requires an orchestrator.',
          callout: {
            type: 'info',
            title: 'Why the nickname "K8s"?',
            text: 'There are exactly **8 letters** (`ubernete`) between the `K` and the `s` in Kubernetes—just like `i18n` for internationalization.',
          },
          table: {
            headers: ['Concern', 'Plain Docker on 1 Server', 'Kubernetes Cluster'],
            rows: [
              ['App crashes at 3 AM', 'Restarts only if you set flags & server lives', 'Automatically restarts & moves to a healthy node'],
              ['Server hardware dies', 'App stays offline until manual recovery', 'Reschedules Pods onto surviving nodes'],
              ['Traffic spikes 10x', 'Manual resizing or downtime', 'Auto-scales replicas with `HPA`'],
              ['Zero-downtime deploy', 'Custom scripts & reverse-proxy juggling', 'Built-in rolling updates & instant rollback'],
            ],
          },
        },
        {
          heading: 'Your First Glimpse of `kubectl`',
          body: 'You talk to a Kubernetes **cluster** using a friendly remote-control CLI called `kubectl`. Even before creating anything, you can ask what version you have and check cluster health:',
          language: 'bash',
          code: `kubectl version --client
kubectl cluster-info
kubectl get nodes`,
          breakdown: [
            { token: 'kubectl', desc: 'The official command-line tool that sends HTTPS requests to your Kubernetes API server.' },
            { token: 'version --client', desc: 'Prints only your local CLI version without needing to reach a remote cluster.' },
            { token: 'cluster-info', desc: 'Displays the control plane API address and core add-ons like CoreDNS.' },
            { token: 'get nodes', desc: 'Lists every machine (`node`) currently registered to run workloads in the cluster.' },
          ],
        },
      ],
      proTip: 'You do **not** need Kubernetes for every side project. A single static site or small hobby API runs happily on one VPS or container host. Reach for Kubernetes when you need multi-service scaling, zero-downtime rollouts, strong isolation, or team-wide standardization.',
      dosAndDonts: {
        dos: [
          'Master basic container images and ports before diving deep into cluster YAML.',
          'Think in **desired state** ("I want 3 copies running") instead of one-off shell scripts.',
          'Use lightweight local clusters like `kind`, `k3d`, or `minikube` to experiment risk-free.',
        ],
        donts: [
          'Do not jump straight into production Kubernetes for a single brochure website.',
          'Do not treat a Kubernetes Pod like a permanent virtual machine you SSH into and patch.',
          'Do not memorize 100 flags on day one—learn the 10 core objects first.',
        ],
      },
      miniQuiz: {
        question: 'Which statement best describes **declarative** management in Kubernetes?',
        options: [
          'You manually SSH into each server and run `docker start`.',
          'You describe the desired end state and Kubernetes works to maintain it.',
          'You write shell loops that ping your website every second.',
        ],
        answerIndex: 1,
        explanation: 'Declarative management means telling Kubernetes *what* should be running (`replicas: 3`), not *how* to fix every failure step by step.',
      },
    },
    {
      id: 'beg-02',
      slug: 'cluster-architecture',
      number: 2,
      title: 'Cluster Architecture: Brain vs. Muscle',
      summary: 'Meet every core component inside the control plane and worker nodes.',
      durationMinutes: 10,
      xp: 120,
      objectives: [
        'Distinguish the responsibilities of the control plane versus worker nodes.',
        'Trace what happens when you run `kubectl apply` from CLI to running container.',
        'Identify `etcd`, `kube-apiserver`, `kube-scheduler`, `kubelet`, and `kube-proxy`.',
      ],
      plainEnglish: 'Think of a Kubernetes cluster like a busy airport. The **control plane** is the air traffic control tower: it keeps the flight schedule (`etcd`), accepts radio calls (`kube-apiserver`), assigns runways (`kube-scheduler`), and double-checks safety rules (`controller-manager`). The **worker nodes** are the actual runways and aircraft carrying passengers, each run by a ground crew chief (`kubelet`) and traffic signaller (`kube-proxy`).',
      keyTerms: ['control-plane', 'api-server', 'etcd', 'scheduler', 'controller-manager', 'kubelet', 'kube-proxy', 'node'],
      sections: [
        {
          heading: 'Every Component in One Clean Map',
          body: 'You never have to wire these pieces manually when using managed cloud Kubernetes (EKS, GKE, AKS) or `k3s`, yet knowing what each does turns confusing errors into instant clues.',
          table: {
            headers: ['Component', 'Lives On', 'Plain-English Job'],
            rows: [
              ['`kube-apiserver`', 'Control Plane', 'Front door & gatekeeper for every API request'],
              ['`etcd`', 'Control Plane', 'Key-value database holding the cluster source of truth'],
              ['`kube-scheduler`', 'Control Plane', 'Chooses the best worker node for each new Pod'],
              ['`controller-manager`', 'Control Plane', 'Runs loops that heal drift and manage replicas'],
              ['`kubelet`', 'Worker Node', 'Starts containers, runs probes, reports node health'],
              ['`kube-proxy`', 'Worker Node', 'Programs network forwarding rules for Services'],
            ],
          },
          callout: {
            type: 'tip',
            title: 'Only the API server talks to `etcd`',
            text: 'No other component reads or writes `etcd` directly. If you remember that one rule, half of Kubernetes debugging clicks immediately.',
          },
        },
        {
          heading: 'Inspecting Cluster Health & Components',
          body: 'Use `get nodes -o wide` and `get pods -n kube-system` to see both worker machines and the control-plane system Pods powering your cluster:',
          language: 'bash',
          code: `kubectl get nodes -o wide
kubectl get pods -n kube-system`,
          breakdown: [
            { token: 'get nodes', desc: 'Displays each node name, `Ready` status, role, age, and Kubernetes version.' },
            { token: '-o wide', desc: 'Adds extra columns including internal IP, OS image, kernel version, and container runtime.' },
            { token: '-n kube-system', desc: 'Scopes the query to the reserved namespace housing core add-ons like CoreDNS and `kube-proxy`.' },
          ],
        },
      ],
      proTip: 'When a command hangs or says `connection refused`, check `kube-apiserver` reachability first. When a Pod sits in `Pending`, suspect `kube-scheduler` (insufficient CPU/RAM or taints). When a Pod fails to pull or start on an assigned node, inspect `kubelet` events via `describe pod`.',
      dosAndDonts: {
        dos: [
          'Back up `etcd` automatically if you manage your own control plane.',
          'Keep worker nodes disposable so you can replace or upgrade them smoothly.',
          'Leave system workloads safely inside `kube-system`.',
        ],
        donts: [
          'Do not deploy your everyday web apps into the `kube-system` namespace.',
          'Do not edit `etcd` keys by hand unless executing a documented recovery procedure.',
          'Do not run production clusters with only one control-plane node if you need high availability.',
        ],
      },
      miniQuiz: {
        question: 'Which component watches for unassigned Pods and picks the best worker node to run them?',
        options: ['`kube-proxy`', '`kube-scheduler`', '`etcd`'],
        answerIndex: 1,
        explanation: '`kube-scheduler` filters nodes by resources, taints, and affinity, then binds each new Pod to the best-scoring node.',
      },
    },
    {
      id: 'beg-03',
      slug: 'pods-explained',
      number: 3,
      title: 'Pods: The Smallest Unit in Kubernetes',
      summary: 'Learn why Kubernetes wraps containers inside Pods and inspect live Pods.',
      durationMinutes: 9,
      xp: 120,
      objectives: [
        'Explain why Kubernetes schedules Pods instead of bare containers.',
        'Launch, inspect, read logs from, and delete a Pod safely.',
        'Understand when a Pod should contain two containers (sidecar pattern).',
      ],
      plainEnglish: 'A **Pod** is like a single apartment shell. Usually one resident (your main container) lives inside. Occasionally a helpful roommate (a **sidecar** container, such as a log forwarder or TLS proxy) moves in too—they share the exact same front door (IP address), kitchen (`localhost`), and closets (storage volumes).',
      keyTerms: ['pod', 'container', 'image', 'kubectl'],
      sections: [
        {
          heading: 'Why Not Manage Containers Directly?',
          body: 'Wrapping containers inside a Pod lets Kubernetes stay independent of any single container engine and cleanly attach shared networking, health checks, and storage to a tight group of processes.',
          callout: {
            type: 'warning',
            title: 'Pods are mortal!',
            text: 'If a Pod crashes and gets recreated by a controller, it receives a **brand-new name and IP address**. Never hardcode a Pod IP inside another service—use a `Service` instead.',
          },
        },
        {
          heading: 'Your First Pod Manifest (`pod.yaml`)',
          body: 'Here is the cleanest possible Pod YAML running NGINX:',
          language: 'yaml',
          code: `apiVersion: v1
kind: Pod
metadata:
  name: hello-pod
  labels:
    app: hello
spec:
  containers:
    - name: web
      image: nginx:1.27-alpine
      ports:
        - containerPort: 80`,
          breakdown: [
            { token: 'apiVersion: v1', desc: 'Tells Kubernetes which API group and version defines the `Pod` schema (`v1` is core).' },
            { token: 'kind: Pod', desc: 'Declares the exact resource type we want Kubernetes to create.' },
            { token: 'metadata.name', desc: 'Unique name of the Pod within its namespace (`hello-pod`).' },
            { token: 'metadata.labels', desc: 'Key-value sticker (`app: hello`) so Services and filters can locate this Pod.' },
            { token: 'spec.containers', desc: 'List of one or more containers that live together inside this Pod.' },
            { token: 'image: nginx:1.27-alpine', desc: 'Pinned, small container image tag—much safer than using `:latest`.' },
            { token: 'containerPort: 80', desc: 'Documents the port the container listens on inside the Pod network.' },
          ],
        },
        {
          heading: 'Quick Hands-On Pod Commands',
          body: 'Apply the file, check status, read logs, and peek inside the running shell:',
          language: 'bash',
          code: `kubectl apply -f pod.yaml
kubectl get pods -o wide
kubectl logs hello-pod
kubectl delete pod hello-pod`,
          breakdown: [
            { token: 'apply -f pod.yaml', desc: 'Creates or updates the object described inside `pod.yaml` declaratively.' },
            { token: 'get pods -o wide', desc: 'Lists Pods along with their assigned worker node and ephemeral Pod IP.' },
            { token: 'logs hello-pod', desc: 'Streams stdout/stderr output printed by the container inside `hello-pod`.' },
            { token: 'delete pod hello-pod', desc: 'Gracefully stops and removes the Pod from the cluster.' },
          ],
        },
      ],
      proTip: 'Always use **explicit image tags** like `nginx:1.27-alpine` instead of `:latest`. With `:latest`, two nodes might silently pull completely different versions on the same day.',
      dosAndDonts: {
        dos: [
          'Keep one main application process per Pod in almost all cases.',
          'Pin container images to explicit version tags or SHA digests.',
          'Add descriptive `labels` on every Pod template from day one.',
        ],
        donts: [
          'Do not deploy standalone Pods directly in production—use a `Deployment`.',
          'Do not pack unrelated apps (like web + database) into one giant Pod.',
          'Do not rely on container filesystem writes surviving a Pod restart.',
        ],
      },
      miniQuiz: {
        question: 'When two containers run inside the **same Pod**, how do they talk to each other over the network?',
        options: ['Via `localhost` and distinct ports', 'Via an external LoadBalancer', 'They cannot communicate at all'],
        answerIndex: 0,
        explanation: 'All containers in a Pod share the same network namespace and IP address, so they reach each other via `localhost:<port>`.',
      },
    },
    {
      id: 'beg-04',
      slug: 'yaml-manifests',
      number: 4,
      title: 'Reading & Writing YAML Manifests Fearlessly',
      summary: 'Demystify indentation, lists, maps, and the 4 core Kubernetes fields.',
      durationMinutes: 10,
      xp: 120,
      objectives: [
        'Spot and avoid the 3 YAML syntax mistakes beginners hit most often.',
        'Generate clean starter YAML quickly using `--dry-run=client -o yaml`.',
        'Use `kubectl explain` to look up any field right inside your terminal.',
      ],
      plainEnglish: 'Think of YAML as a tidy grocery outline: **colons** (`key: value`) assign details, **spaces** (never tabs!) show nesting like indented bullet points, and **dashes** (`-`) start each item in a list. Once you see that every Kubernetes YAML file has the same four sections—`apiVersion`, `kind`, `metadata`, `spec`—it stops looking intimidating forever.',
      keyTerms: ['manifest', 'declarative', 'kubectl'],
      sections: [
        {
          heading: 'The Universal 4-Key Skeleton',
          body: 'Whether you define a simple ConfigMap or a massive production Deployment, the outer structure never changes:',
          table: {
            headers: ['Field', 'Meaning', 'Example'],
            rows: [
              ['`apiVersion`', 'Which API version validates the object', '`v1`, `apps/v1`, `networking.k8s.io/v1`'],
              ['`kind`', 'The type of Kubernetes resource', '`Pod`, `Deployment`, `Service`'],
              ['`metadata`', 'Identity: name, namespace, labels, annotations', '`name: web-api`'],
              ['`spec`', 'Your desired state (the actual blueprint)', '`replicas: 3`, `containers: [...]`'],
            ],
          },
          callout: {
            type: 'warning',
            title: 'Spaces only—never tabs!',
            text: 'YAML strictly uses **2 spaces** per indentation level by convention. A single stray Tab character will cause `error converting YAML to JSON`.',
          },
        },
        {
          heading: 'Generate & Validate YAML Like a Pro',
          body: 'Almost nobody writes 60 lines of YAML from a blank page. Let `kubectl` generate a spotless skeleton and inspect field docs inline:',
          language: 'bash',
          code: `kubectl create deployment api --image=node:22-alpine --port=3000 --dry-run=client -o yaml > api.yaml
kubectl explain deployment.spec.replicas
kubectl apply -f api.yaml --dry-run=server`,
          breakdown: [
            { token: '--dry-run=client -o yaml', desc: 'Renders the complete valid manifest locally without touching the cluster.' },
            { token: '> api.yaml', desc: 'Saves the generated YAML straight to a file you can version in Git.' },
            { token: 'kubectl explain ...', desc: 'Prints the exact type and plain-English documentation for any nested YAML field.' },
            { token: '--dry-run=server', desc: 'Asks the API server to validate schema and admission rules without saving the object.' },
          ],
        },
      ],
      proTip: 'You can store **multiple resources** in a single YAML file by separating them with three dashes (`---`) on their own line—super handy for bundling a `Deployment` and its matching `Service` together.',
      dosAndDonts: {
        dos: [
          'Use consistent **2-space indentation** everywhere in your manifests.',
          'Quote strings that look like booleans or numbers (e.g., `"true"`, `"8080"`, `"no"`).',
          'Commit all YAML manifests to Git so every cluster change has a reviewable diff.',
        ],
        donts: [
          'Do not mix tabs and spaces inside the same file.',
          'Do not memorize giant schemas—run `kubectl explain` whenever unsure.',
          'Do not leave `status:` or `resourceVersion:` fields copied from `kubectl get -o yaml`.',
        ],
      },
      miniQuiz: {
        question: 'Which top-level field contains the **desired configuration** of a Kubernetes resource (like replica count and container images)?',
        options: ['`metadata`', '`spec`', '`apiVersion`'],
        answerIndex: 1,
        explanation: '`spec` holds your desired state; Kubernetes manages `status` automatically to show the actual state.',
      },
    },
    {
      id: 'beg-05',
      slug: 'namespaces-labels-selectors',
      number: 5,
      title: 'Namespaces, Labels & Selectors',
      summary: 'Keep clusters organized and teach Kubernetes how objects find each other.',
      durationMinutes: 9,
      xp: 120,
      objectives: [
        'Organize apps cleanly across `dev`, `staging`, and `prod` namespaces.',
        'Attach meaningful labels and query resources quickly with `-l`.',
        'Explain the difference between labels (for selection) and annotations (for metadata).',
      ],
      plainEnglish: 'Imagine a bustling library. **Namespaces** are separate reading rooms (`Kids`, `Science`, `History`) so books do not get mixed up. **Labels** are colorful barcode stickers on the spine (`topic=space`, `level=easy`) that let librarians grab matching books in seconds. **Annotations** are sticky notes tucked inside the cover ("Donated by Alice in 2024")—helpful notes, never used for sorting.',
      keyTerms: ['namespace', 'label', 'selector', 'annotation'],
      sections: [
        {
          heading: 'Labels vs. Annotations at a Glance',
          body: 'Using the right metadata field keeps selectors clean and predictable across your entire cluster:',
          table: {
            headers: ['Feature', 'Labels', 'Annotations'],
            rows: [
              ['Used by Selectors?', '**Yes** (`Services`, `Deployments`, `NetPol`)', '**No** (ignored by selectors)'],
              ['Size & Format', 'Short key-value pairs (<= 63 chars value)', 'Long strings, URLs, JSON snippets'],
              ['Best Example', '`app: checkout`, `env: prod`', '`prometheus.io/scrape: "true"`'],
            ],
          },
        },
        {
          heading: 'Creating Namespaces & Filtering by Label',
          body: 'Once your apps carry labels, `kubectl -l` lets you inspect groups effortlessly:',
          language: 'bash',
          code: `kubectl create namespace dev
kubectl config set-context --current --namespace=dev
kubectl get pods -l app=web,tier=frontend
kubectl get all -A`,
          breakdown: [
            { token: 'create namespace dev', desc: 'Creates a logical workspace named `dev` inside the cluster.' },
            { token: 'set-context --current --namespace=dev', desc: 'Changes your default active namespace so future commands target `dev` automatically.' },
            { token: '-l app=web,tier=frontend', desc: 'Comma acts as AND—shows only Pods carrying **both** matching labels.' },
            { token: 'get all -A', desc: 'Lists core workload resources across **all** namespaces (`--all-namespaces`).' },
          ],
        },
      ],
      proTip: 'Adopt Kubernetes’s recommended standard label keys (`app.kubernetes.io/name`, `app.kubernetes.io/version`, `app.kubernetes.io/component`) so monitoring dashboards and teams immediately recognize every workload.',
      dosAndDonts: {
        dos: [
          'Always switch into a dedicated namespace instead of dumping everything into `default`.',
          'Keep label values lowercase, short, and consistent across teams.',
          'Check `kubectl config view --minify` if you forget which namespace is currently active.',
        ],
        donts: [
          'Do not expect namespaces to block network traffic automatically (you need `NetworkPolicy` for that).',
          'Do not put secrets or commit hashes inside labels—use annotations (never secrets in plain metadata!).',
          'Do not delete a namespace lightly—it deletes **every resource** inside it.',
        ],
      },
      miniQuiz: {
        question: 'A Service fails to reach your Pods even though both exist in the same namespace. What is the **first** thing to double-check?',
        options: [
          'Whether the Service `selector` matches the Pod `labels` exactly',
          'Whether you added enough `annotations`',
          'Whether the namespace name is capitalized',
        ],
        answerIndex: 0,
        explanation: 'A single typo between a Service `selector` and Pod `labels` results in zero matching endpoints and silent connection failures.',
      },
    },
    {
      id: 'beg-06',
      slug: 'deployments-and-rollouts',
      number: 6,
      title: 'Deployments, Scaling & Zero-Downtime Rollouts',
      summary: 'Run multiple replicas, update images safely, and undo mistakes in one second.',
      durationMinutes: 12,
      xp: 150,
      objectives: [
        'Explain the relationship chain: `Deployment` → `ReplicaSet` → `Pod`.',
        'Write a clean Deployment YAML with replicas and rolling-update settings.',
        'Scale replicas, watch rollout progress, and roll back a broken release.',
      ],
      plainEnglish: 'Running a raw Pod is like hiring one lone chef with no backup—if they catch a cold, the restaurant closes. A **Deployment** is the restaurant owner telling a shift manager (**ReplicaSet**): "Always keep **3 chefs** on the line." When you introduce a brand-new recipe (app version), the owner swaps chefs in **one at a time** so dinner service never stops—and instantly brings back the old crew if a dish goes wrong.',
      keyTerms: ['deployment', 'replicaset', 'rolling-update', 'pod'],
      sections: [
        {
          heading: 'A Production-Ready Starter Deployment',
          body: 'Notice the `strategy` block keeping at least 100% capacity online during every release:',
          language: 'yaml',
          code: `apiVersion: apps/v1
kind: Deployment
metadata:
  name: web-app
spec:
  replicas: 3
  strategy:
    type: RollingUpdate
    rollingUpdate:
      maxSurge: 1
      maxUnavailable: 0
  selector:
    matchLabels:
      app: web-app
  template:
    metadata:
      labels:
        app: web-app
    spec:
      containers:
        - name: web
          image: nginx:1.27-alpine
          ports:
            - containerPort: 80`,
          breakdown: [
            { token: 'apiVersion: apps/v1', desc: 'Deployments live in the `apps/v1` API group rather than core `v1`.' },
            { token: 'replicas: 3', desc: 'Desired number of identical Pods kept running at all times.' },
            { token: 'maxSurge: 1', desc: 'Allows spinning up 1 extra Pod above `replicas` temporarily during an update.' },
            { token: 'maxUnavailable: 0', desc: 'Guarantees no old Pod is killed until a replacement new Pod is ready.' },
            { token: 'selector.matchLabels', desc: 'Tells the Deployment which Pods belong to it—must match `template.metadata.labels`.' },
            { token: 'template', desc: 'The Pod blueprint stamped out for every replica.' },
          ],
        },
        {
          heading: 'Scaling, Updating & Rolling Back',
          body: 'Every update automatically saves a revision so rollbacks are fast and fearless:',
          language: 'bash',
          code: `kubectl scale deploy/web-app --replicas=5
kubectl set image deploy/web-app web=nginx:1.27.3-alpine
kubectl rollout status deploy/web-app
kubectl rollout undo deploy/web-app`,
          breakdown: [
            { token: 'scale --replicas=5', desc: 'Instantly asks the ReplicaSet to bring the total running Pods up to 5.' },
            { token: 'set image', desc: 'Updates the container image tag on the Pod template, triggering a rolling update.' },
            { token: 'rollout status', desc: 'Blocks and prints progress until all updated Pods are ready (great in CI/CD).' },
            { token: 'rollout undo', desc: 'Instantly reverts the Deployment back to the previous working ReplicaSet revision.' },
          ],
        },
      ],
      proTip: 'Remember: `kubectl scale` changes live state immediately, **but** if your Git manifest still says `replicas: 3`, the next `kubectl apply` or GitOps sync will overwrite it back to 3. Always update YAML in Git too!',
      dosAndDonts: {
        dos: [
          'Use at least `replicas: 2` or `3` for apps that need high availability.',
          'Always match `selector.matchLabels` with `template.metadata.labels` verbatim.',
          'Pair rolling updates with a working `readinessProbe` so broken Pods never take traffic.',
        ],
        donts: [
          'Do not edit or delete Deployment-owned ReplicaSets by hand.',
          'Do not use `:latest` image tags—Kubernetes may skip pulling the new image.',
          'Do not run `rollout undo` blindly without checking `rollout history` first.',
        ],
      },
      miniQuiz: {
        question: 'In the hierarchy `Deployment` → `ReplicaSet` → `Pod`, which object keeps old revision snapshots so `rollout undo` works?',
        options: ['Old paused `ReplicaSet` objects', 'Old deleted `Nodes`', 'Temporary `ConfigMaps`'],
        answerIndex: 0,
        explanation: 'A Deployment scales down old ReplicaSets to `0` instead of deleting them immediately, making rollbacks instantaneous.',
      },
    },
    {
      id: 'beg-07',
      slug: 'services-and-dns',
      number: 7,
      title: 'Services & Built-In DNS: Stable Networking',
      summary: 'Connect microservices reliably using ClusterIP, NodePort, LoadBalancer, and CoreDNS.',
      durationMinutes: 11,
      xp: 140,
      objectives: [
        'Explain why Pods need a Service sitting in front of them.',
        'Choose correctly between `ClusterIP`, `NodePort`, and `LoadBalancer`.',
        'Verify whether a Service has healthy matching backend endpoints.',
      ],
      plainEnglish: 'Imagine calling a favorite pizza shop. You never dial a specific driver’s personal cell phone—drivers switch shifts constantly! You dial **one stable shop number**, and the counter forwards your call to whoever is on duty. In Kubernetes, Pods are the drivers with changing IPs, and a **Service** is that permanent phone number backed by **CoreDNS** (the cluster phonebook).',
      keyTerms: ['service', 'clusterip', 'nodeport', 'loadbalancer', 'coredns', 'selector'],
      sections: [
        {
          heading: 'Comparing the 3 Core Service Types',
          body: 'Pick the simplest Service type that exposes only what truly needs exposure:',
          table: {
            headers: ['Service Type', 'Reachable From', 'Best Use Case'],
            rows: [
              ['`ClusterIP` (default)', 'Inside cluster only', 'APIs, Redis, databases, internal microservices'],
              ['`NodePort`', 'Outside via `<NodeIP>:<30000-32767>`', 'Local labs, quick debugging, custom bare-metal setups'],
              ['`LoadBalancer`', 'Public internet via cloud IP', 'Managed cloud apps or single Ingress Controller entrypoint'],
            ],
          },
        },
        {
          heading: 'Defining a `ClusterIP` Service',
          body: 'Any Pod in the same namespace can now reach your app at `http://web-svc:80`—no IP addresses anywhere:',
          language: 'yaml',
          code: `apiVersion: v1
kind: Service
metadata:
  name: web-svc
spec:
  type: ClusterIP
  selector:
    app: web-app
  ports:
    - name: http
      port: 80
      targetPort: 8080`,
          breakdown: [
            { token: 'type: ClusterIP', desc: 'Assigns an internal-only virtual IP and DNS record (safe default).' },
            { token: 'selector.app: web-app', desc: 'Matches every healthy Pod carrying label `app=web-app`.' },
            { token: 'port: 80', desc: 'The port clients inside the cluster call on `http://web-svc:80`.' },
            { token: 'targetPort: 8080', desc: 'The actual port the container process listens on inside the Pod.' },
          ],
        },
      ],
      proTip: 'Cross-namespace calls use the full DNS name: `<service>.<namespace>.svc.cluster.local`. Inside the same namespace, just `<service>` works automatically thanks to CoreDNS!',
      dosAndDonts: {
        dos: [
          'Always check `kubectl get endpoints <svc>` when troubleshooting connection timeouts.',
          'Keep internal databases on `ClusterIP`—never expose them with `LoadBalancer`.',
          'Use named ports (like `targetPort: http`) so changing a container port stays clean.',
        ],
        donts: [
          'Do not confuse `port` (Service front door) with `targetPort` (container port).',
          'Do not create 20 separate `LoadBalancer` Services on cloud platforms when one `Ingress` saves cost.',
          'Do not hardcode a Service’s numeric IP when its DNS name is guaranteed stable.',
        ],
      },
      miniQuiz: {
        question: 'Your backend connects to `http://payments:8080`, while the payments container listens on port `3000`. How should the Service map the ports?',
        options: [
          '`port: 8080` and `targetPort: 3000`',
          '`port: 3000` and `targetPort: 8080`',
          '`nodePort: 8080` and `port: 3000`',
        ],
        answerIndex: 0,
        explanation: '`port` is what clients dial (`8080`), and `targetPort` is the port inside the container receiving forwarded traffic (`3000`).',
      },
    },
    {
      id: 'beg-08',
      slug: 'kubectl-essentials',
      number: 8,
      title: 'Your Daily `kubectl` Debugging Toolkit',
      summary: 'Master logs, describe, exec, port-forward, and events to solve issues fast.',
      durationMinutes: 10,
      xp: 150,
      objectives: [
        'Follow a calm 4-step debugging checklist for any unhealthy Pod.',
        'Tunnel private Services to your laptop with `kubectl port-forward`.',
        'Read crash logs from a restarting container using `--previous`.',
      ],
      plainEnglish: 'Learning to debug Kubernetes feels like being a detective with four pocket tools: `get` gives you the **roster**, `describe` reads the **incident report**, `logs` plays the **audio recording** from inside the app, and `port-forward` opens a **private peephole** straight from your laptop to a hidden container.',
      keyTerms: ['kubectl', 'pod', 'service', 'namespace'],
      sections: [
        {
          heading: 'The 4-Step Pod Triage Checklist',
          body: 'Next time a Pod looks unhappy (`Pending`, `ImagePullBackOff`, `CrashLoopBackOff`), run these four commands in order instead of guessing:',
          language: 'bash',
          code: `kubectl get pods
kubectl describe pod web-app-7d9f
kubectl logs web-app-7d9f --previous
kubectl port-forward svc/web-svc 8080:80`,
          breakdown: [
            { token: 'get pods', desc: 'Reveals status (`Pending`, `CrashLoopBackOff`, `Running`), readiness count (`1/1`), and restart tally.' },
            { token: 'describe pod ...', desc: 'Shows the Events log at the bottom—catches bad image names, missing Secrets, and node resource shortages.' },
            { token: 'logs ... --previous', desc: 'Pulls output from the container instance that *just crashed*, vital for `CrashLoopBackOff`.' },
            { token: 'port-forward svc/... 8080:80', desc: 'Securely maps `http://localhost:8080` on your laptop to port `80` of the private Service.' },
          ],
          callout: {
            type: 'info',
            title: 'Read the `READY` column!',
            text: '`Running` with `0/1` ready means the container started, **but** its `readinessProbe` has not passed—so Services will not send it traffic yet.',
          },
        },
        {
          heading: 'Quick Status Code Decoder',
          body: 'Every scary status message translates to a concrete, fixable cause:',
          table: {
            headers: ['Pod Status', 'What It Usually Means', 'First Command to Run'],
            rows: [
              ['`Pending`', 'Insufficient CPU/RAM, taint, or unbound PVC', '`kubectl describe pod <name>`'],
              ['`ImagePullBackOff`', 'Typo in image tag or missing registry pull secret', '`kubectl describe pod <name>`'],
              ['`CrashLoopBackOff`', 'App starts and exits immediately with an error', '`kubectl logs <name> --previous`'],
              ['`OOMKilled` (137)', 'Container exceeded its memory `limit`', '`kubectl describe pod <name>`'],
            ],
          },
        },
      ],
      proTip: 'Add `alias k=kubectl` in your shell profile (`~/.bashrc` or `~/.zshrc`) along with tab completion—it saves thousands of keystrokes every week.',
      dosAndDonts: {
        dos: [
          'Read the **Events** section at the very bottom of `kubectl describe` first.',
          'Use `kubectl logs --previous` whenever a container keeps restarting.',
          'Use `kubectl port-forward` for temporary local inspection instead of opening firewall ports.',
        ],
        donts: [
          'Do not delete Pods hoping errors vanish without checking logs or events first.',
          'Do not rely on `kubectl port-forward` to serve real end-user production traffic.',
          'Do not forget `-n <namespace>` when inspecting resources outside your active context.',
        ],
      },
      miniQuiz: {
        question: 'A Pod shows `STATUS: CrashLoopBackOff`. Which command shows the exact error printed right before it exited?',
        options: [
          '`kubectl logs <pod> --previous`',
          '`kubectl get nodes -o wide`',
          '`kubectl port-forward pod/<pod> 8080:80`',
        ],
        answerIndex: 0,
        explanation: '`--previous` fetches logs from the crashed previous container instance instead of the freshly booting one.',
      },
    },
    {
      id: 'beg-09',
      slug: 'pod-lifecycle-and-restarts',
      number: 9,
      title: 'The Pod Lifecycle: From `Pending` to `Succeeded`',
      summary: 'Understand Pod phases, container states, restart policies, and common Linux exit codes.',
      durationMinutes: 10,
      xp: 130,
      objectives: [
        'Trace a Pod through all five phases: `Pending`, `Running`, `Succeeded`, `Failed`, and `Unknown`.',
        'Choose the right `restartPolicy`: `Always`, `OnFailure`, or `Never`.',
        'Decode exit codes `0`, `1`, `137`, and `143` instantly when troubleshooting.',
      ],
      plainEnglish: 'Think of a Pod like a **package delivery journey**. First it waits at the warehouse for a truck (`Pending`). Next it drives down the highway (`Running`). Either it arrives safely (`Succeeded`), breaks down mid-route (`Failed`), or loses GPS signal (`Unknown`). Knowing which stage it is stuck in tells you immediately who to call.',
      keyTerms: ['pod', 'container', 'kubelet', 'job'],
      sections: [
        {
          heading: 'Decoding Phases & Linux Exit Codes',
          body: 'When a container stops, Linux hands Kubernetes a numeric **exit code** that reveals *why* it exited:',
          table: {
            headers: ['Exit Code', 'Plain-English Meaning', 'Usual Cause'],
            rows: [
              ['`0`', 'Clean exit (Success)', 'Batch script or Job finished normally'],
              ['`1`', 'Application error', 'Unhandled exception, typo, or missing env var'],
              ['`137`', 'Force-killed (`SIGKILL`)', 'Out of memory (`OOMKilled`) or failed grace period'],
              ['`143`', 'Graceful stop (`SIGTERM`)', 'Normal Pod shutdown, rollout, or scale-down'],
            ],
          },
          callout: {
            type: 'info',
            title: '3 Restart Policies',
            text: '`Always` is default for Deployments (web servers). `OnFailure` and `Never` are used by **Jobs** and **CronJobs** so finished tasks stop instead of looping forever.',
          },
        },
        {
          heading: 'Inspecting Container States & Exit Reasons',
          body: 'Use JSONPath or `describe pod` to see the exact `lastState` reason and exit code of a restarting container:',
          language: 'bash',
          code: `kubectl get pod api-server-4p1x -o jsonpath="{.status.phase}"
kubectl get pod api-server-4p1x -o jsonpath="{.status.containerStatuses[0].lastState.terminated.exitCode}"
kubectl describe pod api-server-4p1x`,
          breakdown: [
            { token: '.status.phase', desc: 'Prints the single high-level lifecycle phase (`Pending`, `Running`, `Succeeded`, `Failed`, or `Unknown`).' },
            { token: 'lastState.terminated.exitCode', desc: 'Shows the numeric exit code from the previous crash (`137` screams `OOMKilled`).' },
            { token: 'describe pod', desc: 'Displays the full human-readable state (`Waiting`, `Running`, or `Terminated`) plus Events.' },
          ],
        },
      ],
      proTip: 'Whenever you see exit code **`137`** during a crash loop, do not waste time searching application syntax errors first—check `limits.memory` immediately with `kubectl describe pod`.',
      dosAndDonts: {
        dos: [
          'Check both the **Pod phase** and individual **container state** (`Waiting`, `Running`, `Terminated`).',
          'Handle `SIGTERM` (code `143`) gracefully inside your application code.',
          'Set `restartPolicy: OnFailure` or `Never` for finite batch Jobs.',
        ],
        donts: [
          'Do not assume `STATUS: Running` means your app is healthy—check the `READY` column (`1/1`).',
          'Do not ignore rising `RESTARTS` counts just because a Pod currently says `Running`.',
          'Do not leave `restartPolicy: Always` on a one-off migration script.',
        ],
      },
      miniQuiz: {
        question: 'A container restarts repeatedly and `describe pod` reports **Exit Code `137` (`OOMKilled`)**. What happened?',
        options: [
          'It finished successfully',
          'It exceeded its memory limit and was killed by the Linux kernel',
          'Its YAML file used tabs instead of spaces',
        ],
        answerIndex: 1,
        explanation: 'Exit code `137` means `128 + 9 (SIGKILL)`—most commonly triggered when a container crosses its memory `limit`.',
      },
    },
    {
      id: 'beg-10',
      slug: 'multi-container-pods',
      number: 10,
      title: 'Multi-Container Pods: Sidecars & Init Containers',
      summary: 'Coordinate helper containers cleanly inside a single Pod without cramming apps together.',
      durationMinutes: 10,
      xp: 130,
      objectives: [
        'Explain the difference between an **init container** and a **sidecar container**.',
        'Share files safely between two containers in one Pod using an `emptyDir` volume.',
        'Read logs from one specific container inside a multi-container Pod.',
      ],
      plainEnglish: 'Imagine a food stall with a **prep cook** (`initContainer`) who arrives early, chops vegetables, checks the stove is hot, and leaves before opening. Once open, the **main chef** (app container) cooks while a **dishwasher** (**sidecar**) works beside them using the same sink (`emptyDir` volume) and street address (`localhost`).',
      keyTerms: ['init-container', 'sidecar', 'pod', 'container', 'volume'],
      sections: [
        {
          heading: 'Init Container + Sidecar Pattern (`multi.yaml`)',
          body: 'Init containers run **one by one to completion** before the main app even starts; sidecars run alongside the main container:',
          language: 'yaml',
          code: `apiVersion: v1
kind: Pod
metadata:
  name: web-with-helpers
spec:
  initContainers:
    - name: wait-for-db
      image: busybox:1.36
      command: ["sh", "-c", "echo Checking DB && sleep 2"]
  containers:
    - name: app
      image: nginx:1.27-alpine
      volumeMounts:
        - name: shared-logs
          mountPath: /var/log/app
    - name: log-shipper
      image: busybox:1.36
      command: ["sh", "-c", "tail -F /var/log/app/access.log"]
      volumeMounts:
        - name: shared-logs
          mountPath: /var/log/app
  volumes:
    - name: shared-logs
      emptyDir: {}`,
          breakdown: [
            { token: 'initContainers', desc: 'Must exit cleanly (`0`) in sequence before any regular container is started by `kubelet`.' },
            { token: 'containers[0] (app)', desc: 'Your primary application process serving user traffic.' },
            { token: 'containers[1] (log-shipper)', desc: 'Helper sidecar tailing logs written by the main app.' },
            { token: 'emptyDir: {}', desc: 'Creates a fast, shared temporary directory mounted into both containers.' },
          ],
        },
        {
          heading: 'Reading Logs from a Specific Container',
          body: 'If a Pod has more than one container, pass `-c <container-name>` so `kubectl` knows which stream you want:',
          language: 'bash',
          code: `kubectl logs web-with-helpers -c wait-for-db
kubectl logs web-with-helpers -c log-shipper
kubectl exec -it web-with-helpers -c app -- sh`,
          breakdown: [
            { token: '-c wait-for-db', desc: 'Reads stdout from the init container even after it has exited.' },
            { token: '-c log-shipper', desc: 'Targets the sidecar container instead of throwing an ambiguous-container error.' },
            { token: 'exec -it ... -c app -- sh', desc: 'Opens an interactive shell specifically inside the `app` container.' },
          ],
        },
      ],
      proTip: 'Use **init containers** for pre-flight checks ("wait until Postgres accepts connections") or pulling startup config. Never bundle two unrelated web apps into one Pod just to avoid making a second Deployment!',
      dosAndDonts: {
        dos: [
          'Keep init containers small, fast, and **idempotent** (safe to re-run on Pod restart).',
          'Use sidecars strictly for tightly coupled helpers (logging, mTLS proxies, secret sync).',
          'Pass `-c <name>` whenever inspecting logs or exec-ing into multi-container Pods.',
        ],
        donts: [
          'Do not put your database and frontend inside the same Pod—they cannot scale independently.',
          'Do not forget resource `requests` and `limits` on init and sidecar containers too.',
          'Do not let two containers bind to the exact same port inside one Pod (they share `localhost`!).',
        ],
      },
      miniQuiz: {
        question: 'When do **`initContainers`** run relative to the main application container inside a Pod?',
        options: [
          'After the main container shuts down',
          'In sequence to completion **before** the main container starts',
          'Only if the main container crashes',
        ],
        answerIndex: 1,
        explanation: 'Every init container must succeed (exit code `0`) one by one before `kubelet` launches the main containers.',
      },
    },
    {
      id: 'beg-11',
      slug: 'imperative-vs-declarative',
      number: 11,
      title: 'Imperative vs. Declarative: When to Use Each',
      summary: 'Combine fast CLI shortcuts with safe, Git-backed YAML workflows like a seasoned engineer.',
      durationMinutes: 9,
      xp: 120,
      objectives: [
        'Contrast imperative (`kubectl run/create/expose`) with declarative (`kubectl apply -f`).',
        'Preview live cluster changes safely with `kubectl diff -f`.',
        'Use `--dry-run=client -o yaml` to turn fast CLI commands into clean Git manifests.',
      ],
      plainEnglish: 'Imagine building IKEA furniture. **Imperative** is shouting step-by-step instructions: "Pick up screw A, turn it clockwise, now grab plank B." **Declarative** is handing over the **finished picture** (`app.yaml`): "Make the room look like this." Quick shouts work great for 2-minute tests; finished blueprints keep teams sane in production.',
      keyTerms: ['declarative', 'manifest', 'kubectl', 'gitops'],
      sections: [
        {
          heading: 'Side-by-Side Comparison',
          body: 'Great Kubernetes engineers are fluent in **both** styles and pick the right one for the moment:',
          table: {
            headers: ['Approach', 'Example Command', 'Best Used For'],
            rows: [
              ['**Imperative**', '`kubectl run tmp --image=busybox --rm -it`', 'Quick throwaway debug tests & timed exams'],
              ['**Hybrid Scaffold**', '`kubectl create deploy web --image=nginx --dry-run=client -o yaml`', 'Generating spotless starter YAML in 2 seconds'],
              ['**Declarative**', '`kubectl apply -f k8s/`', 'Production, team PR reviews, GitOps & repeatability'],
            ],
          },
        },
        {
          heading: 'Previewing Changes Before You Apply',
          body: '`kubectl diff` shows the exact red/green line diff against the live cluster without modifying anything:',
          language: 'bash',
          code: `kubectl create deploy demo --image=nginx:1.27-alpine --dry-run=client -o yaml > demo.yaml
kubectl diff -f demo.yaml
kubectl apply -f demo.yaml`,
          breakdown: [
            { token: '--dry-run=client -o yaml', desc: 'Uses imperative speed strictly to generate clean declarative YAML.' },
            { token: 'kubectl diff -f demo.yaml', desc: 'Compares your local file against live cluster state so you never deploy a surprise.' },
            { token: 'kubectl apply -f demo.yaml', desc: 'Idempotently creates or updates only the fields that changed.' },
          ],
        },
      ],
      proTip: 'Never mix manual `kubectl edit` on a resource that you also manage with `kubectl apply` or GitOps—your manual tweak will silently vanish on the very next sync.',
      dosAndDonts: {
        dos: [
          'Use `kubectl apply -f` + Git for every long-lived environment (dev, staging, prod).',
          'Run `kubectl diff -f` before applying risky changes to production.',
          'Use `--rm -it` on throwaway imperative debug Pods so they auto-delete on exit.',
        ],
        donts: [
          'Do not build production clusters using undocumented `kubectl create` shell commands.',
          'Do not rely on `kubectl edit` as your permanent configuration workflow.',
        ],
      },
      miniQuiz: {
        question: 'Which command previews the **exact difference** between your local YAML file and the live cluster without applying changes?',
        options: ['`kubectl diff -f app.yaml`', '`kubectl delete -f app.yaml`', '`kubectl rollout restart`'],
        answerIndex: 0,
        explanation: '`kubectl diff` compares your manifest against the live API object and outputs a clean unified diff safely.',
      },
    },
    {
      id: 'beg-12',
      slug: 'kubeconfig-and-contexts',
      number: 12,
      title: 'Managing Multiple Clusters with `kubeconfig` & Contexts',
      summary: 'Switch smoothly between local, staging, and prod—and never delete the wrong cluster again.',
      durationMinutes: 9,
      xp: 120,
      objectives: [
        'Explain the 3 building blocks inside `~/.kube/config`: `clusters`, `users`, and `contexts`.',
        'Switch active clusters and default namespaces cleanly with `kubectl config`.',
        'Override the target config file safely using `KUBECONFIG` or `--context`.',
      ],
      plainEnglish: 'Think of `kubeconfig` as your **smart keyring**. Each **cluster** is a house address (`prod-eu`, `dev-laptop`). Each **user** is your keycard. And a **context** is a labelled keychain tag pairing *one address + one keycard + one default room* (`namespace`). Always check the tag before unlocking the door!',
      keyTerms: ['kubeconfig', 'kubectl', 'cluster', 'namespace', 'api-server'],
      sections: [
        {
          heading: 'Daily Context Switching Commands',
          body: 'Stop typing `--namespace` and risking accidental commands on the wrong cluster:',
          language: 'bash',
          code: `kubectl config get-contexts
kubectl config current-context
kubectl config use-context kind-dev
kubectl config set-context --current --namespace=web-demo`,
          breakdown: [
            { token: 'get-contexts', desc: 'Lists every saved cluster context; the asterisk (`*`) marks your active target.' },
            { token: 'current-context', desc: 'Prints only the active context name—great for shell prompts (`kubectx`).' },
            { token: 'use-context kind-dev', desc: 'Switches your terminal session safely to the `kind-dev` cluster.' },
            { token: 'set-context --current --namespace=...', desc: 'Sets the default namespace for that context so you stop forgetting `-n`.' },
          ],
          callout: {
            type: 'warning',
            title: 'Protect your `~/.kube/config` file!',
            text: 'It contains client certificates or bearer tokens. Keep file permissions locked (`chmod 600 ~/.kube/config`) and **never** commit it to Git or share it in chat.',
          },
        },
      ],
      proTip: 'Pass `--context=staging` on individual commands whenever running destructive actions like `kubectl delete` so you stay explicit even if another terminal switched contexts.',
      dosAndDonts: {
        dos: [
          'Run `kubectl config current-context` before any delete, scale, or rollout command.',
          'Lock `~/.kube/config` permissions to owner-only (`chmod 600`).',
          'Display your active Kubernetes context in your shell prompt (e.g., `starship` or `kube-ps1`).',
        ],
        donts: [
          'Do not commit `kubeconfig` files to version control.',
          'Do not share a single `cluster-admin` kubeconfig across your entire engineering team.',
          'Do not keep production as your default context while practicing locally.',
        ],
      },
      miniQuiz: {
        question: 'Inside `~/.kube/config`, what does a **context** group together?',
        options: [
          'A `cluster` address, a `user` credential, and an optional default `namespace`',
          'A `Deployment`, a `Service`, and an `Ingress`',
          'CPU limits, memory limits, and storage disks',
        ],
        answerIndex: 0,
        explanation: 'A context binds together which cluster you talk to, which identity authenticates you, and which namespace is targeted by default.',
      },
    },
  ],
  commonMistakes: [
    {
      title: 'Mismatching Service `selector` and Pod `labels`',
      symptom: 'The app is `Running`, yet curling the Service returns `Connection refused` or times out.',
      fix: 'Run `kubectl get endpoints <svc>`. If `<none>` appears, compare `spec.selector` on the Service with `metadata.labels` on the Pod template character for character.',
    },
    {
      title: 'Using `:latest` image tags',
      symptom: 'Updates silently fail to roll out or different nodes run different versions of your code.',
      fix: 'Always tag container images explicitly (e.g., `myapp:1.4.2`) or pin by SHA256 digest.',
    },
    {
      title: 'Using Tabs instead of Spaces in YAML',
      symptom: '`kubectl apply` rejects the file with `yaml: line X: found character that cannot start any token`.',
      fix: 'Configure your editor to insert 2 spaces per Tab press for all `.yaml` / `.yml` files.',
    },
    {
      title: 'Deploying standalone Pods in production',
      symptom: 'When a node restarts or crashes, the Pod vanishes permanently with no replacement.',
      fix: 'Wrap stateless containers in a `Deployment` and stateful databases in a `StatefulSet`.',
    },
  ],
  interviewPrep: [
    {
      q: 'What is the difference between a Container and a Pod?',
      a: 'A container is a single isolated process bundle. A Pod is Kubernetes’s wrapper around one or more tightly coupled containers that share a network IP, ports, IPC, and storage volumes.',
    },
    {
      q: 'Explain what happens step-by-step when you run `kubectl apply -f deploy.yaml`.',
      a: '`kubectl` sends an HTTPS request to `kube-apiserver`, which authenticates, authorizes, validates, and saves the object in `etcd`. The Deployment controller notices the desired replica count, creates a ReplicaSet, which creates Pods. `kube-scheduler` assigns nodes to those Pods, and each node’s `kubelet` pulls the image and starts the container.',
    },
    {
      q: 'How does a `ClusterIP` Service differ from `NodePort` and `LoadBalancer`?',
      a: '`ClusterIP` is internal-only via a cluster virtual IP and CoreDNS. `NodePort` additionally opens port `30000–32767` on every node. `LoadBalancer` provisions a cloud external load balancer forwarding public traffic into the cluster.',
    },
    {
      q: 'Why is `kubectl rollout undo` so fast?',
      a: 'Deployments retain previous ReplicaSets scaled down to `0` replicas rather than deleting them immediately, so rolling back simply scales the old ReplicaSet back up and the new one down.',
    },
  ],
};
