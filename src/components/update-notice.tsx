"use client";

import { useEffect, useState } from "react";

/**
 * A notice at the top of the page when Barback has been updated since this
 * page loaded, offering Reload.
 *
 * Mostly for the installed app, which can stay open for days: without it, a
 * page left over from the previous build keeps running until something on it
 * breaks. It only compares the build the page was compiled in with the
 * build the server reports now; /api/version is never answered from a saved
 * copy (see src/app/sw.js/route.ts).
 */

/** This page's build, baked in at compile time. */
const PAGE_BUILD = process.env.BARBACK_BUILD_ID;

/** Often enough to notice an update the same day, rarely enough not to matter. */
const CHECK_EVERY_MS = 60 * 60 * 1000;

async function serverBuild(): Promise<string | null> {
  try {
    const response = await fetch("/api/version", { cache: "no-store" });
    // Behind a reverse proxy an expired sign-in can answer with its own login
    // page. That is not an update.
    if (!response.ok || !response.headers.get("content-type")?.includes("json")) {
      return null;
    }
    const body = (await response.json()) as { build?: unknown };
    return typeof body.build === "string" ? body.build : null;
  } catch {
    // Offline, or the server is restarting mid-update: try again later.
    return null;
  }
}

export function UpdateNotice() {
  const [updated, setUpdated] = useState(false);

  useEffect(() => {
    // Every restart of the dev server is a new build; that is not news.
    if (process.env.NODE_ENV !== "production" || !PAGE_BUILD) return;

    let stopped = false;
    const check = async () => {
      if (document.visibilityState !== "visible") return;
      const build = await serverBuild();
      if (!stopped && build && build !== PAGE_BUILD) setUpdated(true);
    };

    const timer = window.setInterval(check, CHECK_EVERY_MS);
    document.addEventListener("visibilitychange", check);
    window.addEventListener("online", check);
    return () => {
      stopped = true;
      window.clearInterval(timer);
      document.removeEventListener("visibilitychange", check);
      window.removeEventListener("online", check);
    };
  }, []);

  if (!updated) return null;

  return (
    <div
      role="status"
      className="fixed inset-x-0 top-0 z-50 flex justify-center px-3"
      style={{ paddingTop: "calc(0.5rem + env(safe-area-inset-top))" }}
    >
      <div className="card flex items-center gap-3 border-brass-400/40 px-4 py-2 shadow-lg shadow-black/40">
        <p className="text-sm text-bar-200">Barback has been updated.</p>
        <button
          type="button"
          onClick={() => window.location.reload()}
          className="btn-primary min-h-9 px-3 text-sm"
        >
          Reload
        </button>
        <button
          type="button"
          onClick={() => setUpdated(false)}
          className="btn-ghost min-h-9 px-2 text-sm text-bar-400"
        >
          Later
        </button>
      </div>
    </div>
  );
}
