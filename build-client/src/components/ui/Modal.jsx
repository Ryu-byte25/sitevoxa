import {
  AnimatePresence,
  motion,
} from "framer-motion";

import { X } from "lucide-react";

const sizes = {
  sm: "sm:max-w-lg",
  md: "sm:max-w-2xl",
  lg: "sm:max-w-4xl",
  xl: "sm:max-w-6xl",
};

export default function Modal({
  open,
  onClose,
  title,
  description,
  children,
  size = "md",
}) {
  return (
    <AnimatePresence>
      {open && (
        <div
          className="
            fixed inset-0 z-[100]
            flex items-end justify-center
            sm:items-center
            sm:p-5
          "
        >
          {/* Backdrop */}
          <motion.button
            type="button"
            aria-label="Close modal"
            className="
              absolute inset-0
              cursor-default
              bg-black/50
              backdrop-blur-[2px]
            "
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={onClose}
          />

          {/* Modal */}
          <motion.div
            role="dialog"
            aria-modal="true"
            initial={{
              opacity: 0,
              y: 28,
              scale: 0.985,
            }}
            animate={{
              opacity: 1,
              y: 0,
              scale: 1,
            }}
            exit={{
              opacity: 0,
              y: 20,
              scale: 0.985,
            }}
            transition={{
              duration: 0.2,
            }}
            className={`
              relative z-10
              flex
              max-h-[94dvh]
              w-full
              flex-col
              overflow-hidden

              rounded-t-[28px]
              border
              border-border
              bg-card
              shadow-2xl

              sm:max-h-[90vh]
              sm:rounded-3xl

              ${sizes[size] || sizes.md}
            `}
          >
            {/* Header */}
            <div
              className="
                flex shrink-0
                items-start justify-between
                gap-4
                border-b border-border
                px-4 py-4

                sm:px-6
                sm:py-5
              "
            >
              <div className="min-w-0">
                <h2
                  className="
                    truncate
                    text-lg font-bold
                    tracking-tight
                    text-foreground

                    sm:text-xl
                  "
                >
                  {title}
                </h2>

                {description && (
                  <p
                    className="
                      mt-1
                      text-xs
                      leading-5
                      text-muted-foreground

                      sm:text-sm
                    "
                  >
                    {description}
                  </p>
                )}
              </div>

              <button
                type="button"
                onClick={onClose}
                className="
                  flex h-10 w-10
                  shrink-0
                  items-center justify-center
                  rounded-xl
                  border border-border
                  bg-background
                  text-muted-foreground
                  transition

                  hover:bg-muted
                  hover:text-foreground

                  active:scale-95
                "
                aria-label="Close modal"
              >
                <X size={18} />
              </button>
            </div>

            {/* Scrollable content */}
            <div
              className="
                min-h-0
                flex-1
                overflow-x-hidden
                overflow-y-auto
                overscroll-contain

                px-4
                py-5

                sm:px-6
                sm:py-6

                pb-[calc(1.25rem+env(safe-area-inset-bottom))]
              "
            >
              {children}
            </div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
}