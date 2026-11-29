import { isClairWashKey } from "./storage-keys";

export const DATA_CHANGED_EVENT = "ClairWash:data-changed";

type DataChangedListener = () => void;

const listeners = new Set<DataChangedListener>();
let bridgeInstalled = false;

function notifyListeners(): void {
  for (const listener of [...listeners]) {
    listener();
  }
}

function installCrossTabBridge(): void {
  if (typeof window === "undefined" || bridgeInstalled) {
    return;
  }

  window.addEventListener("storage", (event) => {
    if (event.key && isClairWashKey(event.key)) {
      notifyListeners();
    }
  });

  bridgeInstalled = true;
}

export function emitDataChanged(): void {
  notifyListeners();

  if (typeof window !== "undefined") {
    window.dispatchEvent(new Event(DATA_CHANGED_EVENT));
  }
}

export function subscribeDataChanged(listener: DataChangedListener): () => void {
  installCrossTabBridge();
  listeners.add(listener);

  return () => {
    listeners.delete(listener);
  };
}
