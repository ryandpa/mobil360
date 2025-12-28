"use client";

import { useEffect } from "react";

export default function RegisterServiceWorker() {
  useEffect(() => {
    if (!("serviceWorker" in navigator)) return;
    navigator.serviceWorker
      .register("/sw.js", { scope: "/" })
      .then(async (reg) => {
        if (process.env.NODE_ENV === "development") {
          // eslint-disable-next-line no-console
          console.debug("[pwa] service worker registered", {
            scope: reg.scope,
            controllerState: navigator.serviceWorker.controller?.state ?? null
          });
        }

        try {
          await navigator.serviceWorker.ready;
          if (process.env.NODE_ENV === "development") {
            // eslint-disable-next-line no-console
            console.debug("[pwa] service worker ready");
          }
        } catch (e) {
          if (process.env.NODE_ENV === "development") {
            // eslint-disable-next-line no-console
            console.debug("[pwa] service worker ready failed", e);
          }
        }
      })
      .catch((e) => {
        if (process.env.NODE_ENV === "development") {
          // eslint-disable-next-line no-console
          console.debug("[pwa] service worker register failed", e);
        }
      });
  }, []);

  return null;
}
