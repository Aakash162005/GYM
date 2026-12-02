import { useEffect, useRef, useState } from "react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { AnimatePresence, motion } from "motion/react";
import { ArrowRight, ChevronLeft, ChevronRight, Expand, X } from "lucide-react";
import { GALLERY_ITEMS } from "../data/gallery.js";
import { SmartButton } from "./Button.jsx";
import { useReducedMotion } from "../hooks/useReducedMotion.js";

gsap.registerPlugin(ScrollTrigger);

export function Gallery() {
  const sectionRef = useRef(null);
  const touchStartX = useRef(null);
  const [lightboxIndex, setLightboxIndex] = useState(null);
  const reduced = useReducedMotion();

  const isOpen = lightboxIndex !== null;
  const activeItem = isOpen ? GALLERY_ITEMS[lightboxIndex] : null;

  useEffect(() => {
    if (reduced || !sectionRef.current) return undefined;

    const ctx = gsap.context(() => {
      gsap.fromTo(
        ".gallery-tile-anim",
        { scale: 0.97, opacity: 0.75, y: 16 },
        {
          scale: 1,
          opacity: 1,
          y: 0,
          duration: 0.45,
          stagger: 0.05,
          ease: "power2.out",
          scrollTrigger: { trigger: ".gallery-grid", start: "top 95%", once: true },
        },
      );
    }, sectionRef);

    return () => ctx.revert();
  }, [reduced]);

  useEffect(() => {
    if (!isOpen) return undefined;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";

    const onKeyDown = (e) => {
      if (e.key === "Escape") setLightboxIndex(null);
      if (e.key === "ArrowRight") {
        setLightboxIndex((idx) => (idx + 1) % GALLERY_ITEMS.length);
      }
      if (e.key === "ArrowLeft") {
        setLightboxIndex((idx) => (idx - 1 + GALLERY_ITEMS.length) % GALLERY_ITEMS.length);
      }
    };
    window.addEventListener("keydown", onKeyDown);

    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener("keydown", onKeyDown);
    };
  }, [isOpen]);

  function showNext() {
    setLightboxIndex((idx) => (idx + 1) % GALLERY_ITEMS.length);
  }

  function showPrev() {
    setLightboxIndex((idx) => (idx - 1 + GALLERY_ITEMS.length) % GALLERY_ITEMS.length);
  }

  function handleTouchStart(e) {
    touchStartX.current = e.touches?.[0]?.clientX ?? null;
  }

  function handleTouchEnd(e) {
    if (touchStartX.current === null) return;
    const endX = e.changedTouches?.[0]?.clientX ?? touchStartX.current;
    const diff = touchStartX.current - endX;
    if (Math.abs(diff) > 45) {
      if (diff > 0) showNext();
      else showPrev();
    }
    touchStartX.current = null;
  }

  const previewItems = GALLERY_ITEMS.slice(0, 6);

  return (
    <section
      id="gallery"
      ref={sectionRef}
      className="relative bg-[#151515] border-y border-white/10 py-14 sm:py-16 lg:py-24"
    >
      <div className="mx-auto max-w-[1320px] px-4 sm:px-6 lg:px-8">
        <div className="mb-8 sm:mb-10 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <p className="mb-2 text-xs font-semibold uppercase tracking-[0.18em] text-[#E21D35]">
              Inside SmartGym
            </p>
            <h2 className="heading-athletic section-heading text-white">
              <span className="text-[#E21D35]">GALLERY</span>
            </h2>
            <p className="mt-2 text-sm sm:text-base text-[#B7B7B7]">
              Get a glimpse of our gym and activities.
            </p>
          </div>

          <SmartButton onClick={() => setLightboxIndex(0)}>
            View Full Gallery <ArrowRight size={16} />
          </SmartButton>
        </div>

        {/* Mobile: clean 2-col grid; Desktop: 4-col responsive grid with featured bento spans */}
        <div className="gallery-grid grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
          {previewItems.map((item, idx) => {
            const desktopSpan =
              idx === 0
                ? "lg:col-span-2 lg:row-span-2"
                : idx === 3
                ? "lg:col-span-2"
                : "";
            const aspectClass =
              idx === 0
                ? "aspect-square lg:aspect-auto lg:h-full"
                : idx === 3
                ? "aspect-square lg:aspect-[2/1]"
                : "aspect-square";

            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setLightboxIndex(idx)}
                aria-label={`Open ${item.title} in gallery viewer`}
                className={`gallery-tile-anim group relative overflow-hidden rounded-xl sm:rounded-2xl border border-white/10 bg-[#1C1C1C] text-left focus-visible:ring-2 focus-visible:ring-[#E21D35] ${desktopSpan} ${aspectClass}`}
              >
                <img
                  src={item.image}
                  alt={item.alt}
                  loading="lazy"
                  className="h-full w-full object-cover transition-transform duration-700 group-hover:scale-108"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-black/85 via-black/20 to-transparent opacity-80 transition-opacity duration-300 group-hover:opacity-95" />

                <span className="absolute right-2.5 top-2.5 flex h-8 w-8 items-center justify-center rounded-lg border border-white/15 bg-black/60 text-white opacity-0 backdrop-blur-sm transition-opacity duration-200 group-hover:opacity-100">
                  <Expand size={14} />
                </span>

                <div className="absolute inset-x-3 bottom-3 sm:inset-x-4 sm:bottom-4">
                  <span className="inline-block rounded bg-[#E21D35]/90 px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider text-white">
                    {item.category}
                  </span>
                  <h3 className="mt-1 font-display text-sm sm:text-lg font-bold uppercase tracking-wide text-white line-clamp-1">
                    {item.title}
                  </h3>
                </div>
              </button>
            );
          })}
        </div>
      </div>

      {/* Full-Screen Touch-Friendly Lightbox */}
      <AnimatePresence>
        {isOpen && activeItem && (
          <motion.div
            role="dialog"
            aria-modal="true"
            aria-label="Gallery image viewer"
            className="fixed inset-0 z-50 flex flex-col justify-between bg-black/95 backdrop-blur-md p-4 sm:p-6"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onTouchStart={handleTouchStart}
            onTouchEnd={handleTouchEnd}
          >
            {/* Lightbox Top Bar */}
            <div className="flex items-center justify-between gap-4">
              <div className="flex items-center gap-3">
                <span className="rounded-md bg-[#E21D35] px-2.5 py-1 text-xs font-bold uppercase tracking-wider text-white">
                  {activeItem.category}
                </span>
                <span className="text-sm font-medium text-[#B7B7B7]">
                  {lightboxIndex + 1} / {GALLERY_ITEMS.length}
                </span>
              </div>

              <button
                type="button"
                onClick={() => setLightboxIndex(null)}
                aria-label="Close gallery viewer"
                className="flex h-11 w-11 items-center justify-center rounded-full border border-white/20 bg-[#1C1C1C] text-white hover:bg-[#E21D35] transition-colors"
              >
                <X size={20} />
              </button>
            </div>

            {/* Image Stage */}
            <div className="relative my-4 flex flex-1 items-center justify-center overflow-hidden">
              <button
                type="button"
                onClick={showPrev}
                aria-label="Previous photo"
                className="absolute left-1 sm:left-4 z-10 flex h-11 w-11 sm:h-12 sm:w-12 items-center justify-center rounded-full border border-white/20 bg-black/70 text-white hover:border-[#E21D35] hover:bg-[#E21D35] transition-colors"
              >
                <ChevronLeft size={22} />
              </button>

              <motion.img
                key={activeItem.id}
                src={activeItem.image}
                alt={activeItem.alt}
                initial={reduced ? false : { opacity: 0.4, scale: 0.97 }}
                animate={{ opacity: 1, scale: 1 }}
                transition={{ duration: 0.22 }}
                className="max-h-[68vh] w-auto max-w-full rounded-xl object-contain shadow-2xl"
              />

              <button
                type="button"
                onClick={showNext}
                aria-label="Next photo"
                className="absolute right-1 sm:right-4 z-10 flex h-11 w-11 sm:h-12 sm:w-12 items-center justify-center rounded-full border border-white/20 bg-black/70 text-white hover:border-[#E21D35] hover:bg-[#E21D35] transition-colors"
              >
                <ChevronRight size={22} />
              </button>
            </div>

            {/* Caption + Thumbnails */}
            <div className="mx-auto w-full max-w-3xl text-center">
              <h3 className="font-display text-lg sm:text-xl font-bold uppercase text-white">
                {activeItem.title}
              </h3>
              <p className="mt-1 text-xs sm:text-sm text-[#B7B7B7]">{activeItem.caption}</p>

              <div className="no-scrollbar mt-4 flex justify-start sm:justify-center gap-2 overflow-x-auto pb-1">
                {GALLERY_ITEMS.map((thumb, idx) => (
                  <button
                    key={thumb.id}
                    type="button"
                    onClick={() => setLightboxIndex(idx)}
                    aria-label={`View ${thumb.title}`}
                    className={`h-12 w-16 shrink-0 overflow-hidden rounded-lg border-2 transition-all ${
                      idx === lightboxIndex
                        ? "border-[#E21D35] opacity-100 scale-105"
                        : "border-transparent opacity-50 hover:opacity-85"
                    }`}
                  >
                    <img src={thumb.image} alt="" className="h-full w-full object-cover" />
                  </button>
                ))}
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </section>
  );
}
