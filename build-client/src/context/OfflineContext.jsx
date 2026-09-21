import { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";
import { getOfflineQueueCount, isBrowserOnline, replayQueuedMutations, subscribeOfflineState } from "@/offline/offlineManager";

const OfflineContext = createContext(null);

export function OfflineProvider({ children }) {
  const [online, setOnline] = useState(isBrowserOnline());
  const [pendingChanges, setPendingChanges] = useState(0);
  const [syncing, setSyncing] = useState(false);
  const [lastSyncedAt, setLastSyncedAt] = useState(null);

  const refresh = useCallback(async () => {
    try { setPendingChanges(await getOfflineQueueCount()); } catch { setPendingChanges(0); }
  }, []);

  const syncNow = useCallback(async () => {
    if (!navigator.onLine) return;
    setSyncing(true);
    try {
      const result = await replayQueuedMutations();
      setPendingChanges(result.remaining);
      if (result.synced > 0) setLastSyncedAt(Date.now());
    } finally {
      setSyncing(false);
    }
  }, []);

  useEffect(() => {
    const handleOnline = () => { setOnline(true); syncNow(); };
    const handleOffline = () => setOnline(false);
    window.addEventListener("online", handleOnline);
    window.addEventListener("offline", handleOffline);
    const unsubscribe = subscribeOfflineState(refresh);
    refresh();
    return () => {
      window.removeEventListener("online", handleOnline);
      window.removeEventListener("offline", handleOffline);
      unsubscribe();
    };
  }, [refresh, syncNow]);

  const value = useMemo(() => ({ online, pendingChanges, syncing, lastSyncedAt, refresh, syncNow }), [online, pendingChanges, syncing, lastSyncedAt, refresh, syncNow]);
  return <OfflineContext.Provider value={value}>{children}</OfflineContext.Provider>;
}

export function useOffline() {
  const context = useContext(OfflineContext);
  if (!context) throw new Error("useOffline must be used inside OfflineProvider.");
  return context;
}
