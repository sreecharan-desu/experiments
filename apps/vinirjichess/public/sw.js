/* vinirjichess web push — fetch is not intercepted so Next.js HMR stays intact. */
self.addEventListener("install", (event) => {
  event.waitUntil(self.skipWaiting());
});

self.addEventListener("activate", (event) => {
  event.waitUntil(self.clients.claim());
});

self.addEventListener("push", (event) => {
  let data = {};
  try {
    data = event.data ? event.data.json() : {};
  } catch {
    data = { title: "vinirjichess", body: event.data ? event.data.text() : "" };
  }

  const title = data.title || "vinirjichess";
  const options = {
    body: data.body || "",
    icon: data.icon || new URL("logo.png", self.registration.scope).href,
    badge: data.badge || new URL("logo.png", self.registration.scope).href,
    tag: data.tag || "vinirjichess",
    renotify: Boolean(data.renotify),
    data: { url: data.url || "/" },
  };

  event.waitUntil(self.registration.showNotification(title, options));
});

self.addEventListener("notificationclick", (event) => {
  event.notification.close();
  const raw = (event.notification.data && event.notification.data.url) || "/";
  const url = new URL(raw, self.location.origin).href;
  const path = new URL(url).pathname + new URL(url).search;

  event.waitUntil(
    self.clients.matchAll({ type: "window", includeUncontrolled: true }).then(async (clientList) => {
      for (const client of clientList) {
        if (!client.url.startsWith(self.location.origin) || !("focus" in client)) continue;
        await client.focus();
        try {
          if (typeof client.navigate === "function") {
            await client.navigate(url);
            return;
          }
        } catch {
          /* fall through */
        }
        client.postMessage({ type: "vinirjichess:navigate", url: path });
        return;
      }
      if (self.clients.openWindow) return self.clients.openWindow(url);
      return undefined;
    }),
  );
});
