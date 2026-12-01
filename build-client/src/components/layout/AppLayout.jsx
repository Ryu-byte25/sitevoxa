import { AnimatePresence, motion } from "framer-motion";
import { useState } from "react";
import { Outlet, useLocation } from "react-router-dom";

import Sidebar from "./Sidebar";
import Topbar from "./Topbar";
import WorkerPortalLayout from "./WorkerPortalLayout";
import { useAuth } from "@/context/AuthContext";

const pageVariants = {
  initial: {
    opacity: 0,
    y: 10,
    scale: 0.995,
  },
  animate: {
    opacity: 1,
    y: 0,
    scale: 1,
  },
  exit: {
    opacity: 0,
    y: -6,
    scale: 0.998,
  },
};

const pageTransition = {
  duration: 0.32,
  ease: [0.22, 1, 0.36, 1],
};

export default function AppLayout() {
  const location = useLocation();
  const { isWorker } = useAuth();
  const [mobileNavOpen, setMobileNavOpen] = useState(false);

  const [sidebarCollapsed, setSidebarCollapsed] = useState(() => {
    if (typeof window === "undefined") return false;

    return (
      window.localStorage.getItem("buildsync-sidebar-collapsed") === "true"
    );
  });

  const toggleSidebar = () => {
    setSidebarCollapsed((current) => {
      const next = !current;

      window.localStorage.setItem(
        "buildsync-sidebar-collapsed",
        String(next)
      );

      return next;
    });
  };

  return (
    <div className="h-screen w-full overflow-hidden bg-background text-foreground transition-colors duration-300">
      <Sidebar
        mobileOpen={mobileNavOpen}
        collapsed={sidebarCollapsed}
        onToggle={toggleSidebar}
        onClose={() => setMobileNavOpen(false)}
      />

      <div
        className={`flex h-screen min-w-0 flex-col bg-background transition-[margin] duration-300 md:ml-[272px] ${
          sidebarCollapsed ? "md:ml-[76px]" : ""
        }`}
      >
        <div
          className={`fixed right-0 top-0 z-40 transition-[left] duration-300 md:left-[272px] ${
            sidebarCollapsed ? "md:left-[76px]" : ""
          }`}
        >
          <Topbar onMenuClick={() => setMobileNavOpen(true)} />
        </div>

        <main className="min-h-0 flex-1 overflow-x-hidden overflow-y-auto bg-background text-foreground transition-colors duration-300 px-4 pt-[88px] pb-6 sm:px-5 md:px-6 lg:px-8 lg:pb-8">
          <AnimatePresence mode="wait" initial={false}>
            <motion.div
              key={location.pathname}
              variants={pageVariants}
              initial="initial"
              animate="animate"
              exit="exit"
              transition={pageTransition}
              className="min-h-full"
              onAnimationStart={() => setMobileNavOpen(false)}
            >
              <Outlet />
            </motion.div>
          </AnimatePresence>
        </main>
      </div>
    </div>
  );
}
