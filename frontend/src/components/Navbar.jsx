import { useEffect, useState } from "react";
import { motion } from "motion/react";
import { ArrowRight, Dumbbell, Menu } from "lucide-react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { SmartButton } from "./Button.jsx";
import { MobileMenu } from "./MobileMenu.jsx";
import { useAuth } from "../context/AuthContext.jsx";
import { NAV_LINKS, scrollToSectionId } from "../utils/navigation.js";

export function Navbar({ activeId = "home", onJoinClick }) {
  const [scrolled, setScrolled] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const { user } = useAuth();
  const location = useLocation();
  const navigate = useNavigate();
  const isHome = location.pathname === "/";

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 24);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  function handleNavSelect(id) {
    if (isHome) {
      scrollToSectionId(id);
    } else {
      navigate(`/#${id}`);
      setTimeout(() => scrollToSectionId(id), 80);
    }
  }

  function handleJoin() {
    if (onJoinClick) {
      onJoinClick();
    } else if (isHome) {
      scrollToSectionId("membership");
    } else {
      navigate("/register");
    }
  }

  return (
    <>
      <header
        className={`fixed inset-x-0 top-0 z-40 transition-all duration-300 ${
          scrolled
            ? "bg-[#090909]/92 backdrop-blur-md border-b border-white/10 shadow-[0_8px_30px_rgba(0,0,0,0.45)]"
            : "bg-gradient-to-b from-[#090909]/90 via-[#090909]/55 to-transparent border-b border-white/5"
        }`}
      >
        <div className="mx-auto flex h-[74px] w-full max-w-[1320px] items-center justify-between px-4 sm:px-6 lg:px-8">
          {/* Logo */}
          <Link
            to="/"
            onClick={(e) => {
              if (isHome) {
                e.preventDefault();
                handleNavSelect("home");
              }
            }}
            className="flex items-center gap-2.5 group focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#E21D35] rounded-lg"
            aria-label="SmartGym home"
          >
            <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-[#E21D35]/15 text-[#E21D35] border border-[#E21D35]/35 shadow-[0_0_16px_rgba(226,29,53,0.25)] transition-transform duration-200 group-hover:scale-105">
              <Dumbbell size={20} strokeWidth={2.5} />
            </span>
            <span className="font-display text-2xl font-bold italic tracking-tight">
              <span className="text-white">Smart</span>
              <span className="text-[#E21D35]">Gym</span>
            </span>
          </Link>

          {/* Desktop Navigation */}
          <nav className="hidden lg:flex items-center gap-1 xl:gap-2" aria-label="Main navigation">
            {NAV_LINKS.map((item) => {
              const active = isHome && activeId === item.id;
              return (
                <a
                  key={item.id}
                  href={`/#${item.id}`}
                  onClick={(e) => {
                    e.preventDefault();
                    handleNavSelect(item.id);
                  }}
                  className={`relative px-3.5 py-2 text-sm font-medium transition-colors duration-200 ${
                    active ? "text-white" : "text-[#B7B7B7] hover:text-white"
                  }`}
                >
                  {item.label}
                  {active && (
                    <motion.span
                      layoutId="smartgym-nav-indicator"
                      className="absolute inset-x-3 -bottom-0.5 h-[2px] rounded-full bg-[#E21D35] shadow-[0_0_10px_#E21D35]"
                      transition={{ type: "spring", stiffness: 380, damping: 32 }}
                    />
                  )}
                </a>
              );
            })}
          </nav>

          {/* Desktop CTA + Mobile Hamburger */}
          <div className="flex items-center gap-3">
            {user && (
              <Link
                to={user.user?.role === "member" ? "/member" : "/admin"}
                className="hidden lg:inline-flex items-center rounded-lg border border-white/15 bg-[#151515] px-3.5 py-2 text-xs font-semibold text-[#B7B7B7] hover:border-white/35 hover:text-white transition-colors"
              >
                Portal
              </Link>
            )}
            <div className="hidden lg:block">
              <SmartButton onClick={handleJoin} className="!min-h-[42px] !px-5 text-sm">
                Join Now <ArrowRight size={16} />
              </SmartButton>
            </div>

            <button
              type="button"
              onClick={() => setMobileOpen(true)}
              aria-label="Open navigation menu"
              aria-expanded={mobileOpen}
              className="flex h-11 w-11 items-center justify-center rounded-lg border border-white/15 bg-[#151515]/90 text-white hover:border-[#E21D35] transition-colors lg:hidden"
            >
              <Menu size={22} />
            </button>
          </div>
        </div>
      </header>

      <MobileMenu
        open={mobileOpen}
        onClose={() => setMobileOpen(false)}
        links={NAV_LINKS}
        activeId={isHome ? activeId : ""}
        onSelectSection={handleNavSelect}
        onJoinClick={handleJoin}
        user={user}
      />
    </>
  );
}
