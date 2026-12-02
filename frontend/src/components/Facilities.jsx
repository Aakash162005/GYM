import { useEffect, useRef, useState } from "react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { AnimatePresence, motion } from "motion/react";
import {
  Activity,
  ArrowRight,
  CheckCircle2,
  Disc,
  Dumbbell,
  Flame,
  UserCheck,
  X,
} from "lucide-react";
import { FACILITIES } from "../data/facilities.js";
import { SmartButton } from "./Button.jsx";
import { useReducedMotion } from "../hooks/useReducedMotion.js";

gsap.registerPlugin(ScrollTrigger);

const ICON_MAP = {
  Dumbbell,
  Activity,
  Disc,
  Flame,
  UserCheck,
};

export function Facilities({ onJoinClick }) {
  const sectionRef = useRef(null);
  const [selectedFacility, setSelectedFacility] = useState(null);
  const reduced = useReducedMotion();

  useEffect(() => {
    if (reduced || !sectionRef.current) return undefined;

    const ctx = gsap.context(() => {
      gsap.fromTo(
        ".facility-card-anim",
        { y: 18, opacity: 0.75 },
        {
          y: 0,
          opacity: 1,
          duration: 0.45,
          stagger: 0.05,
          ease: "power2.out",
          scrollTrigger: { trigger: ".facilities-grid", start: "top 95%", once: true },
        },
      );
    }, sectionRef);

    return () => ctx.revert();
  }, [reduced]);

  useEffect(() => {
    if (!selectedFacility) return undefined;
    const onKey = (e) => {
      if (e.key === "Escape") setSelectedFacility(null);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [selectedFacility]);

  return (
    <section
      id="facilities"
      ref={sectionRef}
      className="relative bg-[#090909] py-14 sm:py-16 lg:py-24"
    >
      <div className="mx-auto max-w-[1320px] px-4 sm:px-6 lg:px-8">
        <div className="mb-8 sm:mb-10 flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <p className="mb-2 text-xs font-semibold uppercase tracking-[0.18em] text-[#E21D35]">
              Training Zones
            </p>
            <h2 className="heading-athletic section-heading text-white">
              OUR <span className="text-[#E21D35]">FACILITIES</span>
            </h2>
            <p className="mt-2 text-sm sm:text-base text-[#B7B7B7]">
              Everything you need for a complete fitness experience.
            </p>
          </div>
          <p className="text-xs uppercase tracking-[0.14em] text-[#B7B7B7]/80">
            5 Dedicated Performance Zones
          </p>
        </div>

        {/* 1 col on <375px, 2 col on 375px+, 3 col tablet, 5 col desktop */}
        <div className="facilities-grid grid grid-cols-1 xs:grid-cols-2 md:grid-cols-3 lg:grid-cols-5 gap-4">
          {FACILITIES.map((item, idx) => {
            const Icon = ICON_MAP[item.iconName] || Dumbbell;
            const isLast = idx === FACILITIES.length - 1;
            return (
              <article
                key={item.id}
                className={`facility-card-anim group relative flex flex-col overflow-hidden rounded-2xl border border-white/10 bg-[#1C1C1C] transition-all duration-300 hover:-translate-y-1.5 hover:border-[#E21D35]/60 hover:shadow-[0_14px_38px_rgba(226,29,53,0.18)] ${
                  isLast ? "xs:col-span-2 md:col-span-1" : ""
                }`}
              >
                <div className="relative aspect-[4/3] xs:aspect-[3/4] w-full overflow-hidden">
                  <img
                    src={item.image}
                    alt={item.alt}
                    loading="lazy"
                    className="h-full w-full object-cover transition-transform duration-700 group-hover:scale-108"
                  />
                  <div
                    className="absolute inset-0"
                    style={{
                      background:
                        "linear-gradient(180deg, rgba(9,9,9,0.12) 0%, rgba(9,9,9,0.55) 55%, #1C1C1C 100%)",
                    }}
                  />
                  <div className="absolute left-3.5 top-3.5 flex h-10 w-10 items-center justify-center rounded-xl border border-white/15 bg-[#090909]/80 text-[#E21D35] backdrop-blur-md transition-colors group-hover:bg-[#E21D35] group-hover:text-white">
                    <Icon size={20} />
                  </div>
                </div>

                <div className="flex flex-1 flex-col justify-between p-4 pt-2">
                  <div>
                    <h3 className="font-display text-xl font-bold uppercase tracking-wide text-white">
                      {item.title}
                    </h3>
                    <p className="mt-1.5 text-xs sm:text-[13px] leading-relaxed text-[#B7B7B7]">
                      {item.description}
                    </p>
                  </div>

                  <button
                    type="button"
                    onClick={() => setSelectedFacility(item)}
                    className="mt-4 inline-flex min-h-[40px] w-full items-center justify-between rounded-lg border border-white/10 bg-[#151515] px-3.5 text-xs font-semibold uppercase tracking-wider text-white transition-colors hover:border-[#E21D35] hover:bg-[#E21D35]"
                  >
                    <span>Explore Zone</span>
                    <ArrowRight size={15} />
                  </button>
                </div>
              </article>
            );
          })}
        </div>
      </div>

      {/* Facility Detail Modal */}
      <AnimatePresence>
        {selectedFacility && (
          <motion.div
            className="fixed inset-0 z-50 flex items-center justify-center p-4"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
          >
            <button
              type="button"
              aria-label="Close facility details"
              onClick={() => setSelectedFacility(null)}
              className="absolute inset-0 bg-black/80 backdrop-blur-sm"
            />
            <motion.div
              role="dialog"
              aria-modal="true"
              aria-labelledby="facility-modal-title"
              initial={reduced ? false : { opacity: 0, scale: 0.95, y: 12 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={reduced ? { opacity: 0 } : { opacity: 0, scale: 0.95, y: 12 }}
              transition={{ duration: 0.2 }}
              className="relative z-10 w-full max-w-lg overflow-hidden rounded-2xl border border-white/15 bg-[#151515] shadow-2xl"
            >
              <div className="relative h-56 w-full">
                <img
                  src={selectedFacility.image}
                  alt={selectedFacility.alt}
                  className="h-full w-full object-cover"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-[#151515] via-black/30 to-transparent" />
                <button
                  type="button"
                  onClick={() => setSelectedFacility(null)}
                  aria-label="Close modal"
                  className="absolute right-3.5 top-3.5 flex h-10 w-10 items-center justify-center rounded-full border border-white/20 bg-black/70 text-white hover:bg-[#E21D35]"
                >
                  <X size={18} />
                </button>
              </div>
              <div className="p-6 pt-3">
                <p className="text-xs font-semibold uppercase tracking-[0.16em] text-[#E21D35]">
                  SmartGym Facility
                </p>
                <h3
                  id="facility-modal-title"
                  className="mt-1 font-display text-2xl font-bold uppercase italic text-white"
                >
                  {selectedFacility.title}
                </h3>
                <p className="mt-2.5 text-sm leading-relaxed text-[#B7B7B7]">
                  {selectedFacility.description}
                </p>
                <ul className="mt-4 space-y-2 border-t border-white/10 pt-4">
                  {selectedFacility.highlights.map((pt) => (
                    <li key={pt} className="flex items-start gap-2.5 text-sm text-white">
                      <CheckCircle2 size={17} className="mt-0.5 shrink-0 text-[#E21D35]" />
                      <span>{pt}</span>
                    </li>
                  ))}
                </ul>
                <div className="mt-6 flex flex-col xs:flex-row gap-3">
                  <SmartButton
                    fullWidth
                    onClick={() => {
                      setSelectedFacility(null);
                      onJoinClick?.();
                    }}
                  >
                    Book Free Trial <ArrowRight size={16} />
                  </SmartButton>
                  <SmartButton
                    variant="outline"
                    onClick={() => setSelectedFacility(null)}
                  >
                    Close
                  </SmartButton>
                </div>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </section>
  );
}
