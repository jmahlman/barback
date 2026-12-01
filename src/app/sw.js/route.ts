/**
 * The service worker, served from a route rather than as a static file so
 * that every build gets its own copy (the browser installs a worker again only
 * when its bytes change) and so it can be switched off at runtime.
 *
 * What it does, and only this:
 *
 *  - Keeps copies of the pages worth reading offline: the Bar page,
 *    Inventory, the recipe book and each recipe. Always fetched fresh while
 *    online; the copy is used only when the network fails. Search and
 *    filters on those pages run in the browser, so they work on the copy.
 *  - Keeps the build's scripts and styles, and photos, so a saved page can
 *    still draw itself.
 *  - Offline, everything else (Discover, barcode lookup, Settings, saving a
 *    change) gets a short page saying it needs a connection.
 *
 * Privacy: copies are made only of signed-in pages, never of a sign-in page
 * or anything redirected, and they are deleted when the person signs out
 * (src/components/sign-out-button.tsx) or when one of these pages redirects,
 * which is how an expired session shows up, Barback's or a reverse proxy's.
 *
 * A saved copy is used when the network fails, and also when the server
 * answers with a 5xx: behind a reverse proxy, Barback being down looks like
 * "502 Bad Gateway" rather than no connection.
 *
 * BARBACK_OFFLINE=false serves a worker that deletes every Barback cache and
 * unregisters itself instead: an escape hatch, if offline copies ever cause
 * trouble, that reaches browsers on their next visit.
 */
export const dynamic = "force-dynamic";

const BUILD = process.env.BARBACK_BUILD_ID ?? "dev";

const OFFLINE_PAGE = `<!doctype html><html lang="en"><head><meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<meta name="theme-color" content="#0b0a0c"><title>Offline · Barback</title>
<style>
  body{margin:0;min-height:100dvh;display:flex;align-items:center;justify-content:center;
    background:#0b0a0c;color:#d9d4cc;font:16px/1.5 system-ui,-apple-system,sans-serif;
    padding:env(safe-area-inset-top) 24px env(safe-area-inset-bottom)}
  main{max-width:22rem;text-align:center}
  h1{font-family:Georgia,serif;font-weight:400;color:#e8c378;margin:0 0 .5rem}
  p{color:#9c968a;margin:.5rem 0}
  nav{display:flex;gap:.75rem;justify-content:center;margin-top:1.25rem}
  a{color:#0b0a0c;background:#dca845;border-radius:.75rem;padding:.6rem 1rem;text-decoration:none;font-weight:500}
  a.alt{background:#1c1a1f;color:#d9d4cc;border:1px solid #2a2620}
</style></head><body><main>
<h1>You're offline</h1>
<p>This page needs a connection. Discover, barcode lookup, Settings and saving changes all do.</p>
<p>Your recipe book and inventory are saved on this device, as they were the last time you opened them.</p>
<nav><a href="/recipes">Recipes</a><a class="alt" href="/inventory">Inventory</a></nav>
</main></body></html>`;

const WORKER = /* js */ `
const BUILD = ${JSON.stringify(BUILD)};
const PAGES = "barback-pages";     // the person's own pages: deleted on sign-out
const MEDIA = "barback-media";     // their photos: deleted on sign-out
const STATIC = "barback-static";   // the app's own scripts, styles and icons
const OFFLINE_PAGE = ${JSON.stringify(OFFLINE_PAGE)};

// Pages worth reading offline. Not /recipes/new or /recipes/<id>/edit:
// those exist to save something, which needs the server anyway.
const READABLE = [/^\\/$/, /^\\/inventory$/, /^\\/recipes$/, /^\\/recipes\\/[^/]+$/];
const isReadable = (path) => path !== "/recipes/new" && READABLE.some((r) => r.test(path));

// Enough for a well-stocked bar without ever growing without bound.
const LIMITS = { [PAGES]: 400, [MEDIA]: 400, [STATIC]: 300 };

async function trim(name) {
  const cache = await caches.open(name);
  const keys = await cache.keys();
  for (const key of keys.slice(0, Math.max(0, keys.length - LIMITS[name]))) await cache.delete(key);
}

async function put(name, request, response) {
  const cache = await caches.open(name);
  await cache.put(request, response);
  trim(name);
}

// A page saved ahead of time has never run in this browser, so the scripts
// and styles it needs were never downloaded. Fetch them now, or the saved
// page could not start offline.
async function saveAssetsOf(response) {
  const html = await response.text();
  const found = new Set(html.match(/\\/_next\\/static\\/[^"'\\s)\\\\]+/g) || []);
  const cache = await caches.open(STATIC);
  for (const path of found) {
    if (await cache.match(path)) continue;
    try {
      const asset = await fetch(path);
      if (asset.ok && !asset.redirected) await cache.put(path, asset);
    } catch {}
  }
}

async function forgetPersonal() {
  await Promise.all([caches.delete(PAGES), caches.delete(MEDIA)]);
}

self.addEventListener("install", () => self.skipWaiting());

self.addEventListener("activate", (event) => {
  event.waitUntil(
    (async () => {
      // Anything this version does not use, e.g. from an older layout.
      const keep = new Set([PAGES, MEDIA, STATIC]);
      for (const key of await caches.keys()) {
        if (key.startsWith("barback-") && !keep.has(key)) await caches.delete(key);
      }
      await self.clients.claim();
    })(),
  );
});

self.addEventListener("message", (event) => {
  const data = event.data || {};
  if (data.type === "forget") event.waitUntil(forgetPersonal());
  if (data.type === "is-saved-copy" && event.ports[0]) {
    const id = event.source && event.source.id;
    event.ports[0].postMessage({ savedCopy: Boolean(id && savedCopyClients.has(id)) });
    if (id) savedCopyClients.delete(id);
  }
  // Save recipe pages ahead of time, so the whole book reads offline and not
  // only the recipes someone happened to open.
  if (data.type === "warm" && Array.isArray(data.urls)) {
    event.waitUntil(
      (async () => {
        const cache = await caches.open(PAGES);
        for (const url of data.urls.slice(0, LIMITS[PAGES])) {
          const path = new URL(url, self.location.origin).pathname;
          if (!isReadable(path)) continue;
          try {
            const response = await fetch(path, { credentials: "same-origin" });
            if (isSavablePage(response)) {
              await cache.put(path, response.clone());
              await saveAssetsOf(response);
            }
          } catch {}
        }
      })(),
    );
  }
});

function isSavablePage(response) {
  return (
    response.ok &&
    response.status === 200 &&
    !response.redirected &&
    response.type === "basic" &&
    (response.headers.get("content-type") || "").includes("text/html")
  );
}

function offlineResponse() {
  return new Response(OFFLINE_PAGE, {
    status: 503,
    headers: { "content-type": "text/html; charset=utf-8", "cache-control": "no-store" },
  });
}

// Pages that were answered with a saved copy, so they can say so. Asked for
// by the page itself once it has loaded (see "is-saved-copy" below).
const savedCopyClients = new Set();

async function savedCopy(url, clientId) {
  if (!isReadable(url.pathname)) return null;
  const saved = await caches.match(url.pathname, { cacheName: PAGES });
  if (saved && clientId) savedCopyClients.add(clientId);
  return saved;
}

async function navigation(request, url, clientId) {
  let response;
  try {
    response = await fetch(request);
  } catch {
    // No network, or nothing listening.
    return (await savedCopy(url, clientId)) || offlineResponse();
  }

  if (isReadable(url.pathname)) {
    if (response.type === "opaqueredirect" || response.redirected) {
      // These pages only redirect someone who is not signed in: Barback's own
      // sign-in page, or a reverse proxy's (Authelia and the like) when the
      // session has run out. Either way, their copies go too.
      await forgetPersonal();
    } else if (response.status >= 500) {
      // The network is fine but the server is not: a reverse proxy answering
      // "502 Bad Gateway" because Barback is down or restarting. As good as
      // offline, so the saved copy is better than the error page.
      const saved = await savedCopy(url, clientId);
      if (saved) return saved;
    } else if (isSavablePage(response)) {
      await put(PAGES, url.pathname, response.clone());
      // Usually already loaded by the page itself; this catches the rest.
      saveAssetsOf(response.clone());
    }
  }
  return response;
}

// Content-hashed build files never change: the saved copy is the file.
async function cacheFirst(request, name, isWanted) {
  const saved = await caches.match(request, { cacheName: name });
  if (saved) return saved;
  const response = await fetch(request);
  if (response.ok && !response.redirected && isWanted(response)) put(name, request, response.clone());
  return response;
}

// Photos and icons: the network when there is one, the copy when not.
async function networkFirst(request, name, isWanted) {
  try {
    const response = await fetch(request);
    if (response.ok && !response.redirected && isWanted(response)) put(name, request, response.clone());
    return response;
  } catch {
    const saved = await caches.match(request, { cacheName: name });
    if (saved) return saved;
    throw new Error("offline");
  }
}

const isImage = (r) => (r.headers.get("content-type") || "").startsWith("image/");

self.addEventListener("fetch", (event) => {
  const { request } = event;
  if (request.method !== "GET") return;
  const url = new URL(request.url);
  if (url.origin !== self.location.origin) return;
  if (url.pathname === "/sw.js" || url.pathname === "/api/version") return;

  if (request.mode === "navigate") {
    event.respondWith(navigation(request, url, event.resultingClientId));
    return;
  }
  // Next's own page-to-page fetches: left to the network. When they fail,
  // Next falls back to an ordinary navigation, which lands above.
  if (request.headers.get("RSC") || url.searchParams.has("_rsc")) return;

  if (url.pathname.startsWith("/_next/static/")) {
    event.respondWith(cacheFirst(request, STATIC, () => true));
    return;
  }
  if (url.pathname.startsWith("/_next/image") || url.pathname.startsWith("/api/uploads/")) {
    event.respondWith(networkFirst(request, MEDIA, isImage));
    return;
  }
  if (/^\\/(icons\\/|icon\\.svg$|fonts\\/|images\\/|manifest\\.webmanifest$)/.test(url.pathname)) {
    event.respondWith(networkFirst(request, STATIC, () => true));
  }
  // Everything else, /api included, goes to the network untouched.
});
`;

/** Undoes everything above, for BARBACK_OFFLINE=false. */
const KILL_SWITCH = /* js */ `
self.addEventListener("install", () => self.skipWaiting());
self.addEventListener("activate", (event) => {
  event.waitUntil((async () => {
    for (const key of await caches.keys()) if (key.startsWith("barback-")) await caches.delete(key);
    await self.registration.unregister();
  })());
});
`;

function offlineEnabled(): boolean {
  return (process.env.BARBACK_OFFLINE ?? "true").trim().toLowerCase() !== "false";
}

export function GET() {
  return new Response(offlineEnabled() ? WORKER : KILL_SWITCH, {
    headers: {
      "content-type": "application/javascript; charset=utf-8",
      // Always asked for fresh, so an update or the kill switch arrives on
      // the next visit rather than whenever an HTTP cache lets go.
      "cache-control": "no-cache, no-store, must-revalidate",
    },
  });
}
