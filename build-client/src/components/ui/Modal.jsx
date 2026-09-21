import { AnimatePresence, motion } from "framer-motion";
import { X } from "lucide-react";

const sizes = { sm: "max-w-md", md: "max-w-xl", lg: "max-w-3xl", xl: "max-w-5xl" };

export default function Modal({ open, onClose, title, children, size = "md" }) {
  return (
    <AnimatePresence>
      {open && (
        <div className="fixed inset-0 z-[100] flex items-end justify-center p-0 sm:items-center sm:p-5">
          <motion.button aria-label="Close modal" className="absolute inset-0 cursor-default bg-black/40 backdrop-blur-[2px]" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={onClose} />
          <motion.div role="dialog" aria-modal="true" initial={{ opacity: 0, y: 24, scale: .98 }} animate={{ opacity: 1, y: 0, scale: 1 }} exit={{ opacity: 0, y: 16, scale: .98 }} transition={{ duration: .2 }} className={`relative max-h-[92vh] w-full overflow-hidden rounded-t-3xl border border-border bg-card shadow-2xl sm:rounded-3xl ${sizes[size] || sizes.md}`}>
            <div className="flex items-center justify-between border-b border-border px-5 py-4 sm:px-6"><div><h2 className="font-semibold tracking-tight">{title}</h2></div><button type="button" onClick={onClose} className="rounded-xl p-2 text-muted-foreground transition hover:bg-muted hover:text-foreground"><X size={18}/></button></div>
            <div className="max-h-[calc(92vh-70px)] overflow-y-auto p-5 sm:p-6">{children}</div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
}
