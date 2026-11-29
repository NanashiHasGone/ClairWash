import { subscribeDataChanged } from "@/lib/storage/storage-events";

export function subscribeToDataChanges(listener: () => void): () => void {
  return subscribeDataChanged(listener);
}
