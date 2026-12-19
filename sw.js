const PRECACHE = {"version":"e7237da4d07c","files":["./","assets/index-CTsIN224.js","assets/dist-js-Cj27MikB.js","assets/dist-js-DNnpW7Lu.js","assets/dist-js-DUhIddCW.js","assets/tauri-db-CpXrM3KN.js","assets/web-db-LSfZmF3a.js","assets/worker-db-DnYEkM7Q.js","assets/index-a6xFJHJx.css","assets/sqlite3-k2cTanUO.wasm","assets/sqlite3-opfs-async-proxy-DeAec6oc.js","assets/sqlite3-worker1-D3tqzrDv.js","assets/user-db.worker-gd9rwThW.js","index.html","app.sqlite","favicon.svg","icons/apple-touch-icon.png","icons/icon-192.png","icons/icon-512.png","icons/icon-maskable-512.png","manifest.webmanifest"]}
// Service worker da versão web (docs/features/web.md). O web-build-plugin.ts põe
// antes deste código a constante PRECACHE: { version, files } do build.
/* global PRECACHE */

const PREFIX = 'no-limit-'
const CACHE = `${PREFIX}${PRECACHE.version}`

// Guarda o app inteiro e o banco na instalação: depois do primeiro acesso, tudo
// funciona offline. Uma versão nova do build vira um cache novo.
// Sem skipWaiting automático: a versão nova espera, e a página mostra o aviso
// "Versão nova — Recarregar" (src/lib/pwa.ts). Só quando a pessoa aceita, o worker
// novo assume e a página recarrega; assim ela nunca pede arquivos de um build que o
// cache já apagou. Sem aceitar, assume quando nenhuma aba usa a antiga.
// `cache: 'reload'`: direto da rede. O cache HTTP do navegador (o Pages guarda por
// 10 min) podia dar o index.html do build anterior, que pede scripts que não existem mais.
const fresh = (file) => new Request(file, { cache: 'reload' })

self.addEventListener('install', (event) => {
  event.waitUntil(caches.open(CACHE).then((cache) => cache.addAll(PRECACHE.files.map(fresh))))
})

self.addEventListener('message', (event) => {
  if (event.data === 'skip-waiting') self.skipWaiting()
})

// Ao assumir, apaga os caches de builds anteriores.
self.addEventListener('activate', (event) => {
  const old = (key) => key.startsWith(PREFIX) && key !== CACHE
  event.waitUntil(
    caches.keys().then((keys) => Promise.all(keys.filter(old).map((key) => caches.delete(key))))
  )
})

// Primeiro o cache; o que não estiver nele (nada, no build normal) vai à rede.
// Qualquer página do app é o mesmo index.html: as rotas ficam no hash.
// ignoreVary: o script de módulo vai com `Origin`, o guardado no install não, e um
// servidor com `Vary: Origin` faria o cache nunca casar.
async function cached(request) {
  const cache = await caches.open(CACHE)
  const key = request.mode === 'navigate' ? './' : request
  return (await cache.match(key, { ignoreSearch: true, ignoreVary: true })) ?? fetch(request)
}

self.addEventListener('fetch', (event) => {
  const { request } = event
  if (request.method !== 'GET' || new URL(request.url).origin !== self.location.origin) return
  event.respondWith(cached(request))
})
