'use strict';

module.exports = [
  {
    id: 'proj-beginner',
    level: 'Beginner',
    badge: 'Project 01',
    xp: 250,
    estimatedTime: '35 min',
    title: 'Deploy & Scale Your First Web App',
    summary: 'Launch a self-healing NGINX site inside an isolated namespace, expose it via a ClusterIP Service, test it with `port-forward`, and practice a zero-downtime rolling update and rollback.',
    goals: [
      'Create a dedicated `web-demo` namespace',
      'Write declarative `Deployment` and `Service` YAML manifests',
      'Verify Pods and Services locally using `kubectl port-forward`',
      'Scale replicas from 1 to 3 and roll back a simulated bad image tag',
    ],
    steps: [
      {
        title: '1. Create an isolated namespace',
        description: 'Keeping each demo app inside its own namespace avoids cluttering `default` and makes cleanup a single command.',
        code: `kubectl create namespace web-demo
kubectl config set-context --current --namespace=web-demo`,
        language: 'bash',
      },
      {
        title: '2. Define a declarative Deployment & Service',
        description: 'Save this as `web-app.yaml`. Notice how the Service `selector` (`app: hello-web`) matches the Pod template `labels` verbatim.',
        code: `apiVersion: apps/v1
kind: Deployment
metadata:
  name: hello-web
  labels:
    app: hello-web
spec:
  replicas: 3
  selector:
    matchLabels:
      app: hello-web
  template:
    metadata:
      labels:
        app: hello-web
    spec:
      containers:
        - name: nginx
          image: nginx:1.27-alpine
          ports:
            - containerPort: 80
---
apiVersion: v1
kind: Service
metadata:
  name: hello-web-svc
spec:
  type: ClusterIP
  selector:
    app: hello-web
  ports:
    - port: 80
      targetPort: 80`,
        language: 'yaml',
      },
      {
        title: '3. Apply, verify, and tunnel traffic locally',
        description: 'Apply the manifest, wait for all 3 replicas to turn `Running`, and forward local port `8080` to the internal Service.',
        code: `kubectl apply -f web-app.yaml
kubectl get pods,svc -l app=hello-web
kubectl port-forward svc/hello-web-svc 8080:80`,
        language: 'bash',
      },
      {
        title: '4. Practice a rolling update & instant rollback',
        description: 'Trigger a bad image tag, inspect the rollout pause, then undo cleanly back to the working version.',
        code: `kubectl set image deploy/hello-web nginx=nginx:broken-tag
kubectl rollout status deploy/hello-web --timeout=30s
kubectl rollout undo deploy/hello-web
kubectl rollout status deploy/hello-web`,
        language: 'bash',
      },
      {
        title: '5. Verify & clean up on a real cluster',
        description: 'Confirm rollout health and remove the lab namespace neatly when finished on `kind`, `k3d`, or `minikube`.',
        code: `kubectl rollout history deploy/hello-web -n web-demo
kubectl delete namespace web-demo`,
        language: 'bash',
      },
    ],
  },
  {
    id: 'proj-intermediate',
    level: 'Intermediate',
    badge: 'Project 02',
    xp: 400,
    estimatedTime: '60 min',
    title: 'Full-Stack App: API + PostgreSQL + Ingress',
    summary: 'Wire a stateless REST API to a `StatefulSet` database with persistent storage, `ConfigMap`, `Secret`, health probes, resource bounds, and an HTTP `Ingress` router.',
    goals: [
      'Separate configuration (`ConfigMap`) from credentials (`Secret`)',
      'Persist database files with a `StatefulSet` and `volumeClaimTemplates`',
      'Protect the API with `readinessProbe`, `livenessProbe`, and CPU/RAM requests & limits',
      'Expose the API externally through an `Ingress` rule',
    ],
    steps: [
      {
        title: '1. Create ConfigMap and Secret',
        description: 'Never bake database hosts or passwords inside container images. Put non-sensitive settings in a ConfigMap and credentials in a Secret.',
        code: `kubectl create namespace shop
kubectl create configmap api-config -n shop \\
  --from-literal=NODE_ENV=production \\
  --from-literal=DB_HOST=postgres-0.postgres.shop.svc.cluster.local
kubectl create secret generic db-creds -n shop \\
  --from-literal=POSTGRES_DB=shopdb \\
  --from-literal=POSTGRES_USER=shopuser \\
  --from-literal=POSTGRES_PASSWORD=change-me-in-vault`,
        language: 'bash',
      },
      {
        title: '2. Deploy PostgreSQL as a StatefulSet',
        description: 'A headless Service (`clusterIP: None`) gives each database Pod a predictable DNS name (`postgres-0.postgres`).',
        code: `apiVersion: v1
kind: Service
metadata:
  name: postgres
  namespace: shop
spec:
  clusterIP: None
  selector:
    app: postgres
  ports:
    - port: 5432
---
apiVersion: apps/v1
kind: StatefulSet
metadata:
  name: postgres
  namespace: shop
spec:
  serviceName: postgres
  replicas: 1
  selector:
    matchLabels:
      app: postgres
  template:
    metadata:
      labels:
        app: postgres
    spec:
      containers:
        - name: postgres
          image: postgres:16-alpine
          ports:
            - containerPort: 5432
          envFrom:
            - secretRef:
                name: db-creds
          volumeMounts:
            - name: pgdata
              mountPath: /var/lib/postgresql/data
  volumeClaimTemplates:
    - metadata:
        name: pgdata
      spec:
        accessModes: ["ReadWriteOnce"]
        resources:
          requests:
            storage: 5Gi`,
        language: 'yaml',
      },
      {
        title: '3. Expose the API with probes, limits, and Ingress',
        description: 'Apply your API Deployment with `readinessProbe` + `resources`, then map `shop.local/api` through an Ingress resource.',
        code: `apiVersion: networking.k8s.io/v1
kind: Ingress
metadata:
  name: shop-ingress
  namespace: shop
  annotations:
    nginx.ingress.kubernetes.io/ssl-redirect: "true"
spec:
  ingressClassName: nginx
  rules:
    - host: shop.local
      http:
        paths:
          - path: /api
            pathType: Prefix
            backend:
              service:
                name: shop-api
                port:
                  number: 80`,
        language: 'yaml',
      },
      {
        title: '4. Verify PVC binding & clean up',
        description: 'Inspect bound storage, Ingress routing, and remove the `shop` namespace once you finish testing.',
        code: `kubectl get statefulset,pvc,ingress -n shop
kubectl delete namespace shop`,
        language: 'bash',
      },
    ],
  },
  {
    id: 'proj-production',
    level: 'Advanced',
    badge: 'Project 03',
    xp: 600,
    estimatedTime: '90 min',
    title: 'Production-Hardened VPS Cluster Blueprint',
    summary: 'Harden a real workload on a lightweight `k3s` VPS cluster with least-privilege RBAC, default-deny `NetworkPolicy`, restricted `SecurityContext`, `HPA`, and a `PodDisruptionBudget`.',
    goals: [
      'Enforce zero-trust Pod networking with a default-deny `NetworkPolicy`',
      'Harden containers: non-root, read-only root filesystem, dropped Linux capabilities',
      'Guarantee uptime during upgrades with a `PodDisruptionBudget` and `HPA`',
      'Audit effective permissions using `kubectl auth can-i --as=...`',
    ],
    steps: [
      {
        title: '1. Enforce Pod Security Admission & default-deny networking',
        description: 'Lock down the `prod` namespace so insecure Pods are rejected at admission time and only explicitly allowed traffic flows.',
        code: `kubectl create namespace prod
kubectl label namespace prod pod-security.kubernetes.io/enforce=restricted
---
apiVersion: networking.k8s.io/v1
kind: NetworkPolicy
metadata:
  name: default-deny-all
  namespace: prod
spec:
  podSelector: {}
  policyTypes:
    - Ingress
    - Egress`,
        language: 'yaml',
      },
      {
        title: '2. Dedicated ServiceAccount + hardened container spec',
        description: 'Disable automatic API token mounting when your app does not query Kubernetes itself, and strip all Linux capabilities.',
        code: `apiVersion: v1
kind: ServiceAccount
metadata:
  name: payments-sa
  namespace: prod
automountServiceAccountToken: false
---
# Snippet inside Pod spec:
securityContext:
  runAsNonRoot: true
  runAsUser: 10001
  fsGroup: 10001
  seccompProfile:
    type: RuntimeDefault
containers:
  - name: payments
    image: ghcr.io/example/payments:2.4.1
    securityContext:
      allowPrivilegeEscalation: false
      readOnlyRootFilesystem: true
      capabilities:
        drop: ["ALL"]`,
        language: 'yaml',
      },
      {
        title: '3. Add Autoscaling (HPA) & PodDisruptionBudget (PDB)',
        description: 'Prevent node drains from taking all replicas offline while allowing traffic bursts to scale automatically from 3 to 12 Pods.',
        code: `apiVersion: policy/v1
kind: PodDisruptionBudget
metadata:
  name: payments-pdb
  namespace: prod
spec:
  minAvailable: 2
  selector:
    matchLabels:
      app: payments
---
apiVersion: autoscaling/v2
kind: HorizontalPodAutoscaler
metadata:
  name: payments-hpa
  namespace: prod
spec:
  scaleTargetRef:
    apiVersion: apps/v1
    kind: Deployment
    name: payments
  minReplicas: 3
  maxReplicas: 12
  metrics:
    - type: Resource
      resource:
        name: cpu
        target:
          type: Utilization
          averageUtilization: 70`,
        language: 'yaml',
      },
      {
        title: '4. Audit RBAC before go-live & tear down',
        description: 'Verify your app identity cannot read Secrets or delete Pods, keeping blast radius tiny—then remove `prod` when done testing.',
        code: `kubectl auth can-i get secrets -n prod --as=system:serviceaccount:prod:payments-sa
kubectl auth can-i delete pods -n prod --as=system:serviceaccount:prod:payments-sa
kubectl get pdb,hpa,netpol -n prod
kubectl delete namespace prod`,
        language: 'bash',
      },
    ],
  },
];
