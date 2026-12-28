const cacheName = "drop-practice-13";
const assets = [
  "/sandbox.html",
  "/app.js?v=secure13",
  "/network.js","/urgent.js","/enrol.js","/device.js","/alerts.js","/planner.js","/matches.js","/home.js",
  "/relay.js","/public-key.js","/launch.css",
  "/regions.js",
  "/network.css",
  "/engine.js",
  "/locale.js",
  "/controls.js",
  "/guide.js", "/references.html",
  "/community.js",
  "/community.css",
  "/style.css?v=secure13",
  "/demo.js",
  "/demo.json",
  "/leaflet/leaflet.js",
  "/leaflet/leaflet.css",
  "/area.svg",
  "/manrope.woff2",
  "/qr.js",
];
self.addEventListener("install", (event) =>
  event.waitUntil(caches.open(cacheName).then((c) => c.addAll(assets))),
);
self.addEventListener("activate", (event) =>
  event.waitUntil(
    caches
      .keys()
      .then((keys) =>
        Promise.all(
          keys
            .filter((k) => k.startsWith("drop-practice-") && k !== cacheName)
            .map((k) => caches.delete(k)),
        ),
      ),
  ),
);
self.addEventListener("fetch", (event) => {
  const req = event.request,
    url = new URL(req.url);
  if (req.method !== "GET" || url.origin !== location.origin) return;
  if (url.pathname === "/" && req.mode === "navigate") {
    event.respondWith(
      fetch(req).catch(() =>
        Response.redirect(new URL("/sandbox.html", location.origin).href),
      ),
    );
    return;
  }
  if (assets.includes(url.pathname + url.search))
    event.respondWith(fetch(req).catch(() => caches.match(req)));
});
self.addEventListener("notificationclick", (e) => {
  e.notification.close();
  e.waitUntil(clients.openWindow(e.notification.data?.donor ? "/#register" : "/#requests"));
});
self.addEventListener("push",e=>e.waitUntil(self.registration.showNotification("Drop of Home",{
 body:"Check your donor inbox for an update.",tag:"donorInbox",icon:"/mark192.png",data:{donor:true}
})));
