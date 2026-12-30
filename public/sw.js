'use strict';

const CACHE_VERSION = 'k8s4all-v1.3.1';
const ASSET_VER = '?v=1.3.1';

const STATIC_ASSETS = [
  '/',
  '/index.html',
  '/offline.html',
  '/manifest.json',
  '/icon.svg',
  '/icons/icon-192.png',
  '/icons/icon-512.png',
  '/icons/maskable-512.png',
  '/icons/apple-touch-icon.png',
  `/styles.css${ASSET_VER}`,
  `/js/theme-init.js${ASSET_VER}`,
  `/js/core.js${ASSET_VER}`,
  `/js/diagrams.js${ASSET_VER}`,
  `/js/simulator.js${ASSET_VER}`,
  `/js/tools.js${ASSET_VER}`,
  `/js/app.js${ASSET_VER}`,
];

const API_ENDPOINTS = [
  '/api/curriculum',
  '/api/lessons',
  '/api/glossary',
  '/api/cheatsheet',
  '/api/quizzes',
  '/api/projects',
];

const LESSON_SLUGS = [
  'why-kubernetes', 'cluster-architecture', 'pods-explained', 'yaml-manifests',
  'namespaces-labels-selectors', 'deployments-and-rollouts', 'services-and-dns', 'kubectl-essentials',
  'pod-lifecycle-and-restarts', 'multi-container-pods', 'imperative-vs-declarative', 'kubeconfig-and-contexts',
  'configmaps-and-secrets', 'ingress-routing', 'health-probes', 'requests-and-limits',
  'persistent-storage', 'statefulsets', 'daemonsets-jobs-cronjobs', 'autoscaling-hpa',
  'resource-quotas-limitranges', 'gateway-api-basics', 'graceful-shutdown-prestop', 'downward-api-and-env',
  'rbac-and-serviceaccounts', 'network-policies', 'container-hardening', 'scheduling-taints-affinity',
  'disruption-budgets-upgrades', 'helm-packaging', 'gitops-argo-flux', 'crds-operators-observability',
  'service-mesh-and-mtls', 'admission-controllers-opa', 'cluster-upgrades-etcd-backup', 'finops-and-rightsizing',
];

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE_VERSION).then(async (cache) => {
      const urls = [
        ...STATIC_ASSETS,
        ...API_ENDPOINTS,
        ...LESSON_SLUGS.map((s) => `/api/lessons/${s}`),
      ];
      await Promise.allSettled(
        urls.map(async (url) => {
          try {
            const resp = await fetch(url, { cache: 'reload' });
            if (resp && resp.ok) {
              await cache.put(url, resp);
            }
          } catch {
            // Skip individual failed entries during initial offline install
          }
        })
      );
    })
  );
  self.skipWaiting();
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys().then((keys) =>
      Promise.all(
        keys
          .filter((key) => key.startsWith('k8s4all-') && key !== CACHE_VERSION)
          .map((key) => caches.delete(key))
      )
    ).then(() => self.clients.claim())
  );
});

self.addEventListener('message', (event) => {
  if (event.data && event.data.type === 'SKIP_WAITING') {
    self.skipWaiting();
  }
});

self.addEventListener('fetch', (event) => {
  const req = event.request;
  if (req.method !== 'GET') return;

  const url = new URL(req.url);
  if (url.origin !== self.location.origin) return;

  // Never cache live health probes
  if (url.pathname === '/api/health') return;

  // Navigation requests (SPA History API routes): network-first fallback to cached shell or offline.html
  if (req.mode === 'navigate') {
    event.respondWith(
      fetch(req)
        .then((resp) => {
          if (resp && resp.ok) {
            const copy = resp.clone();
            caches.open(CACHE_VERSION).then((c) => c.put('/index.html', copy));
          }
          return resp;
        })
        .catch(async () => {
          const cached = (await caches.match('/index.html')) || (await caches.match('/'));
          return cached || (await caches.match('/offline.html'));
        })
    );
    return;
  }

  // API endpoints: cache-first with background refresh (stale-while-revalidate)
  if (url.pathname.startsWith('/api/')) {
    event.respondWith(
      caches.open(CACHE_VERSION).then(async (cache) => {
        const cached = await cache.match(url.pathname + url.search) || await cache.match(url.pathname);
        const networkPromise = fetch(req)
          .then((resp) => {
            if (resp && resp.ok && url.pathname !== '/api/search') {
              cache.put(url.pathname + url.search, resp.clone());
            }
            return resp;
          })
          .catch(() => null);

        if (cached) {
          event.waitUntil(networkPromise);
          return cached;
        }
        const net = await networkPromise;
        if (net) return net;
        return new Response(JSON.stringify({ error: 'Offline and not cached' }), {
          status: 503,
          headers: { 'Content-Type': 'application/json' },
        });
      })
    );
    return;
  }

  // Static assets: cache-first, populate on miss
  event.respondWith(
    caches.match(req).then((cached) => {
      if (cached) return cached;
      return fetch(req)
        .then((resp) => {
          if (resp && resp.ok) {
            const copy = resp.clone();
            caches.open(CACHE_VERSION).then((c) => c.put(req, copy));
          }
          return resp;
        })
        .catch(() => caches.match('/offline.html'));
    })
  );
});
