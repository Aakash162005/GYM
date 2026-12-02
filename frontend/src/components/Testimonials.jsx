import { useEffect, useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import { ChevronLeft, ChevronRight, Quote, Star } from "lucide-react";
import { TESTIMONIALS } from "../data/testimonials.js";
import { useReducedMotion } from "../hooks/useReducedMotion.js";

export function Testimonials() {
  const [index, setIndex] = useState(0);
  const [paused, setPaused] = useState(false);
  const reduced = useReducedMotion();

  useEffect(() => {
    if (paused) return undefined;
    const timer = setInterval(() => {
      setIndex((curr) => (curr + 1) % TESTIMONIALS.length);
    }, 5200);
    return () => clearInterval(timer);
  }, [paused]);

  function handlePrev() {
    setPaused(true);
    setIndex((curr) => (curr - 1 + TESTIMONIALS.length) % TESTIMONIALS.length);
  }

  function handleNext() {
    setPaused(true);
    setIndex((curr) => (curr + 1) % TESTIMONIALS.length);
  }

  function handleDot(targetIdx) {
    setPaused(true);
    setIndex(targetIdx);
  }

  const current = TESTIMONIALS[index];

  return (
    <section
      id="testimonials"
      className="relative bg-[#090909] py-14 sm:py-16 lg:py-24 overflow-hidden"
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
      onFocus={() => setPaused(true)}
      onBlur={() => setPaused(false)}
    >
      <div className="mx-auto max-w-[1320px] px-4 sm:px-6 lg:px-8">
        <div className="mb-8 sm:mb-10 flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <p className="mb-2 text-xs font-semibold uppercase tracking-[0.18em] text-[#E21D35]">
              Member Stories
            </p>
            <h2 className="heading-athletic section-heading text-white">
              WHAT OUR MEMBERS <span className="text-[#E21D35]">SAY</span>
            </h2>
            <p className="mt-2 text-sm sm:text-base text-[#B7B7B7]">
              Real people. Real results.
            </p>
          </div>
          {paused && (
            <span className="text-xs text-[#B7B7B7]/75">Auto-rotation paused</span>
          )}
        </div>

        {/* Carousel Frame */}
        <div className="relative mx-auto max-w-4xl">
          <div className="flex items-center gap-3 sm:gap-5">
            <button
              type="button"
              onClick={handlePrev}
              aria-label="Previous testimonial"
              className="hidden sm:flex h-11 w-11 shrink-0 items-center justify-center rounded-full border border-white/15 bg-[#1C1C1C] text-white hover:border-[#E21D35] hover:bg-[#E21D35] transition-colors"
            >
              <ChevronLeft size={20} />
            </button>

            <div className="relative flex-1 overflow-hidden rounded-2xl border border-white/10 bg-[#1C1C1C] p-6 sm:p-8 lg:p-10 shadow-card">
              <Quote
                size={44}
                aria-hidden="true"
                className="pointer-events-none absolute right-6 top-6 text-[#E21D35]/15"
              />

              <AnimatePresence mode="wait">
                <motion.div
                  key={current.id}
                  initial={reduced ? false : { opacity: 0, x: 18 }}
                  animate={{ opacity: 1, x: 0 }}
                  exit={reduced ? { opacity: 0 } : { opacity: 0, x: -18 }}
                  transition={{ duration: 0.28, ease: "easeOut" }}
                  className="flex flex-col items-center gap-5 text-center sm:flex-row sm:items-center sm:text-left sm:gap-7"
                >
                  <div className="relative shrink-0">
                    <img
                      src={current.image}
                      alt={current.alt}
                      loading="lazy"
                      className="h-24 w-24 sm:h-28 sm:w-28 rounded-full object-cover object-top border-2 border-[#E21D35]/70 shadow-[0_0_24px_rgba(226,29,53,0.25)]"
                    />
                  </div>

                  <div className="min-w-0 flex-1">
                    <div
                      className="mb-3 flex items-center justify-center sm:justify-start gap-1"
                      aria-label={`${current.rating} out of 5 stars`}
                    >
                      {Array.from({ length: current.rating }).map((_, i) => (
                        <Star
                          key={i}
                          size={16}
                          className="fill-[#E21D35] text-[#E21D35]"
                        />
                      ))}
                    </div>

                    <blockquote className="text-base sm:text-lg lg:text-xl font-medium leading-relaxed text-white">
                      “{current.quote}”
                    </blockquote>

                    <div className="mt-4">
                      <p className="font-display text-lg font-bold uppercase tracking-wide text-white">
                        – {current.name}
                      </p>
                      <p className="text-xs text-[#B7B7B7]">{current.role}</p>
                    </div>
                  </div>
                </motion.div>
              </AnimatePresence>
            </div>

            <button
              type="button"
              onClick={handleNext}
              aria-label="Next testimonial"
              className="hidden sm:flex h-11 w-11 shrink-0 items-center justify-center rounded-full border border-white/15 bg-[#1C1C1C] text-white hover:border-[#E21D35] hover:bg-[#E21D35] transition-colors"
            >
              <ChevronRight size={20} />
            </button>
          </div>

          {/* Indicators + Mobile Prev/Next */}
          <div className="mt-5 flex items-center justify-center gap-4">
            <button
              type="button"
              onClick={handlePrev}
              aria-label="Previous testimonial"
              className="flex sm:hidden h-10 w-10 items-center justify-center rounded-full border border-white/15 bg-[#1C1C1C] text-white"
            >
              <ChevronLeft size={18} />
            </button>

            <div className="flex items-center gap-2" role="tablist" aria-label="Testimonial slides">
              {TESTIMONIALS.map((item, idx) => (
                <button
                  key={item.id}
                  type="button"
                  role="tab"
                  aria-selected={idx === index}
                  aria-label={`Show testimonial from ${item.name}`}
                  onClick={() => handleDot(idx)}
                  className={`h-2.5 rounded-full transition-all ${
                    idx === index
                      ? "w-7 bg-[#E21D35] shadow-[0_0_10px_#E21D35]"
                      : "w-2.5 bg-white/25 hover:bg-white/45"
                  }`}
                />
              ))}
            </div>

            <button
              type="button"
              onClick={handleNext}
              aria-label="Next testimonial"
              className="flex sm:hidden h-10 w-10 items-center justify-center rounded-full border border-white/15 bg-[#1C1C1C] text-white"
            >
              <ChevronRight size={18} />
            </button>
          </div>
        </div>
      </div>
    </section>
  );
}
