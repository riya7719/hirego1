"use client";
import { useEffect, useState } from "react";

type BIP = Event & { prompt: () => Promise<void> };

/** Registers the service worker and shows an "Install app" button when the browser allows it. */
export function InstallButton() {
  const [evt, setEvt] = useState<BIP | null>(null);
  const [ios, setIos] = useState(false);

  useEffect(() => {
    navigator.serviceWorker?.register("/sw.js");
    const standalone = matchMedia("(display-mode: standalone)").matches;
    setIos(!standalone && /iphone|ipad/i.test(navigator.userAgent));
    const h = (e: Event) => { e.preventDefault(); setEvt(e as BIP); };
    addEventListener("beforeinstallprompt", h);
    return () => removeEventListener("beforeinstallprompt", h);
  }, []);

  if (evt)
    return (
      <button onClick={() => evt.prompt().then(() => setEvt(null))} className="mt-3 w-full rounded-full border-2 border-red-600 text-red-600 font-bold py-3">
        📲 Install app on phone
      </button>
    );
  if (ios) return <p className="mt-3 text-sm text-gray-600">📲 To install: tap Share ⬆️ then &quot;Add to Home Screen&quot;</p>;
  return null;
}
