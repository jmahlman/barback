"use client";

import { useEffect, useLayoutEffect, useRef, useState } from "react";

/**
 * The browser side of offline reading. The worker itself, and the rules for
 * what it keeps, are in src/app/sw.js/route.ts.
 */

/** Installs the worker. Mounted once, in the root layout. Renders nothing. */
export function ServiceWorkerRegistration() {
  useEffect(() => {
    // Only for a production build: under `next dev` every file changes all
    // the time, and keeping copies would make the dev server lie.
    if (process.env.NODE_ENV !== "production") return;
    if (!("serviceWorker" in navigator) || !window.isSecureContext) return;
    navigator.serviceWorker.register("/sw.js", { scope: "/" }).catch(() => {
      // Not fatal: Barback works the same online without it.
    });
  }, []);
  return null;
}

/**
 * Deletes this browser's saved copies of the person's pages and photos.
 * Called on sign-out, so the next person to use this device sees none of it.
 */
export async function forgetOfflineCopies(): Promise<void> {
  try {
    navigator.serviceWorker?.controller?.postMessage({ type: "forget" });
    // Also directly, in case no worker is running to receive the message.
    await Promise.all([caches.delete("barback-pages"), caches.delete("barback-media")]);
  } catch {
    // No Cache Storage in this browser: nothing was saved.
  }
}

/**
 * Asks the worker to save these pages now, so the whole recipe book can be
 * read offline and not only the recipes someone happened to open.
 */
export function SaveForOffline({ urls }: { urls: string[] }) {
  useEffect(() => {
    if (!navigator.onLine || urls.length === 0) return;
    const send = () => navigator.serviceWorker?.controller?.postMessage({ type: "warm", urls });
    // On a first visit the worker may not be in control yet.
    if (navigator.serviceWorker?.controller) send();
    else navigator.serviceWorker?.addEventListener("controllerchange", send, { once: true });
  }, [urls]);
  return null;
}

/** Asks the worker whether it answered this page with a saved copy. */
async function isSavedCopy(): Promise<boolean> {
  const worker = navigator.serviceWorker?.controller;
  if (!worker) return false;
  return new Promise((resolve) => {
    const channel = new MessageChannel();
    const timer = window.setTimeout(() => resolve(false), 1000);
    channel.port1.onmessage = (event) => {
      window.clearTimeout(timer);
      resolve(Boolean(event.data?.savedCopy));
    };
    worker.postMessage({ type: "is-saved-copy" }, [channel.port2]);
  });
}

/** Set once the card has been seen, so moving between saved pages does not repeat it. */
const CARD_SEEN = "barback-offline-card-seen";
/** Long enough to read two sentences. */
const CARD_MS = 6000;

function cardSeen(): boolean {
  try {
    return sessionStorage.getItem(CARD_SEEN) === "1";
  } catch {
    return false;
  }
}

function setCardSeen(seen: boolean): void {
  try {
    if (seen) sessionStorage.setItem(CARD_SEEN, "1");
    else sessionStorage.removeItem(CARD_SEEN);
  } catch {
    // Storage blocked: the card may show again, which is harmless.
  }
}

/**
 * While Barback is running offline (the device has no connection, or the
 * server could not be reached and this page is the copy saved last time):
 * first a card explaining what still works, once, then a slim strip across
 * the top for as long as it lasts.
 *
 * Offline, moving between saved pages is a full page load, so "once" is kept
 * in session storage rather than in memory. Going back online clears it, so
 * the next time the card explains again.
 */
export function OfflineNotice() {
  const [offline, setOffline] = useState(false);
  const [savedCopy, setSavedCopy] = useState(false);
  const [phase, setPhase] = useState<"card" | "strip">("strip");
  const strip = useRef<HTMLDivElement>(null);
  const shown = offline || savedCopy;
  const stripShown = shown && phase === "strip";

  // The page makes room for the strip at the top, and the header sits just
  // under it, leaving the notch to the strip.
  useLayoutEffect(() => {
    const root = document.documentElement.style;
    if (!stripShown || !strip.current) return;
    root.setProperty("--offline-strip", `${strip.current.offsetHeight}px`);
    root.setProperty("--header-safe-top", "0px");
    return () => {
      root.removeProperty("--offline-strip");
      root.removeProperty("--header-safe-top");
    };
  }, [stripShown]);

  useEffect(() => {
    let sawOffline = !navigator.onLine;
    const update = () => {
      if (!navigator.onLine) sawOffline = true;
      setOffline(!navigator.onLine);
    };
    // Only a real return to the network resets the card: this page saw the
    // connection go, and it is back now. A page load while the browser counts
    // as online proves nothing (it can be a saved copy served because the
    // server answered 502), and browsers can fire "online" as a page loads
    // while still offline.
    const backOnline = () => {
      if (sawOffline && navigator.onLine) setCardSeen(false);
      update();
    };
    update();
    isSavedCopy().then(setSavedCopy);
    window.addEventListener("online", backOnline);
    window.addEventListener("offline", update);
    return () => {
      window.removeEventListener("online", backOnline);
      window.removeEventListener("offline", update);
    };
  }, []);

  // While running offline, a tapped link loads its page directly instead of
  // going through Next's in-app navigation. That shows the page from memory,
  // asks the server for fresh data, and when the request fails it undoes the
  // switch and reloads, so the screen bounced: Recipes, back to Inventory,
  // then Recipes again. A plain page load goes straight to the saved copy.
  useEffect(() => {
    if (!shown) return;
    const onClick = (event: MouseEvent) => {
      if (event.defaultPrevented || event.button !== 0) return;
      if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
      const link = (event.target as Element | null)?.closest?.("a[href]");
      if (!(link instanceof HTMLAnchorElement)) return;
      if (link.target && link.target !== "_self") return;
      if (link.hasAttribute("download")) return;
      const url = new URL(link.href, window.location.href);
      if (url.origin !== window.location.origin) return;
      // Same page, different section: let the browser just scroll.
      if (url.pathname === window.location.pathname && url.search === window.location.search) {
        return;
      }
      event.preventDefault();
      event.stopPropagation();
      window.location.assign(url.href);
    };
    // Capture on window runs before React's own listeners, so Next never
    // starts its navigation.
    window.addEventListener("click", onClick, true);
    return () => window.removeEventListener("click", onClick, true);
  }, [shown]);

  // The card, once per offline spell, then the strip.
  useEffect(() => {
    if (!shown || cardSeen()) return;
    setCardSeen(true);
    setPhase("card");
    const timer = window.setTimeout(() => setPhase("strip"), CARD_MS);
    return () => window.clearTimeout(timer);
  }, [shown]);

  if (!shown) return null;

  if (phase === "card") {
    return (
      <div
        role="status"
        className="fixed inset-x-0 top-0 z-50 flex justify-center px-3"
        style={{ paddingTop: "calc(0.5rem + env(safe-area-inset-top))" }}
      >
        <button
          type="button"
          onClick={() => setPhase("strip")}
          aria-label="Running offline. Dismiss"
          className="card max-w-md border-bar-700 px-4 py-2 text-center text-sm text-bar-300
            shadow-lg shadow-black/40"
        >
          <span className="block font-medium text-brass-300">Running offline</span>
          Your recipes and inventory are as they were when you last opened them.
          Changes, Discover and barcode lookup need a connection.
        </button>
      </div>
    );
  }

  return (
    <div
      ref={strip}
      role="status"
      className="fixed inset-x-0 top-0 z-50 flex items-center justify-center gap-3 border-b
        border-bar-800 bg-bar-900 px-4 pb-1.5 text-xs text-bar-300"
      style={{ paddingTop: "calc(0.375rem + env(safe-area-inset-top))" }}
    >
      <span>
        <span className="font-medium text-brass-300">Running offline</span>
        <span className="hidden sm:inline">
          {" "}
          · showing your saved recipes and inventory
        </span>
      </span>
      <button
        type="button"
        onClick={() => window.location.reload()}
        className="text-brass-300 underline-offset-4 hover:underline"
      >
        Retry
      </button>
    </div>
  );
}
