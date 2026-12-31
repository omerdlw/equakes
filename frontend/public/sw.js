// Shows the earthquake alerts the server pushes and opens the site on click.
self.addEventListener("push", (event) => {
  const data = event.data?.json() ?? {};
  event.waitUntil(
    self.registration.showNotification(data.title ?? "EQuakes", {
      body: data.body,
      tag: data.tag,
      icon: "/icons/icon-192.png",
    }),
  );
});

self.addEventListener("notificationclick", (event) => {
  event.notification.close();
  event.waitUntil(
    self.clients
      .matchAll({ type: "window" })
      .then((open) =>
        open[0] ? open[0].focus() : self.clients.openWindow("/"),
      ),
  );
});
