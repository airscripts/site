import { IS_OFFLINE } from "../../offline/switch";

/** Late enough that it never competes with what the visitor came for, in milliseconds. */
const LATER = 3000;

interface Connection {
  saveData?: boolean;
}

/** Saves the site in the browser, so that the next visit works without a connection. */
export function startOffline() {
  const { connection } = navigator as Navigator & { connection?: Connection };

  if (!IS_OFFLINE || !import.meta.env.PROD || !("serviceWorker" in navigator)) return;

  // Whoever wants to save data did not ask for pages that they may never open.
  if (connection?.saveData) return;

  const register = () => {
    // A browser that refuses, as some do in a private window, simply has no saved site.
    navigator.serviceWorker.register("/sw.js", { updateViaCache: "none" }).catch(() => {});
  };

  const wait = () => setTimeout(register, LATER);

  if (document.readyState === "complete") wait();
  else addEventListener("load", wait, { once: true });
}
