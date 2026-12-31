const CACHE_NAME = "lovebebe-v2026-2";
const LOGO_REMOTE_URL = "https://i.postimg.cc/760BWBjs/file-00000000740082109d651397d9fd65b6.png";
const STATIC_ASSETS = [
    "./",
    "./index.html",
    "./manifest.json",
    "./photos.html",
    "./portefeuille.html",
    "./messagerie.html",
    "./profil.html",
    "./connexion.html",
    "./icons/icon-192.png",
    "./icons/icon-512.png"
];

self.addEventListener("install", (event) => {
    event.waitUntil(
        caches.open(CACHE_NAME).then(async (cache) => {
            await cache.addAll(STATIC_ASSETS).catch(() => {});
            try {
                const logoRes = await fetch(LOGO_REMOTE_URL, { mode: "cors" });
                if (logoRes.ok) {
                    await cache.put(LOGO_REMOTE_URL, logoRes);
                }
            } catch (_) {}
        })
    );
    self.skipWaiting();
});

self.addEventListener("activate", (event) => {
    event.waitUntil(
        caches.keys().then((keys) =>
            Promise.all(keys.filter((k) => k !== CACHE_NAME).map((k) => caches.delete(k)))
        )
    );
    self.clients.claim();
});

self.addEventListener("message", (event) => {
    if (event.data && event.data.type === "CLEAR_OLD_CACHES") {
        event.waitUntil(
            caches.keys().then((keys) =>
                Promise.all(keys.filter((k) => k !== CACHE_NAME).map((k) => caches.delete(k)))
            )
        );
    }
});

self.addEventListener("fetch", (event) => {
    if (event.request.method !== "GET") return;
    const url = new URL(event.request.url);

    // Mise en cache dynamique du logo distant (stale-while-revalidate)
    if (event.request.url === LOGO_REMOTE_URL) {
        event.respondWith(
            caches.match(event.request).then((cached) => {
                const networkFetch = fetch(event.request)
                    .then((res) => {
                        if (res && res.ok) {
                            const copy = res.clone();
                            caches.open(CACHE_NAME).then((c) => c.put(event.request, copy));
                        }
                        return res;
                    })
                    .catch(() => cached);
                return cached || networkFetch;
            })
        );
        return;
    }

    if (url.origin !== self.location.origin) return;

    event.respondWith(
        fetch(event.request)
            .then((response) => {
                if (response && response.status === 200) {
                    const clone = response.clone();
                    caches.open(CACHE_NAME).then((cache) => cache.put(event.request, clone));
                }
                return response;
            })
            .catch(() => caches.match(event.request))
    );
});
