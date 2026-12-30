'use strict';

(function (global) {
  const SVG_DIAGRAMS = {
    'cluster-architecture': {
      title: 'Cluster Architecture Map (Control Plane vs. Worker Nodes)',
      caption: 'Every kubectl command enters through kube-apiserver — only kube-apiserver talks directly to etcd.',
      svg: `
<svg viewBox="0 0 820 260" class="lesson-svg" role="img" aria-label="Kubernetes control plane and worker nodes architecture diagram">
  <rect x="12" y="14" width="350" height="232" rx="16" fill="rgba(50,108,229,0.12)" stroke="#326ce5" stroke-width="2"/>
  <text x="187" y="42" text-anchor="middle" fill="#60a5fa" font-size="14" font-weight="800">CONTROL PLANE (THE BRAIN)</text>
  <rect x="34" y="60" width="144" height="58" rx="10" fill="var(--surface-2)" stroke="#38bdf8" stroke-width="1.5"/>
  <text x="106" y="86" text-anchor="middle" fill="var(--text)" font-size="13" font-weight="700">kube-apiserver</text>
  <text x="106" y="105" text-anchor="middle" fill="var(--text-muted)" font-size="11">Front Door (HTTPS)</text>
  <rect x="196" y="60" width="144" height="58" rx="10" fill="var(--surface-2)" stroke="#10b981" stroke-width="1.5"/>
  <text x="268" y="86" text-anchor="middle" fill="var(--text)" font-size="13" font-weight="700">etcd</text>
  <text x="268" y="105" text-anchor="middle" fill="var(--text-muted)" font-size="11">Source of Truth DB</text>
  <rect x="34" y="142" width="144" height="58" rx="10" fill="var(--surface-2)" stroke="#8b5cf6" stroke-width="1.5"/>
  <text x="106" y="168" text-anchor="middle" fill="var(--text)" font-size="13" font-weight="700">kube-scheduler</text>
  <text x="106" y="187" text-anchor="middle" fill="var(--text-muted)" font-size="11">Picks Best Node</text>
  <rect x="196" y="142" width="144" height="58" rx="10" fill="var(--surface-2)" stroke="#f59e0b" stroke-width="1.5"/>
  <text x="268" y="168" text-anchor="middle" fill="var(--text)" font-size="13" font-weight="700">controller-mgr</text>
  <text x="268" y="187" text-anchor="middle" fill="var(--text-muted)" font-size="11">Healing Loops</text>
  <line x1="178" y1="89" x2="196" y2="89" stroke="#10b981" stroke-width="2.5"/>
  <line x1="106" y1="118" x2="106" y2="142" stroke="#8b5cf6" stroke-width="2"/>
  <line x1="150" y1="118" x2="230" y2="142" stroke="#f59e0b" stroke-width="2"/>

  <line x1="362" y1="100" x2="458" y2="100" stroke="#38bdf8" stroke-width="3" stroke-dasharray="6 4"/>
  <line x1="362" y1="168" x2="458" y2="168" stroke="#38bdf8" stroke-width="3" stroke-dasharray="6 4"/>
  <text x="410" y="90" text-anchor="middle" fill="#38bdf8" font-size="11" font-weight="700">WATCH / SYNC</text>

  <rect x="458" y="14" width="350" height="108" rx="16" fill="rgba(16,185,129,0.1)" stroke="#10b981" stroke-width="2"/>
  <text x="633" y="38" text-anchor="middle" fill="#34d399" font-size="13" font-weight="800">WORKER NODE 1 (THE MUSCLE)</text>
  <rect x="478" y="50" width="96" height="54" rx="8" fill="var(--surface-2)" stroke="var(--border-strong)"/>
  <text x="526" y="74" text-anchor="middle" fill="var(--text)" font-size="12" font-weight="700">kubelet</text>
  <text x="526" y="91" text-anchor="middle" fill="var(--text-muted)" font-size="10">Runs Pods</text>
  <rect x="585" y="50" width="96" height="54" rx="8" fill="var(--surface-2)" stroke="var(--border-strong)"/>
  <text x="633" y="74" text-anchor="middle" fill="var(--text)" font-size="12" font-weight="700">kube-proxy</text>
  <text x="633" y="91" text-anchor="middle" fill="var(--text-muted)" font-size="10">Svc Routing</text>
  <rect x="692" y="50" width="96" height="54" rx="8" fill="rgba(50,108,229,0.22)" stroke="#60a5fa"/>
  <text x="740" y="74" text-anchor="middle" fill="var(--text)" font-size="12" font-weight="700">Pods</text>
  <text x="740" y="91" text-anchor="middle" fill="var(--text-muted)" font-size="10">Containers</text>

  <rect x="458" y="138" width="350" height="108" rx="16" fill="rgba(16,185,129,0.1)" stroke="#10b981" stroke-width="2"/>
  <text x="633" y="162" text-anchor="middle" fill="#34d399" font-size="13" font-weight="800">WORKER NODE 2 (THE MUSCLE)</text>
  <rect x="478" y="174" width="96" height="54" rx="8" fill="var(--surface-2)" stroke="var(--border-strong)"/>
  <text x="526" y="198" text-anchor="middle" fill="var(--text)" font-size="12" font-weight="700">kubelet</text>
  <text x="526" y="215" text-anchor="middle" fill="var(--text-muted)" font-size="10">Runs Pods</text>
  <rect x="585" y="174" width="96" height="54" rx="8" fill="var(--surface-2)" stroke="var(--border-strong)"/>
  <text x="633" y="198" text-anchor="middle" fill="var(--text)" font-size="12" font-weight="700">kube-proxy</text>
  <text x="633" y="215" text-anchor="middle" fill="var(--text-muted)" font-size="10">Svc Routing</text>
  <rect x="692" y="174" width="96" height="54" rx="8" fill="rgba(50,108,229,0.22)" stroke="#60a5fa"/>
  <text x="740" y="198" text-anchor="middle" fill="var(--text)" font-size="12" font-weight="700">Pods</text>
  <text x="740" y="215" text-anchor="middle" fill="var(--text-muted)" font-size="10">Containers</text>
</svg>`,
    },
    'deployments-and-rollouts': {
      title: 'Ownership Chain: Deployment → ReplicaSet → Pods',
      caption: 'Rolling updates spin up a new ReplicaSet smoothly while scaling the old ReplicaSet down to 0 (ready for instant rollback).',
      svg: `
<svg viewBox="0 0 820 190" class="lesson-svg" role="img" aria-label="Deployment to ReplicaSet to Pods hierarchy diagram">
  <rect x="20" y="54" width="190" height="82" rx="14" fill="rgba(50,108,229,0.18)" stroke="#326ce5" stroke-width="2"/>
  <text x="115" y="88" text-anchor="middle" fill="#60a5fa" font-size="12" font-weight="800">DEPLOYMENT</text>
  <text x="115" y="110" text-anchor="middle" fill="var(--text)" font-size="14" font-weight="700">web-app</text>
  <text x="115" y="126" text-anchor="middle" fill="var(--text-muted)" font-size="11">Rollout &amp; Rollback</text>

  <line x1="210" y1="80" x2="290" y2="56" stroke="#10b981" stroke-width="2.5"/>
  <line x1="210" y1="112" x2="290" y2="140" stroke="#64748b" stroke-width="2" stroke-dasharray="5 4"/>

  <rect x="290" y="20" width="210" height="72" rx="12" fill="rgba(16,185,129,0.16)" stroke="#10b981" stroke-width="2"/>
  <text x="395" y="47" text-anchor="middle" fill="#34d399" font-size="11" font-weight="800">REPLICASET v2 (ACTIVE)</text>
  <text x="395" y="68" text-anchor="middle" fill="var(--text)" font-size="13" font-weight="700">nginx:1.27 · replicas: 3</text>

  <rect x="290" y="106" width="210" height="66" rx="12" fill="var(--surface-2)" stroke="var(--border-strong)" stroke-width="1.5"/>
  <text x="395" y="132" text-anchor="middle" fill="var(--text-muted)" font-size="11" font-weight="800">REPLICASET v1 (HISTORY)</text>
  <text x="395" y="152" text-anchor="middle" fill="var(--text-muted)" font-size="12">nginx:1.26 · replicas: 0</text>

  <line x1="500" y1="56" x2="575" y2="38" stroke="#10b981" stroke-width="2"/>
  <line x1="500" y1="56" x2="575" y2="92" stroke="#10b981" stroke-width="2"/>
  <line x1="500" y1="56" x2="575" y2="146" stroke="#10b981" stroke-width="2"/>

  <rect x="575" y="16" width="220" height="44" rx="10" fill="var(--surface-2)" stroke="#38bdf8"/>
  <text x="685" y="43" text-anchor="middle" fill="var(--text)" font-size="12" font-weight="700">Pod 1 · web-app-7d9f (1/1)</text>
  <rect x="575" y="70" width="220" height="44" rx="10" fill="var(--surface-2)" stroke="#38bdf8"/>
  <text x="685" y="97" text-anchor="middle" fill="var(--text)" font-size="12" font-weight="700">Pod 2 · web-app-8k2m (1/1)</text>
  <rect x="575" y="124" width="220" height="44" rx="10" fill="var(--surface-2)" stroke="#38bdf8"/>
  <text x="685" y="151" text-anchor="middle" fill="var(--text)" font-size="12" font-weight="700">Pod 3 · web-app-4p1x (1/1)</text>
</svg>`,
    },
    'services-and-dns': {
      title: 'Stable Service VIP & Label Selector Routing',
      caption: 'Clients always call the unchanging DNS name (http://web-svc). kube-proxy routes strictly to Ready Pods matching app=web.',
      svg: `
<svg viewBox="0 0 820 180" class="lesson-svg" role="img" aria-label="Service label selector routing to healthy Pods">
  <rect x="18" y="54" width="160" height="72" rx="12" fill="var(--surface-2)" stroke="#0ea5e9" stroke-width="2"/>
  <text x="98" y="84" text-anchor="middle" fill="#38bdf8" font-size="12" font-weight="800">CLIENT POD</text>
  <text x="98" y="106" text-anchor="middle" fill="var(--text)" font-size="12">GET http://web-svc</text>

  <line x1="178" y1="90" x2="255" y2="90" stroke="#38bdf8" stroke-width="3"/>
  <text x="216" y="79" text-anchor="middle" fill="var(--text-muted)" font-size="10">CoreDNS</text>

  <rect x="255" y="38" width="220" height="104" rx="14" fill="rgba(50,108,229,0.18)" stroke="#326ce5" stroke-width="2"/>
  <text x="365" y="68" text-anchor="middle" fill="#60a5fa" font-size="12" font-weight="800">SERVICE (CLUSTERIP)</text>
  <text x="365" y="90" text-anchor="middle" fill="var(--text)" font-size="14" font-weight="700">10.96.18.42 : 80</text>
  <text x="365" y="114" text-anchor="middle" fill="var(--emerald)" font-size="11" font-weight="700">selector: app=web</text>

  <line x1="475" y1="70" x2="575" y2="42" stroke="#10b981" stroke-width="2.5"/>
  <line x1="475" y1="90" x2="575" y2="92" stroke="#10b981" stroke-width="2.5"/>
  <line x1="475" y1="112" x2="575" y2="144" stroke="#f43f5e" stroke-width="2" stroke-dasharray="4 4"/>

  <rect x="575" y="18" width="225" height="44" rx="10" fill="rgba(16,185,129,0.12)" stroke="#10b981"/>
  <text x="687" y="45" text-anchor="middle" fill="var(--text)" font-size="12" font-weight="700">10.244.1.12 · app=web (Ready)</text>
  <rect x="575" y="70" width="225" height="44" rx="10" fill="rgba(16,185,129,0.12)" stroke="#10b981"/>
  <text x="687" y="97" text-anchor="middle" fill="var(--text)" font-size="12" font-weight="700">10.244.2.15 · app=web (Ready)</text>
  <rect x="575" y="122" width="225" height="44" rx="10" fill="rgba(244,63,94,0.12)" stroke="#f43f5e"/>
  <text x="687" y="149" text-anchor="middle" fill="#fb7185" font-size="12" font-weight="700">10.244.2.88 · 0/1 Skipped</text>
</svg>`,
    },
    'pod-lifecycle-and-restarts': {
      title: 'Pod Lifecycle Phase Flow',
      caption: 'A Pod moves from Pending (scheduling/image pull) to Running, and finishes in Succeeded (exit 0) or Failed (non-zero).',
      svg: `
<svg viewBox="0 0 820 150" class="lesson-svg" role="img" aria-label="Pod lifecycle phase transitions">
  <rect x="20" y="44" width="160" height="62" rx="12" fill="rgba(245,158,11,0.14)" stroke="#f59e0b" stroke-width="2"/>
  <text x="100" y="72" text-anchor="middle" fill="#fbbf24" font-size="13" font-weight="800">PENDING</text>
  <text x="100" y="92" text-anchor="middle" fill="var(--text-muted)" font-size="11">Schedule &amp; Pull</text>

  <line x1="180" y1="75" x2="230" y2="75" stroke="var(--text-muted)" stroke-width="2.5"/>

  <rect x="230" y="44" width="170" height="62" rx="12" fill="rgba(14,165,233,0.15)" stroke="#0ea5e9" stroke-width="2"/>
  <text x="315" y="72" text-anchor="middle" fill="#38bdf8" font-size="13" font-weight="800">RUNNING</text>
  <text x="315" y="92" text-anchor="middle" fill="var(--text-muted)" font-size="11">Containers Active</text>

  <line x1="400" y1="62" x2="465" y2="38" stroke="#10b981" stroke-width="2.5"/>
  <line x1="400" y1="88" x2="465" y2="112" stroke="#f43f5e" stroke-width="2.5"/>

  <rect x="465" y="10" width="165" height="52" rx="10" fill="rgba(16,185,129,0.14)" stroke="#10b981" stroke-width="2"/>
  <text x="547" y="34" text-anchor="middle" fill="#34d399" font-size="12" font-weight="800">SUCCEEDED</text>
  <text x="547" y="51" text-anchor="middle" fill="var(--text-muted)" font-size="10">Exit Code 0</text>

  <rect x="465" y="88" width="165" height="52" rx="10" fill="rgba(244,63,94,0.14)" stroke="#f43f5e" stroke-width="2"/>
  <text x="547" y="112" text-anchor="middle" fill="#fb7185" font-size="12" font-weight="800">FAILED</text>
  <text x="547" y="129" text-anchor="middle" fill="var(--text-muted)" font-size="10">Code 1 / 137 / 143</text>

  <rect x="656" y="44" width="144" height="62" rx="12" fill="var(--surface-2)" stroke="var(--border-strong)" stroke-dasharray="4 4"/>
  <text x="728" y="72" text-anchor="middle" fill="var(--text-muted)" font-size="12" font-weight="800">UNKNOWN</text>
  <text x="728" y="92" text-anchor="middle" fill="var(--text-muted)" font-size="10">Node Unreachable</text>
</svg>`,
    },
    'graceful-shutdown-prestop': {
      title: 'Graceful Shutdown Timeline (Preventing 502 Errors)',
      caption: 'preStop sleep runs inside terminationGracePeriodSeconds so kube-proxy removes the Pod IP before SIGTERM closes your HTTP port.',
      svg: `
<svg viewBox="0 0 820 140" class="lesson-svg" role="img" aria-label="Graceful shutdown preStop and SIGTERM timeline">
  <line x1="40" y1="68" x2="780" y2="68" stroke="var(--border-strong)" stroke-width="4" stroke-linecap="round"/>
  <rect x="45" y="34" width="190" height="68" rx="10" fill="rgba(245,158,11,0.16)" stroke="#f59e0b" stroke-width="2"/>
  <text x="140" y="64" text-anchor="middle" fill="#fbbf24" font-size="12" font-weight="800">t=0s · preStop (sleep 5)</text>
  <text x="140" y="84" text-anchor="middle" fill="var(--text-muted)" font-size="10">Endpoints removed in parallel</text>

  <rect x="265" y="34" width="235" height="68" rx="10" fill="rgba(50,108,229,0.18)" stroke="#326ce5" stroke-width="2"/>
  <text x="382" y="64" text-anchor="middle" fill="#60a5fa" font-size="12" font-weight="800">t=5s · SIGTERM (code 143)</text>
  <text x="382" y="84" text-anchor="middle" fill="var(--text-muted)" font-size="10">Drain active requests cleanly</text>

  <rect x="530" y="34" width="245" height="68" rx="10" fill="rgba(244,63,94,0.14)" stroke="#f43f5e" stroke-width="2"/>
  <text x="652" y="64" text-anchor="middle" fill="#fb7185" font-size="12" font-weight="800">t=45s · SIGKILL (code 137)</text>
  <text x="652" y="84" text-anchor="middle" fill="var(--text-muted)" font-size="10">Hard kill if still running</text>
</svg>`,
    },
    'network-policies': {
      title: 'Zero-Trust NetworkPolicy Firewall',
      caption: 'Default-deny blocks unexpected lateral movement while allowing explicit api -> postgres (:5432) and CoreDNS (:53) egress.',
      svg: `
<svg viewBox="0 0 820 165" class="lesson-svg" role="img" aria-label="NetworkPolicy firewall allowing api to postgres and blocking unknown pods">
  <rect x="20" y="20" width="175" height="54" rx="10" fill="rgba(16,185,129,0.14)" stroke="#10b981" stroke-width="2"/>
  <text x="107" y="45" text-anchor="middle" fill="#34d399" font-size="12" font-weight="800">app=api Pod</text>
  <text x="107" y="63" text-anchor="middle" fill="var(--text-muted)" font-size="10">Allowed Caller</text>

  <rect x="20" y="96" width="175" height="54" rx="10" fill="rgba(244,63,94,0.14)" stroke="#f43f5e" stroke-width="2"/>
  <text x="107" y="121" text-anchor="middle" fill="#fb7185" font-size="12" font-weight="800">app=promo Pod</text>
  <text x="107" y="139" text-anchor="middle" fill="var(--text-muted)" font-size="10">Blocked Caller</text>

  <rect x="285" y="14" width="180" height="140" rx="12" fill="rgba(139,92,246,0.15)" stroke="#8b5cf6" stroke-width="2" stroke-dasharray="6 4"/>
  <text x="375" y="42" text-anchor="middle" fill="#a78bfa" font-size="12" font-weight="800">NETWORKPOLICY</text>
  <text x="375" y="64" text-anchor="middle" fill="var(--emerald)" font-size="11" font-weight="700">✓ Allow :5432 from api</text>
  <text x="375" y="88" text-anchor="middle" fill="#38bdf8" font-size="11" font-weight="700">✓ Allow :53 CoreDNS</text>
  <text x="375" y="114" text-anchor="middle" fill="#fb7185" font-size="11" font-weight="700">✕ Deny All Others</text>

  <line x1="195" y1="47" x2="285" y2="55" stroke="#10b981" stroke-width="3"/>
  <line x1="195" y1="123" x2="285" y2="115" stroke="#f43f5e" stroke-width="3"/>
  <line x1="465" y1="58" x2="555" y2="58" stroke="#10b981" stroke-width="3"/>

  <rect x="555" y="28" width="240" height="106" rx="14" fill="rgba(50,108,229,0.15)" stroke="#326ce5" stroke-width="2"/>
  <text x="675" y="68" text-anchor="middle" fill="#60a5fa" font-size="13" font-weight="800">app=postgres Pod</text>
  <text x="675" y="92" text-anchor="middle" fill="var(--text)" font-size="12">TCP Port 5432 Only</text>
  <text x="675" y="112" text-anchor="middle" fill="var(--text-muted)" font-size="11">Protected in prod namespace</text>
</svg>`,
    },
    'persistent-storage': {
      title: 'Persistent Storage Binding Flow (StorageClass → PV → PVC → Pod)',
      caption: 'A Pod asks for a PVC lease ticket; the StorageClass provisions a real PV cloud disk dynamically and mounts it into /data.',
      svg: `
<svg viewBox="0 0 820 175" class="lesson-svg" role="img" aria-label="StorageClass creates PersistentVolume bound to PVC mounted into Pod">
  <rect x="16" y="46" width="175" height="82" rx="12" fill="rgba(139,92,246,0.16)" stroke="#8b5cf6" stroke-width="2"/>
  <text x="103" y="76" text-anchor="middle" fill="#a78bfa" font-size="12" font-weight="800">STORAGECLASS</text>
  <text x="103" y="98" text-anchor="middle" fill="var(--text)" font-size="13" font-weight="700">gp3 (dynamic)</text>
  <text x="103" y="115" text-anchor="middle" fill="var(--text-muted)" font-size="10">reclaimPolicy: Retain</text>

  <line x1="191" y1="87" x2="236" y2="87" stroke="#8b5cf6" stroke-width="2.5"/>
  <text x="213" y="77" text-anchor="middle" fill="var(--text-muted)" font-size="9">creates</text>

  <rect x="236" y="46" width="165" height="82" rx="12" fill="rgba(16,185,129,0.14)" stroke="#10b981" stroke-width="2"/>
  <text x="318" y="76" text-anchor="middle" fill="#34d399" font-size="12" font-weight="800">PERSISTENTVOLUME</text>
  <text x="318" y="98" text-anchor="middle" fill="var(--text)" font-size="13" font-weight="700">10Gi Cloud SSD</text>
  <text x="318" y="115" text-anchor="middle" fill="var(--text-muted)" font-size="10">ReadWriteOnce</text>

  <line x1="401" y1="87" x2="446" y2="87" stroke="#10b981" stroke-width="2.5"/>
  <text x="423" y="77" text-anchor="middle" fill="var(--text-muted)" font-size="9">binds</text>

  <rect x="446" y="46" width="165" height="82" rx="12" fill="rgba(50,108,229,0.16)" stroke="#326ce5" stroke-width="2"/>
  <text x="528" y="76" text-anchor="middle" fill="#60a5fa" font-size="12" font-weight="800">PVC (CLAIM)</text>
  <text x="528" y="98" text-anchor="middle" fill="var(--text)" font-size="13" font-weight="700">pg-data-pvc</text>
  <text x="528" y="115" text-anchor="middle" fill="var(--text-muted)" font-size="10">Requests 10Gi</text>

  <line x1="611" y1="87" x2="656" y2="87" stroke="#38bdf8" stroke-width="2.5"/>
  <text x="633" y="77" text-anchor="middle" fill="var(--text-muted)" font-size="9">mounts</text>

  <rect x="656" y="46" width="148" height="82" rx="12" fill="rgba(245,158,11,0.14)" stroke="#f59e0b" stroke-width="2"/>
  <text x="730" y="76" text-anchor="middle" fill="#fbbf24" font-size="12" font-weight="800">POD</text>
  <text x="730" y="98" text-anchor="middle" fill="var(--text)" font-size="12" font-weight="700">/var/lib/pg/data</text>
  <text x="730" y="115" text-anchor="middle" fill="var(--text-muted)" font-size="10">Survives Restarts</text>
</svg>`,
    },
    'rbac-and-serviceaccounts': {
      title: 'RBAC Access Chain (Subject → Binding → Role)',
      caption: 'RoleBindings attach narrow verb + resource permissions inside one namespace — verify anytime with kubectl auth can-i --as=...',
      svg: `
<svg viewBox="0 0 820 170" class="lesson-svg" role="img" aria-label="ServiceAccount connected via RoleBinding to Role permissions">
  <rect x="20" y="44" width="215" height="82" rx="14" fill="rgba(14,165,233,0.15)" stroke="#0ea5e9" stroke-width="2"/>
  <text x="127" y="72" text-anchor="middle" fill="#38bdf8" font-size="11" font-weight="800">SUBJECT (IDENTITY)</text>
  <text x="127" y="95" text-anchor="middle" fill="var(--text)" font-size="14" font-weight="700">ServiceAccount: debug-sa</text>
  <text x="127" y="113" text-anchor="middle" fill="var(--text-muted)" font-size="10">Namespace: prod</text>

  <line x1="235" y1="85" x2="295" y2="85" stroke="#8b5cf6" stroke-width="3"/>

  <rect x="295" y="44" width="215" height="82" rx="14" fill="rgba(139,92,246,0.16)" stroke="#8b5cf6" stroke-width="2"/>
  <text x="402" y="72" text-anchor="middle" fill="#a78bfa" font-size="11" font-weight="800">ROLEBINDING (GLUE)</text>
  <text x="402" y="95" text-anchor="middle" fill="var(--text)" font-size="13" font-weight="700">read-pods-binding</text>
  <text x="402" y="113" text-anchor="middle" fill="var(--text-muted)" font-size="10">Scoped to prod only</text>

  <line x1="510" y1="85" x2="570" y2="85" stroke="#10b981" stroke-width="3"/>

  <rect x="570" y="34" width="230" height="102" rx="14" fill="rgba(16,185,129,0.14)" stroke="#10b981" stroke-width="2"/>
  <text x="685" y="60" text-anchor="middle" fill="#34d399" font-size="11" font-weight="800">ROLE: pod-reader</text>
  <text x="685" y="83" text-anchor="middle" fill="var(--text)" font-size="12" font-weight="700">✓ get, list, watch: pods</text>
  <text x="685" y="102" text-anchor="middle" fill="var(--text)" font-size="12" font-weight="700">✓ get: pods/log</text>
  <text x="685" y="121" text-anchor="middle" fill="#fb7185" font-size="11" font-weight="700">✕ delete / secrets denied</text>
</svg>`,
    },
    'gateway-api-basics': {
      title: 'Gateway API Role Separation & Canary Traffic Split',
      caption: 'Platform teams manage GatewayClass + Gateway (TLS & IP). App developers attach HTTPRoute rules with native weighted splits.',
      svg: `
<svg viewBox="0 0 820 185" class="lesson-svg" role="img" aria-label="GatewayClass to Gateway to HTTPRoute canary splitting traffic 90/10">
  <rect x="18" y="54" width="160" height="76" rx="12" fill="rgba(139,92,246,0.16)" stroke="#8b5cf6" stroke-width="2"/>
  <text x="98" y="80" text-anchor="middle" fill="#a78bfa" font-size="11" font-weight="800">GATEWAYCLASS</text>
  <text x="98" y="101" text-anchor="middle" fill="var(--text)" font-size="13" font-weight="700">envoy / cilium</text>
  <text x="98" y="118" text-anchor="middle" fill="var(--text-muted)" font-size="10">Cluster Operator</text>

  <line x1="178" y1="92" x2="218" y2="92" stroke="#8b5cf6" stroke-width="2.5"/>

  <rect x="218" y="44" width="175" height="96" rx="12" fill="rgba(50,108,229,0.18)" stroke="#326ce5" stroke-width="2"/>
  <text x="305" y="72" text-anchor="middle" fill="#60a5fa" font-size="11" font-weight="800">GATEWAY</text>
  <text x="305" y="95" text-anchor="middle" fill="var(--text)" font-size="13" font-weight="700">main-gateway</text>
  <text x="305" y="114" text-anchor="middle" fill="var(--text-muted)" font-size="10">HTTPS :443 + TLS Cert</text>
  <text x="305" y="129" text-anchor="middle" fill="var(--text-muted)" font-size="10">Platform Team</text>

  <line x1="393" y1="92" x2="433" y2="92" stroke="#38bdf8" stroke-width="2.5"/>

  <rect x="433" y="44" width="165" height="96" rx="12" fill="rgba(14,165,233,0.15)" stroke="#0ea5e9" stroke-width="2"/>
  <text x="515" y="72" text-anchor="middle" fill="#38bdf8" font-size="11" font-weight="800">HTTPROUTE</text>
  <text x="515" y="95" text-anchor="middle" fill="var(--text)" font-size="13" font-weight="700">shop-route</text>
  <text x="515" y="114" text-anchor="middle" fill="var(--text-muted)" font-size="10">shop.example.com</text>
  <text x="515" y="129" text-anchor="middle" fill="var(--text-muted)" font-size="10">App Developer</text>

  <line x1="598" y1="74" x2="648" y2="50" stroke="#10b981" stroke-width="3"/>
  <line x1="598" y1="112" x2="648" y2="136" stroke="#f59e0b" stroke-width="2.5" stroke-dasharray="5 4"/>

  <rect x="648" y="20" width="154" height="60" rx="10" fill="rgba(16,185,129,0.16)" stroke="#10b981" stroke-width="2"/>
  <text x="725" y="46" text-anchor="middle" fill="#34d399" font-size="12" font-weight="800">shop-v1 (90%)</text>
  <text x="725" y="65" text-anchor="middle" fill="var(--text-muted)" font-size="10">Stable Service</text>

  <rect x="648" y="106" width="154" height="60" rx="10" fill="rgba(245,158,11,0.15)" stroke="#f59e0b" stroke-width="2"/>
  <text x="725" y="132" text-anchor="middle" fill="#fbbf24" font-size="12" font-weight="800">shop-v2 (10%)</text>
  <text x="725" y="151" text-anchor="middle" fill="var(--text-muted)" font-size="10">Canary Release</text>
</svg>`,
    },
    'autoscaling-hpa': {
      title: 'HPA Feedback Loop (Metrics Server → HPA → Deployment)',
      caption: 'Every ~15s HPA compares average Pod CPU against requests.cpu; if utilization exceeds 70%, it increases spec.replicas automatically.',
      svg: `
<svg viewBox="0 0 820 175" class="lesson-svg" role="img" aria-label="HorizontalPodAutoscaler feedback loop querying Metrics Server and scaling Deployment">
  <rect x="20" y="46" width="180" height="82" rx="12" fill="rgba(14,165,233,0.15)" stroke="#0ea5e9" stroke-width="2"/>
  <text x="110" y="76" text-anchor="middle" fill="#38bdf8" font-size="11" font-weight="800">METRICS SERVER</text>
  <text x="110" y="98" text-anchor="middle" fill="var(--text)" font-size="13" font-weight="700">Avg CPU: 105%</text>
  <text x="110" y="115" text-anchor="middle" fill="var(--text-muted)" font-size="10">vs. requests.cpu</text>

  <line x1="200" y1="87" x2="255" y2="87" stroke="#38bdf8" stroke-width="2.5"/>
  <text x="227" y="76" text-anchor="middle" fill="var(--text-muted)" font-size="9">scrapes</text>

  <rect x="255" y="38" width="215" height="98" rx="14" fill="rgba(139,92,246,0.16)" stroke="#8b5cf6" stroke-width="2"/>
  <text x="362" y="66" text-anchor="middle" fill="#a78bfa" font-size="12" font-weight="800">HPA CONTROLLER</text>
  <text x="362" y="88" text-anchor="middle" fill="var(--text)" font-size="12" font-weight="700">target: 70% (min 2, max 10)</text>
  <text x="362" y="108" text-anchor="middle" fill="#34d399" font-size="11" font-weight="700">ceil(2 × 105/70) = 3 Pods</text>
  <text x="362" y="124" text-anchor="middle" fill="var(--text-muted)" font-size="10">Every ~15 seconds</text>

  <line x1="470" y1="87" x2="525" y2="87" stroke="#10b981" stroke-width="2.5"/>
  <text x="497" y="76" text-anchor="middle" fill="var(--text-muted)" font-size="9">scales</text>

  <rect x="525" y="46" width="135" height="82" rx="12" fill="rgba(50,108,229,0.18)" stroke="#326ce5" stroke-width="2"/>
  <text x="592" y="76" text-anchor="middle" fill="#60a5fa" font-size="11" font-weight="800">DEPLOYMENT</text>
  <text x="592" y="98" text-anchor="middle" fill="var(--text)" font-size="13" font-weight="700">replicas: 2 → 3</text>

  <line x1="660" y1="87" x2="695" y2="87" stroke="#10b981" stroke-width="2.5"/>

  <rect x="695" y="24" width="108" height="38" rx="8" fill="var(--surface-2)" stroke="#38bdf8"/>
  <text x="749" y="47" text-anchor="middle" fill="var(--text)" font-size="11" font-weight="700">Pod 1</text>
  <rect x="695" y="68" width="108" height="38" rx="8" fill="var(--surface-2)" stroke="#38bdf8"/>
  <text x="749" y="91" text-anchor="middle" fill="var(--text)" font-size="11" font-weight="700">Pod 2</text>
  <rect x="695" y="112" width="108" height="38" rx="8" fill="rgba(16,185,129,0.18)" stroke="#10b981"/>
  <text x="749" y="135" text-anchor="middle" fill="#34d399" font-size="11" font-weight="700">+ Pod 3 (new)</text>
</svg>`,
    },
  };

  global.K8sDiagrams = SVG_DIAGRAMS;
  if (typeof module !== 'undefined' && module.exports) {
    module.exports = SVG_DIAGRAMS;
  }
})(typeof window !== 'undefined' ? window : globalThis);
