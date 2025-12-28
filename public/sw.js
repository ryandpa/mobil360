/* eslint-disable no-restricted-globals */

self.addEventListener("push", (event) => {
  const data = (() => {
    try {
      return event.data ? event.data.json() : null;
    } catch {
      return null;
    }
  })();

  const title = (data && data.title) || "MobilHub";
  const body = (data && data.body) || "Notifikasi baru";
  const url = (data && data.url) || "/dashboard/leads";

  event.waitUntil(
    self.registration.showNotification(title, {
      body,
      icon: "/img/logo-gradation-mobilhub.png",
      badge: "/img/logo-gradation-mobilhub.png",
      data: { url }
    })
  );
});

self.addEventListener("notificationclick", (event) => {
  event.notification.close();
  const url = event.notification?.data?.url || "/dashboard/leads";

  event.waitUntil(
    self.clients.matchAll({ type: "window", includeUncontrolled: true }).then((clientList) => {
      for (const client of clientList) {
        if ("focus" in client) {
          client.focus();
          if ("navigate" in client) return client.navigate(url);
        }
      }
      return self.clients.openWindow(url);
    })
  );
});

