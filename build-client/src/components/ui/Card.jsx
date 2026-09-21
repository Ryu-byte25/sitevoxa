import { motion } from "framer-motion";

export default function Card({ children, className = "", hover = true, animate = true }) {
  const classes = `group relative overflow-hidden rounded-2xl border border-slate-200/80 bg-white shadow-[0_1px_2px_rgba(15,23,42,0.03),0_10px_30px_rgba(15,23,42,0.04)] transition-all duration-300 dark:border-white/[0.07] dark:bg-slate-900/70 dark:shadow-[0_1px_2px_rgba(0,0,0,0.18),0_18px_45px_rgba(0,0,0,0.16)] ${hover ? "hover:-translate-y-0.5 hover:border-slate-300 hover:shadow-[0_2px_4px_rgba(15,23,42,0.04),0_18px_42px_rgba(15,23,42,0.08)] dark:hover:border-white/[0.12] dark:hover:bg-slate-900/85 dark:hover:shadow-[0_2px_5px_rgba(0,0,0,0.2),0_22px_55px_rgba(0,0,0,0.24)]" : ""} ${className}`;
  const content = <><div className="pointer-events-none absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-emerald-500/30 to-transparent opacity-0 transition-opacity duration-300 group-hover:opacity-100" />{children}</>;

  if (!animate) return <div className={classes}>{content}</div>;

  return (
    <motion.div
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.32, ease: [0.22, 1, 0.36, 1] }}
      className={classes}
    >
      {content}
    </motion.div>
  );
}
