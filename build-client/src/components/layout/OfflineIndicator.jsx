import { AnimatePresence, motion } from "framer-motion";
import { Cloud, CloudOff, RefreshCw, CheckCircle2 } from "lucide-react";
import { useOffline } from "@/context/OfflineContext";

export default function OfflineIndicator() {
  const { online, pendingChanges, syncing, syncNow } = useOffline();

  return (
    <AnimatePresence mode="wait">
      {!online ? (
        <motion.button
          key="offline"
          type="button"
          onClick={syncNow}
          className="fixed bottom-4 left-1/2 z-[80] flex -translate-x-1/2 items-center gap-2 rounded-full border border-amber-200 bg-amber-50 px-4 py-2 text-xs font-semibold text-amber-800 shadow-lg backdrop-blur dark:border-amber-500/20 dark:bg-amber-950/80 dark:text-amber-200"
          initial={{ opacity: 0, y: 18, scale: 0.96 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          exit={{ opacity: 0, y: 18, scale: 0.96 }}
        >
          <CloudOff size={15} />
          Offline{pendingChanges ? ` · ${pendingChanges} change${pendingChanges === 1 ? "" : "s"} queued` : " · Cached workspace available"}
        </motion.button>
      ) : pendingChanges > 0 ? (
        <motion.button
          key="pending"
          type="button"
          onClick={syncNow}
          disabled={syncing}
          className="fixed bottom-4 left-1/2 z-[80] flex -translate-x-1/2 items-center gap-2 rounded-full border border-green-200 bg-white px-4 py-2 text-xs font-semibold text-slate-700 shadow-lg dark:border-green-500/20 dark:bg-slate-900 dark:text-slate-200"
          initial={{ opacity: 0, y: 18 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: 18 }}
        >
          {syncing ? <RefreshCw size={15} className="animate-spin text-green-600" /> : <Cloud size={15} className="text-green-600" />}
          {syncing ? "Syncing changes…" : `${pendingChanges} offline change${pendingChanges === 1 ? "" : "s"} waiting to sync`}
        </motion.button>
      ) : null}
    </AnimatePresence>
  );
}
