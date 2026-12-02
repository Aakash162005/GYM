import { useEffect } from "react";
import { AnimatePresence, motion } from "motion/react";
import { ArrowRight, Dumbbell, LogIn, X } from "lucide-react";
import { Link } from "react-router-dom";
import { SmartButton } from "./Button.jsx";
import { useReducedMotion } from "../hooks/useReducedMotion.js";

export function MobileMenu({
  open,
  onClose,
  links,
  activeId,
  onSelectSection,
  onJoinClick,
  user,
}) {
  const reduced = useReducedMotion();

  useEffect(() => {
    if (!open) return undefined;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";

    const handleKey = (event) => {
      if (event.key === "Escape") onClose();
    };
    window.addEventListener("keydown", handleKey);

    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener("keydown", handleKey);
    };
  }, [open, onClose]);

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          className="fixed inset-0 z-50 lg:hidden"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: reduced ? 0 : 0.2 }}
        >
          {/* Backdrop */}
          <button
            type="button"
            aria-label="Close navigation menu"
            onClick={onClose}
            className="absolute inset-0 bg-black/75 backdrop-blur-sm"
          />

          {/* Slide-in Drawer */}
          <motion.aside
            role="dialog"
            aria-modal="true"
            aria-label="Mobile navigation"
            className="relative ml-auto flex h-full w-full max-w-[360px] flex-col bg-[#0E0E0E] border-l border-white/10 px-6 py-5 shadow-2xl"
            initial={reduced ? false : { x: "100%" }}
            animate={{ x: 0 }}
            exit={reduced ? { opacity: 0 } : { x: "100%" }}
            transition={{ type: "tween", duration: reduced ? 0 : 0.28, ease: [0.22, 1, 0.36, 1] }}
          >
            <div className="flex items-center justify-between border-b border-white/10 pb-4">
              <a
                href="#home"
                onClick={(e) => {
                  e.preventDefault();
                  onSelectSection("home");
                  onClose();
                }}
                className="flex items-center gap-2.5"
              >
                <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-[#E21D35]/15 text-[#E21D35] border border-[#E21D35]/30">
                  <Dumbbell size={20} strokeWidth={2.4} />
                </span>
                <span className="font-display text-2xl font-bold italic tracking-tight">
                  <span className="text-white">Smart</span>
                  <span className="text-[#E21D35]">Gym</span>
                </span>
              </a>

              <button
                type="button"
                onClick={onClose}
                aria-label="Close navigation menu"
                className="flex h-11 w-11 items-center justify-center rounded-lg border border-white/10 bg-[#1C1C1C] text-white hover:border-[#E21D35] transition-colors"
              >
                <X size={20} />
              </button>
            </div>

            <nav className="no-scrollbar mt-6 flex flex-1 flex-col gap-1.5 overflow-y-auto" aria-label="Mobile links">
              {links.map((item, idx) => {
                const isActive = activeId === item.id;
                return (
                  <motion.a
                    key={item.id}
                    href={`#${item.id}`}
                    onClick={(e) => {
                      e.preventDefault();
                      onSelectSection(item.id);
                      onClose();
                    }}
                    initial={reduced ? false : { opacity: 0, x: 18 }}
                    animate={{ opacity: 1, x: 0 }}
                    transition={{ delay: reduced ? 0 : 0.04 * idx, duration: 0.22 }}
                    className={`flex min-h-[48px] items-center justify-between rounded-lg px-4 text-base font-medium transition-colors ${
                      isActive
                        ? "bg-[#E21D35]/15 text-white border-l-2 border-[#E21D35]"
                        : "text-[#B7B7B7] hover:bg-white/5 hover:text-white"
                    }`}
                  >
                    <span>{item.label}</span>
                    {isActive && <span className="h-2 w-2 rounded-full bg-[#E21D35]" />}
                  </motion.a>
                );
              })}
            </nav>

            <div className="mt-6 space-y-3 border-t border-white/10 pt-5">
              <SmartButton
                fullWidth
                onClick={() => {
                  onClose();
                  onJoinClick();
                }}
              >
                Join Now <ArrowRight size={17} />
              </SmartButton>

              {user ? (
                <Link
                  to={user.user?.role === "member" ? "/member" : "/admin"}
                  onClick={onClose}
                  className="flex min-h-[44px] w-full items-center justify-center gap-2 rounded-lg border border-white/15 bg-[#1C1C1C] text-sm font-medium text-white hover:border-[#E21D35]"
                >
                  <LogIn size={16} className="text-[#E21D35]" />
                  Member Portal
                </Link>
              ) : (
                <Link
                  to="/login"
                  onClick={onClose}
                  className="flex min-h-[44px] w-full items-center justify-center gap-2 rounded-lg border border-white/15 bg-[#1C1C1C] text-sm font-medium text-[#B7B7B7] hover:text-white hover:border-white/30"
                >
                  <LogIn size={16} className="text-[#E21D35]" />
                  Member Sign In
                </Link>
              )}
              <p className="text-center text-xs text-[#B7B7B7]/80">
                Baner Road, Pune • Open 5:30 AM – 10:00 PM
              </p>
            </div>
          </motion.aside>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
