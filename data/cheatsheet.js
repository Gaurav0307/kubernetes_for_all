'use strict';

module.exports = [
  // Cluster & Context
  { id: 'cs-01', category: 'Cluster & Context', command: 'kubectl cluster-info', description: 'Show control plane and CoreDNS endpoint URLs', example: 'kubectl cluster-info' },
  { id: 'cs-02', category: 'Cluster & Context', command: 'kubectl version --client', description: 'Print the installed kubectl client version', example: 'kubectl version --client' },
  { id: 'cs-03', category: 'Cluster & Context', command: 'kubectl config get-contexts', description: 'List all available clusters and active context', example: 'kubectl config get-contexts' },
  { id: 'cs-04', category: 'Cluster & Context', command: 'kubectl config current-context', description: 'Display the currently active cluster context', example: 'kubectl config current-context' },
  { id: 'cs-05', category: 'Cluster & Context', command: 'kubectl config use-context <ctx>', description: 'Switch kubectl to another cluster context', example: 'kubectl config use-context kind-dev' },
  { id: 'cs-06', category: 'Cluster & Context', command: 'kubectl config set-context --current --namespace=<ns>', description: 'Set your default namespace so you stop typing `-n`', example: 'kubectl config set-context --current --namespace=demo' },
  { id: 'cs-07', category: 'Cluster & Context', command: 'kubectl api-resources', description: 'List all API resource names, shortnames, and scope', example: 'kubectl api-resources --namespaced=true' },
  { id: 'cs-08', category: 'Cluster & Context', command: 'kubectl explain <resource.field>', description: 'Read official field documentation right in your terminal', example: 'kubectl explain deployment.spec.strategy' },

  // Nodes & Namespaces
  { id: 'cs-09', category: 'Nodes & Namespaces', command: 'kubectl get nodes -o wide', description: 'List nodes with internal IP, OS, kernel, and runtime', example: 'kubectl get nodes -o wide' },
  { id: 'cs-10', category: 'Nodes & Namespaces', command: 'kubectl describe node <node>', description: 'Inspect capacity, allocatable resources, taints, and events', example: 'kubectl describe node worker-1' },
  { id: 'cs-11', category: 'Nodes & Namespaces', command: 'kubectl top nodes', description: 'Show live CPU and memory usage per node', example: 'kubectl top nodes' },
  { id: 'cs-12', category: 'Nodes & Namespaces', command: 'kubectl cordon <node>', description: 'Mark a node unschedulable before maintenance', example: 'kubectl cordon worker-2' },
  { id: 'cs-13', category: 'Nodes & Namespaces', command: 'kubectl drain <node> --ignore-daemonsets --delete-emptydir-data', description: 'Safely evict Pods off a node for upgrades', example: 'kubectl drain worker-2 --ignore-daemonsets --delete-emptydir-data' },
  { id: 'cs-14', category: 'Nodes & Namespaces', command: 'kubectl uncordon <node>', description: 'Allow new Pods to schedule on the node again', example: 'kubectl uncordon worker-2' },
  { id: 'cs-15', category: 'Nodes & Namespaces', command: 'kubectl taint nodes <node> key=value:NoSchedule', description: 'Add a scheduling taint to a dedicated node', example: 'kubectl taint nodes gpu-1 gpu=true:NoSchedule' },
  { id: 'cs-16', category: 'Nodes & Namespaces', command: 'kubectl get namespaces', description: 'List all namespaces in the cluster', example: 'kubectl get ns' },
  { id: 'cs-17', category: 'Nodes & Namespaces', command: 'kubectl create namespace <ns>', description: 'Create a new logical workspace namespace', example: 'kubectl create namespace staging' },

  // Pods & Debugging
  { id: 'cs-18', category: 'Pods & Debugging', command: 'kubectl get pods -A -o wide', description: 'Show every Pod across all namespaces with Node and IP', example: 'kubectl get pods -A -o wide' },
  { id: 'cs-19', category: 'Pods & Debugging', command: 'kubectl get pods -l app=<name> -w', description: 'Watch matching Pods update status live', example: 'kubectl get pods -l app=web -w' },
  { id: 'cs-20', category: 'Pods & Debugging', command: 'kubectl describe pod <pod>', description: 'Read Pod events, pull errors, probes, and mounts', example: 'kubectl describe pod web-7d9f' },
  { id: 'cs-21', category: 'Pods & Debugging', command: 'kubectl logs <pod> -f --tail=100', description: 'Stream the last 100 log lines of a Pod', example: 'kubectl logs web-7d9f -f --tail=100' },
  { id: 'cs-22', category: 'Pods & Debugging', command: 'kubectl logs <pod> --previous', description: 'View logs from the crashed previous container instance', example: 'kubectl logs api-crash --previous' },
  { id: 'cs-23', category: 'Pods & Debugging', command: 'kubectl logs <pod> -c <container>', description: 'Read logs from a specific sidecar or init container', example: 'kubectl logs web-7d9f -c sidecar' },
  { id: 'cs-24', category: 'Pods & Debugging', command: 'kubectl exec -it <pod> -- sh', description: 'Open an interactive shell inside a running container', example: 'kubectl exec -it web-7d9f -- sh' },
  { id: 'cs-25', category: 'Pods & Debugging', command: 'kubectl debug -it <pod> --image=busybox --target=<c>', description: 'Attach an ephemeral debug container to a slim image', example: 'kubectl debug -it api-1 --image=nicolaka/netshoot' },
  { id: 'cs-26', category: 'Pods & Debugging', command: 'kubectl port-forward pod/<pod> 8080:80', description: 'Tunnel a local port directly to a private Pod port', example: 'kubectl port-forward pod/web-7d9f 8080:80' },
  { id: 'cs-27', category: 'Pods & Debugging', command: 'kubectl top pods --sort-by=memory', description: 'Rank running Pods by current memory consumption', example: 'kubectl top pods -n prod --sort-by=memory' },
  { id: 'cs-28', category: 'Pods & Debugging', command: 'kubectl get events --sort-by=.lastTimestamp', description: 'Inspect cluster events chronologically to spot failures', example: 'kubectl get events --sort-by=.lastTimestamp' },
  { id: 'cs-29', category: 'Pods & Debugging', command: 'kubectl run tmp-shell --rm -it --image=curlimages/curl -- sh', description: 'Launch a throwaway Pod to test DNS and HTTP inside the cluster', example: 'kubectl run dns-test --rm -it --image=busybox -- nslookup web' },

  // Deployments & Rollouts
  { id: 'cs-30', category: 'Deployments & Rollouts', command: 'kubectl apply -f <file.yaml>', description: 'Create or update resources declaratively from YAML', example: 'kubectl apply -f k8s/deployment.yaml' },
  { id: 'cs-31', category: 'Deployments & Rollouts', command: 'kubectl diff -f <file.yaml>', description: 'Preview exact changes before applying to the cluster', example: 'kubectl diff -f k8s/deployment.yaml' },
  { id: 'cs-32', category: 'Deployments & Rollouts', command: 'kubectl create deploy <name> --image=<img> --dry-run=client -o yaml', description: 'Scaffold a clean Deployment YAML without creating it', example: 'kubectl create deploy web --image=nginx:1.27 --dry-run=client -o yaml' },
  { id: 'cs-33', category: 'Deployments & Rollouts', command: 'kubectl scale deploy/<name> --replicas=<n>', description: 'Scale the replica count of a Deployment immediately', example: 'kubectl scale deploy/web --replicas=5' },
  { id: 'cs-34', category: 'Deployments & Rollouts', command: 'kubectl set image deploy/<name> <c>=<img:tag>', description: 'Update container image to trigger a rolling update', example: 'kubectl set image deploy/web nginx=nginx:1.27.3' },
  { id: 'cs-35', category: 'Deployments & Rollouts', command: 'kubectl rollout status deploy/<name>', description: 'Watch a rolling update until all Pods are ready', example: 'kubectl rollout status deploy/web' },
  { id: 'cs-36', category: 'Deployments & Rollouts', command: 'kubectl rollout history deploy/<name>', description: 'List stored revision numbers for rollbacks', example: 'kubectl rollout history deploy/web' },
  { id: 'cs-37', category: 'Deployments & Rollouts', command: 'kubectl rollout undo deploy/<name>', description: 'Roll back a broken Deployment to the previous revision', example: 'kubectl rollout undo deploy/web' },
  { id: 'cs-38', category: 'Deployments & Rollouts', command: 'kubectl rollout restart deploy/<name>', description: 'Trigger a zero-downtime restart (e.g. after ConfigMap edit)', example: 'kubectl rollout restart deploy/web' },
  { id: 'cs-39', category: 'Deployments & Rollouts', command: 'kubectl delete -f <file.yaml>', description: 'Remove every resource defined in a YAML file', example: 'kubectl delete -f k8s/deployment.yaml' },

  // Networking & Services
  { id: 'cs-40', category: 'Networking & Services', command: 'kubectl get svc,endpoints,ingress', description: 'Inspect Services, matching Pod IPs, and Ingress rules together', example: 'kubectl get svc,endpoints,ingress' },
  { id: 'cs-41', category: 'Networking & Services', command: 'kubectl expose deploy/<name> --port=80 --target-port=8080', description: 'Quickly generate a ClusterIP Service for a Deployment', example: 'kubectl expose deploy/api --port=80 --target-port=8080' },
  { id: 'cs-42', category: 'Networking & Services', command: 'kubectl port-forward svc/<name> 8080:80', description: 'Forward local port 8080 to a cluster Service', example: 'kubectl port-forward svc/api 8080:80' },
  { id: 'cs-43', category: 'Networking & Services', command: 'kubectl describe ingress <name>', description: 'Check host/path routing rules, TLS, and backend health', example: 'kubectl describe ingress app-ingress' },
  { id: 'cs-44', category: 'Networking & Services', command: 'kubectl get networkpolicy', description: 'List firewall policies restricting Pod-to-Pod traffic', example: 'kubectl get netpol -n prod' },

  // Config & Storage
  { id: 'cs-45', category: 'Config & Storage', command: 'kubectl create configmap <name> --from-literal=KEY=VAL', description: 'Create a ConfigMap directly from key-value pairs', example: 'kubectl create cm app-cfg --from-literal=LOG_LEVEL=info' },
  { id: 'cs-46', category: 'Config & Storage', command: 'kubectl create configmap <name> --from-file=<path>', description: 'Store an entire config file inside a ConfigMap', example: 'kubectl create cm nginx-cfg --from-file=default.conf' },
  { id: 'cs-47', category: 'Config & Storage', command: 'kubectl create secret generic <name> --from-literal=PASS=<pw>', description: 'Create a Secret without writing plaintext into YAML', example: 'kubectl create secret generic db-secret --from-literal=DB_USER=app' },
  { id: 'cs-48', category: 'Config & Storage', command: 'kubectl get secret <name> -o jsonpath="{.data.KEY}" | base64 -d', description: 'Decode a single base64 Secret value for verification', example: 'kubectl get secret db-secret -o jsonpath="{.data.DB_USER}" | base64 -d' },
  { id: 'cs-49', category: 'Config & Storage', command: 'kubectl get pv,pvc,storageclass', description: 'Inspect disks, claims, and dynamic StorageClasses', example: 'kubectl get pv,pvc,sc' },
  { id: 'cs-50', category: 'Config & Storage', command: 'kubectl describe pvc <name>', description: 'Diagnose why a PVC is stuck in Pending state', example: 'kubectl describe pvc pg-data-0' },

  // Security & RBAC
  { id: 'cs-51', category: 'Security & RBAC', command: 'kubectl auth can-i <verb> <resource>', description: 'Verify if your current identity can perform an action', example: 'kubectl auth can-i delete pods -n prod' },
  { id: 'cs-52', category: 'Security & RBAC', command: 'kubectl auth can-i --as=system:serviceaccount:<ns>:<sa> get secrets', description: 'Impersonate a ServiceAccount to audit least privilege', example: 'kubectl auth can-i --as=system:serviceaccount:default:api get secrets' },
  { id: 'cs-53', category: 'Security & RBAC', command: 'kubectl get roles,rolebindings -n <ns>', description: 'List namespace-scoped RBAC roles and bindings', example: 'kubectl get roles,rolebindings -n prod' },
  { id: 'cs-54', category: 'Security & RBAC', command: 'kubectl get clusterroles,clusterrolebindings', description: 'Audit cluster-wide administrative permissions', example: 'kubectl get clusterrolebindings' },
  { id: 'cs-55', category: 'Security & RBAC', command: 'kubectl label ns <ns> pod-security.kubernetes.io/enforce=restricted', description: 'Enforce strict Pod Security Admission on a namespace', example: 'kubectl label ns prod pod-security.kubernetes.io/enforce=restricted' },

  // Scaling, Helm & JSONPath
  { id: 'cs-56', category: 'Scaling & Helm', command: 'kubectl autoscale deploy/<name> --min=2 --max=10 --cpu-percent=70', description: 'Create an HPA scaling Pods automatically on CPU load', example: 'kubectl autoscale deploy/web --min=2 --max=10 --cpu-percent=70' },
  { id: 'cs-57', category: 'Scaling & Helm', command: 'kubectl get hpa -w', description: 'Monitor current vs. target utilization and replica counts', example: 'kubectl get hpa -w' },
  { id: 'cs-58', category: 'Scaling & Helm', command: 'kubectl get pdb', description: 'Check PodDisruptionBudgets protecting uptime during drains', example: 'kubectl get pdb -n prod' },
  { id: 'cs-59', category: 'Scaling & Helm', command: 'helm upgrade --install <rel> <chart> -f values.yaml', description: 'Install or upgrade a Helm release idempotently', example: 'helm upgrade --install my-app ./chart -f values-prod.yaml' },
  { id: 'cs-60', category: 'Scaling & Helm', command: 'helm rollback <rel> <rev>', description: 'Revert a Helm release cleanly to an earlier revision', example: 'helm rollback my-app 1' },
  { id: 'cs-61', category: 'Scaling & Helm', command: 'kubectl get pods -o custom-columns=NAME:.metadata.name,IP:.status.podIP,NODE:.spec.nodeName', description: 'Print a custom table using JSONPath columns', example: 'kubectl get pods -o custom-columns=NAME:.metadata.name,STATUS:.status.phase' },
  { id: 'cs-62', category: 'Scaling & Helm', command: 'kubectl apply -k overlays/prod', description: 'Render and apply a Kustomize overlay directory', example: 'kubectl apply -k k8s/overlays/prod' },

  // Lifecycle, Multi-Container & Contexts
  { id: 'cs-63', category: 'Pods & Debugging', command: 'kubectl get pod <pod> -o jsonpath="{.status.containerStatuses[0].lastState.terminated.exitCode}"', description: 'Read exact previous container exit code (`137` = OOMKilled)', example: 'kubectl get pod api-1 -o jsonpath="{.status.containerStatuses[0].lastState.terminated.exitCode}"' },
  { id: 'cs-64', category: 'Pods & Debugging', command: 'kubectl logs <pod> -c <init-or-sidecar>', description: 'Stream logs from a specific init or sidecar container', example: 'kubectl logs web-with-helpers -c wait-for-db' },
  { id: 'cs-65', category: 'Pods & Debugging', command: 'kubectl exec -it <pod> -c <container> -- sh', description: 'Open a shell inside a chosen container of a multi-container Pod', example: 'kubectl exec -it web-with-helpers -c app -- sh' },
  { id: 'cs-66', category: 'Cluster & Context', command: 'kubectl config rename-context <old> <new>', description: 'Give long cloud context names clean human-friendly aliases', example: 'kubectl config rename-context arn:aws:eks:us-east-1:prod prod-eks' },
  { id: 'cs-67', category: 'Cluster & Context', command: 'kubectl --context=<ctx> get pods', description: 'Run a single command against a different cluster safely', example: 'kubectl --context=staging get pods' },
  { id: 'cs-68', category: 'Cluster & Context', command: 'chmod 600 ~/.kube/config', description: 'Lock kubeconfig file permissions to owner-only', example: 'chmod 600 ~/.kube/config' },

  // Quotas, Gateway API & Production Ops
  { id: 'cs-69', category: 'Config & Storage', command: 'kubectl describe resourcequota -n <ns>', description: 'Compare namespace CPU, RAM & Pod limits vs current usage', example: 'kubectl describe resourcequota -n team-a' },
  { id: 'cs-70', category: 'Config & Storage', command: 'kubectl describe limitrange -n <ns>', description: 'View default container requests/limits injected in namespace', example: 'kubectl describe limitrange -n team-a' },
  { id: 'cs-71', category: 'Networking & Services', command: 'kubectl get gateway,httproute -A', description: 'Inspect modern Gateway API listeners and HTTP routes', example: 'kubectl get gateway,httproute -A' },
  { id: 'cs-72', category: 'Networking & Services', command: 'kubectl describe httproute <name>', description: 'Verify weighted canary splits and parent Gateway binding', example: 'kubectl describe httproute shop-route' },
  { id: 'cs-73', category: 'Security & RBAC', command: 'kubectl get clusterpolicies', description: 'List installed Kyverno policy-as-code admission rules', example: 'kubectl get clusterpolicies' },
  { id: 'cs-74', category: 'Security & RBAC', command: 'kubectl get policyreports -A', description: 'Inspect Audit-mode policy violations across namespaces', example: 'kubectl get policyreports -A' },
  { id: 'cs-75', category: 'Security & RBAC', command: 'kubectl get validatingwebhookconfigurations', description: 'Audit external webhooks intercepting API writes', example: 'kubectl get validatingwebhookconfigurations' },
  { id: 'cs-76', category: 'Cluster & Context', command: 'ETCDCTL_API=3 etcdctl snapshot save /backup/etcd.db --endpoints=https://127.0.0.1:2379', description: 'Save an etcd cluster state snapshot before upgrades', example: 'ETCDCTL_API=3 etcdctl snapshot save /backup/etcd.db --endpoints=https://127.0.0.1:2379' },
  { id: 'cs-77', category: 'Cluster & Context', command: 'ETCDCTL_API=3 etcdctl snapshot status /backup/etcd.db --write-out=table', description: 'Verify snapshot hash, revision, and key count', example: 'ETCDCTL_API=3 etcdctl snapshot status /backup/etcd.db --write-out=table' },
  { id: 'cs-78', category: 'Scaling & Helm', command: 'kubectl describe node <node> | grep -A 6 "Allocated resources"', description: 'Compare reserved requests vs real usage to spot wasted cost', example: 'kubectl describe node worker-1 | grep -A 6 "Allocated resources"' },
];
