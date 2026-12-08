'use strict';
// The fingerprint is refreshed by scripts/fingerprint-sw.mjs after source edits.
const CACHE_PREFIX = 'poetry-reset-standalone-';
const CACHE_VERSION = 'v5-79487d2a3fc9';
const SHELL_CACHE = CACHE_PREFIX + CACHE_VERSION;
const APP_ROOT = new URL('./', self.registration.scope);
const FILES = [
  './', 'index.html', 'manifest.webmanifest', 'assets/css/app.css',
  'assets/js/app.js', 'assets/js/prompts.js', 'assets/js/storage.js',
  'assets/js/generation.js', 'assets/js/model-worker.js', 'assets/js/composer.js', 'assets/js/verse.js', 'assets/js/verse-catalog.js', 'assets/js/verse-examples.js', 'assets/js/collections.js',
  'assets/icons/icon.svg', 'assets/icons/icon-192.png', 'assets/icons/icon-512.png',
  'assets/icons/apple-touch-icon.png',
];
const URLS = FILES.map(path => new URL(path, APP_ROOT).href);
const SHELL = new Set(URLS);
const VENDOR = new URL('assets/vendor/webllm-0.2.85.js', APP_ROOT).href;

self.addEventListener('install', event => {
  event.waitUntil((async () => {
    const cache = await caches.open(SHELL_CACHE);
    // A failed fetch fails installation; the previous working shell stays active.
    await cache.addAll(URLS.map(url => new Request(url, { cache: 'reload' })));
    // Updates wait for the app's explicit save-and-update action or all tabs to close.
  })());
});
self.addEventListener('activate', event => {
  event.waitUntil((async () => {
    // Carry the optional runtime forward if it was already downloaded.
    const current = await caches.open(SHELL_CACHE);
    for (const key of await caches.keys()) {
      if (!key.startsWith(CACHE_PREFIX) || key === SHELL_CACHE) continue;
      const previous = await caches.open(key);
      const runtime = await previous.match(VENDOR);
      if (runtime && !(await current.match(VENDOR))) await current.put(VENDOR, runtime);
      await caches.delete(key);
    }
    // Model caches belong to WebLLM and are never removed by shell updates.
    await self.clients.claim();
  })());
});
self.addEventListener('fetch', event => {
  const { request } = event;
  if (request.method !== 'GET') return;
  const url = new URL(request.url); url.search = '';
  if (url.origin !== APP_ROOT.origin) return;
  if (request.mode === 'navigate' && url.href.startsWith(APP_ROOT.href)) {
    event.respondWith((async () => {
      const cache = await caches.open(SHELL_CACHE);
      return (await cache.match(new URL('index.html', APP_ROOT).href)) || fetch(request);
    })());
    return;
  }
  if (SHELL.has(url.href) || url.href === VENDOR) {
    event.respondWith((async () => {
      const cache = await caches.open(SHELL_CACHE);
      const saved = await cache.match(url.href);
      if (saved) return saved;
      const response = await fetch(request);
      if (response.ok && response.type === 'basic') await cache.put(url.href, response.clone());
      return response;
    })());
  }
});
self.addEventListener('message', event => {
  if (event.data?.type === 'SKIP_WAITING') self.skipWaiting();
});
