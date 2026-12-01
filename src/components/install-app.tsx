"use client";

import { useEffect, useState, useSyncExternalStore } from "react";
import { CheckIcon, PlusIcon } from "@/components/icons";

/**
 * Installing Barback as an app.
 *
 * Chrome and Edge offer installation through a `beforeinstallprompt` event
 * that fires once, early in a visit, usually long before anyone opens
 * Settings. The listener below runs on every page, from the root layout, and
 * keeps the event until the Settings card asks for it. Safari on iPhone and
 * iPad has no such event at all, so there the card shows the steps instead.
 */

interface InstallPromptEvent extends Event {
  prompt(): Promise<void>;
  userChoice: Promise<{ outcome: "accepted" | "dismissed" }>;
}

let deferred: InstallPromptEvent | null = null;
const listeners = new Set<() => void>();
const notify = () => {
  for (const listener of listeners) listener();
};
const subscribe = (listener: () => void) => {
  listeners.add(listener);
  return () => listeners.delete(listener);
};

/** Mounted once, in the root layout. Renders nothing. */
export function InstallPromptListener() {
  useEffect(() => {
    const onPrompt = (event: Event) => {
      // Hold it for the Settings button rather than letting the browser show
      // its own banner unasked.
      event.preventDefault();
      deferred = event as InstallPromptEvent;
      notify();
    };
    const onInstalled = () => {
      deferred = null;
      notify();
    };
    window.addEventListener("beforeinstallprompt", onPrompt);
    window.addEventListener("appinstalled", onInstalled);
    return () => {
      window.removeEventListener("beforeinstallprompt", onPrompt);
      window.removeEventListener("appinstalled", onInstalled);
    };
  }, []);
  return null;
}

type Situation =
  /** Already running as the installed app. */
  | "installed"
  /** Plain HTTP somewhere other than localhost: no browser will install. */
  | "insecure"
  /** Safari on iPhone or iPad: Share, then Add to Home Screen. */
  | "ios"
  /** Chrome or Edge, with the browser's install offer in hand. */
  | "prompt"
  /** Chrome or Edge without it: already installed, or offered from the menu. */
  | "chromium"
  /** Anything else, e.g. Firefox on a desktop. */
  | "unsupported";

function detect(): Situation {
  const standalone =
    window.matchMedia("(display-mode: standalone)").matches ||
    (navigator as Navigator & { standalone?: boolean }).standalone === true;
  if (standalone) return "installed";
  if (!window.isSecureContext) return "insecure";
  if (deferred) return "prompt";
  const ua = navigator.userAgent;
  const ios =
    /iPhone|iPad|iPod/.test(ua) || (/Macintosh/.test(ua) && navigator.maxTouchPoints > 1);
  if (ios) return "ios";
  if (/Chrome|Chromium|Edg\//.test(ua)) return "chromium";
  return "unsupported";
}

export function InstallAppCard({ publicUrl }: { publicUrl: string }) {
  // Re-read whenever the install offer arrives or is used.
  const version = useSyncExternalStore(
    subscribe,
    () => deferred,
    () => null,
  );
  const [situation, setSituation] = useState<Situation | null>(null);
  const [busy, setBusy] = useState(false);

  // biome-ignore lint/correctness/useExhaustiveDependencies: re-detect when the deferred prompt changes
  useEffect(() => {
    setSituation(detect());
  }, [version]);

  async function install() {
    if (!deferred) return;
    setBusy(true);
    const event = deferred;
    await event.prompt();
    const { outcome } = await event.userChoice;
    // The event can only be used once, whatever the answer.
    deferred = null;
    notify();
    setBusy(false);
    if (outcome === "accepted") setSituation("installed");
  }

  if (situation === null) return null;

  return (
    <div id="install" className="scroll-mt-6 space-y-2">
      <h3 className="text-sm text-bar-200">Install as an app</h3>
      <p className="text-xs text-bar-400">
        Barback in its own window, with no browser controls, an icon on your home
        screen or dock, and shortcuts to Inventory, Recipes and Discover.
      </p>

      {situation === "installed" ? (
        <p className="flex items-center gap-2 text-sm text-citrus-400">
          <CheckIcon className="size-4" />
          You are using the installed app.
        </p>
      ) : situation === "prompt" ? (
        <button type="button" onClick={install} disabled={busy} className="btn-secondary">
          <PlusIcon className="size-4" />
          {busy ? "Waiting for your browser…" : "Install app"}
        </button>
      ) : situation === "ios" ? (
        <ol className="list-decimal space-y-1 pl-5 text-sm text-bar-300">
          <li>
            Tap <span className="text-bar-200">Share</span>. In newer versions of iOS
            it is in the <span className="text-bar-200">⋯</span> menu next to the
            address bar.
          </li>
          <li>
            Choose <span className="text-bar-200">Add to Home Screen</span>. If it is
            not in the list, tap <span className="text-bar-200">View More</span>.
          </li>
          <li>
            Leave <span className="text-bar-200">Open as Web App</span> on, then tap{" "}
            <span className="text-bar-200">Add</span>.
          </li>
        </ol>
      ) : situation === "chromium" ? (
        <p className="text-sm text-bar-300">
          Use <span className="text-bar-200">Install Barback</span> in your
          browser&rsquo;s menu, or the install icon in the address bar. If neither is
          there, it is already installed on this device.
        </p>
      ) : situation === "insecure" ? (
        <p className="text-sm text-bar-300">
          Installing needs a secure connection.{" "}
          {publicUrl.startsWith("https://") ? (
            <>
              Open Barback at{" "}
              <a href={publicUrl} className="text-brass-300 underline-offset-4 hover:underline">
                {publicUrl}
              </a>{" "}
              to install it.
            </>
          ) : (
            "Serve Barback over HTTPS, for example behind your reverse proxy, to install it."
          )}
        </p>
      ) : (
        <p className="text-sm text-bar-300">
          This browser cannot install apps. Chrome or Edge can, and so can Safari on
          an iPhone or iPad.
        </p>
      )}
    </div>
  );
}
