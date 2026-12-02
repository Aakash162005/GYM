import { useEffect, useRef, useState } from "react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { AnimatePresence, motion } from "motion/react";
import {
  Award,
  ChevronLeft,
  ChevronRight,
  MessageSquare,
  X,
} from "lucide-react";
import { InstagramIcon, LinkedinIcon, YoutubeIcon } from "./SocialIcons.jsx";
import { TRAINERS } from "../data/trainers.js";
import { SmartButton } from "./Button.jsx";
import { scrollToSectionId } from "../utils/navigation.js";
import { useReducedMotion } from "../hooks/useReducedMotion.js";

gsap.registerPlugin(ScrollTrigger);

export function Trainers({ onBookTrainer }) {
  const sectionRef = useRef(null);
  const trackRef = useRef(null);
  const [activeIndex, setActiveIndex] = useState(0);
  const [activeTrainer, setActiveTrainer] = useState(null);
  const reduced = useReducedMotion();

  useEffect(() => {
    if (reduced || !sectionRef.current) return undefined;

    const ctx = gsap.context(() => {
      gsap.fromTo(
        ".trainer-card-anim",
        { y: 18, opacity: 0.75 },
        {
          y: 0,
          opacity: 1,
          duration: 0.45,
          stagger: 0.06,
          ease: "power2.out",
          scrollTrigger: { trigger: ".trainers-track", start: "top 95%", once: true },
        },
      );
    }, sectionRef);

    return () => ctx.revert();
  }, [reduced]);

  function scrollToCard(index) {
    const clamped = Math.max(0, Math.min(TRAINERS.length - 1, index));
    setActiveIndex(clamped);
    const track = trackRef.current;
    if (!track) return;
    const card = track.children[clamped];
    if (card) {
      track.scrollTo({ left: card.offsetLeft - 16, behavior: "smooth" });
    }
  }

  function handleTrackScroll() {
    const track = trackRef.current;
    if (!track || !track.children.length) return;
    const cardWidth = track.children[0].offsetWidth + 16;
    const idx = Math.round(track.scrollLeft / cardWidth);
    if (idx !== activeIndex && idx >= 0 && idx < TRAINERS.length) {
      setActiveIndex(idx);
    }
  }

  return (
    <section
      id="trainers"
      ref={sectionRef}
      className="relative bg-[#090909] py-14 sm:py-16 lg:py-24"
    >
      <div className="mx-auto max-w-[1320px] px-4 sm:px-6 lg:px-8">
        <div className="mb-8 sm:mb-10 flex items-end justify-between gap-4">
          <div>
            <p className="mb-2 text-xs font-semibold uppercase tracking-[0.18em] text-[#E21D35]">
              Expert Coaching Team
            </p>
            <h2 className="heading-athletic section-heading text-white">
              OUR <span className="text-[#E21D35]">TRAINERS</span>
            </h2>
            <p className="mt-2 text-sm sm:text-base text-[#B7B7B7]">
              Learn from the best. Achieve more.
            </p>
          </div>

          {/* Mobile Carousel Controls */}
          <div className="flex items-center gap-2 md:hidden">
            <button
              type="button"
              onClick={() => scrollToCard(activeIndex - 1)}
              disabled={activeIndex === 0}
              aria-label="Previous trainer"
              className="flex h-10 w-10 items-center justify-center rounded-lg border border-white/15 bg-[#1C1C1C] text-white disabled:opacity-40"
            >
              <ChevronLeft size={18} />
            </button>
            <button
              type="button"
              onClick={() => scrollToCard(activeIndex + 1)}
              disabled={activeIndex === TRAINERS.length - 1}
              aria-label="Next trainer"
              className="flex h-10 w-10 items-center justify-center rounded-lg border border-white/15 bg-[#1C1C1C] text-white disabled:opacity-40"
            >
              <ChevronRight size={18} />
            </button>
          </div>
        </div>

        {/* Swipeable Carousel on Mobile, 3-Column Grid on Tablet/Desktop */}
        <div
          ref={trackRef}
          onScroll={handleTrackScroll}
          className="trainers-track no-scrollbar -mx-4 flex snap-x snap-mandatory gap-4 overflow-x-auto px-4 md:mx-0 md:grid md:grid-cols-3 md:gap-6 md:overflow-visible md:px-0"
        >
          {TRAINERS.map((trainer) => (
            <article
              key={trainer.id}
              className="trainer-card-anim group w-[84%] xs:w-[78%] sm:w-[62%] md:w-auto shrink-0 snap-center overflow-hidden rounded-2xl border border-white/10 bg-[#1C1C1C] flex flex-col transition-all duration-300 hover:-translate-y-1.5 hover:border-[#E21D35]/55 hover:shadow-[0_14px_38px_rgba(226,29,53,0.16)]"
            >
              <div className="relative aspect-[3/4] sm:aspect-[4/4] md:aspect-[3/4] w-full overflow-hidden">
                <img
                  src={trainer.image}
                  alt={trainer.alt}
                  loading="lazy"
                  className="h-full w-full object-cover object-top transition-transform duration-700 group-hover:scale-105"
                />
                <div
                  className="absolute inset-0"
                  style={{
                    background:
                      "linear-gradient(180deg, transparent 38%, rgba(9,9,9,0.72) 76%, #1C1C1C 100%)",
                  }}
                />
                <span className="absolute left-3.5 top-3.5 inline-flex items-center gap-1.5 rounded-full border border-white/15 bg-[#090909]/80 px-3 py-1 text-[11px] font-semibold text-white backdrop-blur-md">
                  <Award size={13} className="text-[#E21D35]" />
                  {trainer.experience}
                </span>

                <div className="absolute inset-x-4 bottom-3">
                  <p className="text-xs font-semibold uppercase tracking-[0.14em] text-[#E21D35]">
                    {trainer.specialization}
                  </p>
                  <h3 className="font-display text-2xl font-bold uppercase tracking-wide text-white">
                    {trainer.name}
                  </h3>
                </div>
              </div>

              <div className="flex flex-1 flex-col justify-between p-5 pt-2">
                <div>
                  <p className="text-xs font-medium text-[#E2E2E2]/80">{trainer.certifications}</p>
                  <p className="mt-2.5 text-sm leading-relaxed text-[#B7B7B7]">{trainer.bio}</p>
                </div>

                <div className="mt-5 flex items-center justify-between border-t border-white/10 pt-4">
                  <div className="flex items-center gap-2">
                    <a
                      href={trainer.socials.instagram}
                      target="_blank"
                      rel="noreferrer"
                      aria-label={`${trainer.name} on Instagram`}
                      className="flex h-9 w-9 items-center justify-center rounded-lg border border-white/10 bg-[#151515] text-[#B7B7B7] hover:border-[#E21D35] hover:text-white transition-colors"
                    >
                      <InstagramIcon size={16} />
                    </a>
                    <a
                      href={trainer.socials.linkedin}
                      target="_blank"
                      rel="noreferrer"
                      aria-label={`${trainer.name} on LinkedIn`}
                      className="flex h-9 w-9 items-center justify-center rounded-lg border border-white/10 bg-[#151515] text-[#B7B7B7] hover:border-[#E21D35] hover:text-white transition-colors"
                    >
                      <LinkedinIcon size={16} />
                    </a>
                    <a
                      href={trainer.socials.youtube}
                      target="_blank"
                      rel="noreferrer"
                      aria-label={`${trainer.name} on YouTube`}
                      className="flex h-9 w-9 items-center justify-center rounded-lg border border-white/10 bg-[#151515] text-[#B7B7B7] hover:border-[#E21D35] hover:text-white transition-colors"
                    >
                      <YoutubeIcon size={16} />
                    </a>
                  </div>

                  <button
                    type="button"
                    onClick={() => setActiveTrainer(trainer)}
                    className="inline-flex min-h-[38px] items-center gap-1.5 rounded-lg bg-[#E21D35]/15 px-3.5 text-xs font-semibold text-white border border-[#E21D35]/35 hover:bg-[#E21D35] transition-colors"
                  >
                    <MessageSquare size={14} />
                    Book Coach
                  </button>
                </div>
              </div>
            </article>
          ))}
        </div>

        {/* Mobile Dots */}
        <div className="mt-5 flex justify-center gap-2 md:hidden" aria-hidden="true">
          {TRAINERS.map((trainer, i) => (
            <button
              key={trainer.id}
              type="button"
              onClick={() => scrollToCard(i)}
              className={`h-2 rounded-full transition-all ${
                activeIndex === i ? "w-6 bg-[#E21D35]" : "w-2 bg-white/25"
              }`}
            />
          ))}
        </div>
      </div>

      {/* Trainer Quick-Consult Modal */}
      <AnimatePresence>
        {activeTrainer && (
          <motion.div
            className="fixed inset-0 z-50 flex items-center justify-center p-4"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
          >
            <button
              type="button"
              aria-label="Close trainer profile"
              onClick={() => setActiveTrainer(null)}
              className="absolute inset-0 bg-black/80 backdrop-blur-sm"
            />
            <motion.div
              role="dialog"
              aria-modal="true"
              aria-labelledby="trainer-modal-title"
              initial={reduced ? false : { opacity: 0, scale: 0.95, y: 12 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={reduced ? { opacity: 0 } : { opacity: 0, scale: 0.95, y: 12 }}
              className="relative z-10 w-full max-w-md rounded-2xl border border-white/15 bg-[#151515] p-6 shadow-2xl"
            >
              <button
                type="button"
                onClick={() => setActiveTrainer(null)}
                aria-label="Close"
                className="absolute right-4 top-4 flex h-9 w-9 items-center justify-center rounded-full border border-white/15 bg-[#1C1C1C] text-white hover:bg-[#E21D35]"
              >
                <X size={16} />
              </button>

              <div className="flex items-center gap-4">
                <img
                  src={activeTrainer.image}
                  alt={activeTrainer.alt}
                  className="h-20 w-20 rounded-xl object-cover object-top border border-white/15"
                />
                <div>
                  <p className="text-xs font-semibold uppercase tracking-wider text-[#E21D35]">
                    {activeTrainer.specialization}
                  </p>
                  <h3
                    id="trainer-modal-title"
                    className="font-display text-2xl font-bold uppercase italic text-white"
                  >
                    {activeTrainer.name}
                  </h3>
                  <p className="text-xs text-[#B7B7B7]">{activeTrainer.experience}</p>
                </div>
              </div>

              <p className="mt-4 text-sm leading-relaxed text-[#D0D0D0]">{activeTrainer.bio}</p>
              <p className="mt-2 text-xs text-[#B7B7B7]">{activeTrainer.certifications}</p>

              <div className="mt-6 flex flex-col xs:flex-row gap-3">
                <SmartButton
                  fullWidth
                  onClick={() => {
                    const coach = activeTrainer;
                    setActiveTrainer(null);
                    if (onBookTrainer) {
                      onBookTrainer(coach);
                    } else {
                      scrollToSectionId("contact");
                    }
                  }}
                >
                  Request Assessment with {activeTrainer.name.split(" ")[0]}
                </SmartButton>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </section>
  );
}
