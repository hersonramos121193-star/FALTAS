const CACHE_NAME = "ausentismo-mmx-v35"; // v35: borra la caché vieja (plantilla con catálogo de empleados)
const ASSETS = [
  "./index.html",
  "./manifest.json",
  "./icon-192.png",
  "./icon-512.png",
  "./plantilla_ausentismo_metelmex.xlsx"
];

self.addEventListener("install", (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) => cache.addAll(ASSETS))
  );
  self.skipWaiting();
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches.keys().then((keys) =>
      Promise.all(
        keys.filter((k) => k !== CACHE_NAME).map((k) => caches.delete(k))
      )
    )
  );
  self.clients.claim();
});

/*
  Estrategia: NETWORK-FIRST.
  Siempre se intenta traer la versión más reciente de internet primero.
  Solo se usa la copia guardada en caché si no hay conexión a internet.
  Esto evita que la app se quede "atorada" mostrando una versión vieja
  después de subir cambios nuevos a GitHub.
*/
self.addEventListener("fetch", (event) => {
  if (event.request.method !== "GET") return;
  const url = new URL(event.request.url);
  if (url.origin !== self.location.origin) return; // otros sitios: que el navegador use su propia caché
  // vendor/ (Excel y gráficas) casi nunca cambia: primero la copia guardada. Si se actualiza una librería, cambiar CACHE_NAME.
  const guardada = url.pathname.includes("/vendor/") ? caches.match(event.request) : Promise.resolve();
  event.respondWith(
    guardada.then((copia) => copia || fetch(event.request, { cache: "no-store" })
      .then((networkResponse) => {
        if (networkResponse && networkResponse.status === 200) {
          const clone = networkResponse.clone();
          caches.open(CACHE_NAME).then((cache) => cache.put(event.request, clone));
        }
        return networkResponse;
      })
      .catch(() => caches.match(event.request)))
  );
});
