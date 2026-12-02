import { useEffect, useRef } from "react";
import gsap from "gsap";
import { ArrowRight, PlayCircle } from "lucide-react";
import heroDesktopImg from "../assets/images/hero-athlete.jpg";
import heroMobileImg from "../assets/images/hero-athlete-mobile.jpg";
import { SmartButton } from "./Button.jsx";
import { scrollToSectionId } from "../utils/navigation.js";
import { useReducedMotion } from "../hooks/useReducedMotion.js";

export function Hero({ onJoinClick }) {
  const sectionRef = useRef(null);
  const bgRef = useRef(null);
  const accentLineRef = useRef(null);
  const reduced = useReducedMotion();

  useEffect(() => {
    if (reduced || !sectionRef.current) return undefined;

    const ctx = gsap.context(() => {
      const tl = gsap.timeline({ defaults: { ease: "power3.out" } });

      if (bgRef.current) {
        tl.fromTo(
          bgRef.current,
          { scale: 1.05 },
          { scale: 1, duration: 1.15, ease: "power2.out" },
          0,
        );
      }

      tl.fromTo(
        ".hero-stagger",
        { y: 18, opacity: 0 },
        { y: 0, opacity: 1, duration: 0.48, stagger: 0.06 },
        0.04,
      ).fromTo(
        ".hero-cta-group",
        { y: 14, opacity: 0 },
        { y: 0, opacity: 1, duration: 0.42 },
        0.24,
      );

      if (accentLineRef.current) {
        gsap.to(accentLineRef.current, {
          opacity: 0.95,
          y: -8,
          duration: 3.2,
          repeat: -1,
          yoyo: true,
          ease: "sine.inOut",
        });
      }
    }, sectionRef);

    return () => ctx.revert();
  }, [reduced]);

  return (
    <section
      id="home"
      ref={sectionRef}
      className="relative overflow-hidden bg-[#090909] pt-[74px]"
    >
      {/* Mobile Dedicated Portrait Stage (keeps athlete face completely clear of text) */}
      <div className="relative h-[290px] xs:h-[325px] sm:h-[380px] w-full overflow-hidden md:hidden">
        <img
          src={heroMobileImg}
          alt="Muscular athlete lifting a heavy dumbbell in SmartGym"
          className="h-full w-full object-cover object-[center_16%]"
        />
        <div
          className="absolute inset-0"
          style={{
            background:
              "linear-gradient(180deg, rgba(9,9,9,0.55) 0%, rgba(9,9,9,0.08) 42%, rgba(9,9,9,0.65) 78%, #090909 100%)",
          }}
        />
      </div>

      {/* Desktop Full-Bleed Widescreen Background */}
      <div
        ref={bgRef}
        className="hidden md:block absolute inset-0 pointer-events-none select-none will-change-transform"
      >
        <img
          src={heroDesktopImg}
          alt="Muscular athlete curling a matte black dumbbell in SmartGym"
          className="h-full w-full object-cover object-right"
        />
        <div
          className="absolute inset-0"
          style={{
            background:
              "linear-gradient(90deg, #090909 0%, #090909 32%, rgba(9,9,9,0.88) 46%, rgba(9,9,9,0.34) 68%, rgba(9,9,9,0.45) 100%)",
          }}
        />
        <div
          className="absolute inset-x-0 bottom-0 h-24"
          style={{
            background: "linear-gradient(180deg, transparent 0%, #090909 100%)",
          }}
        />
      </div>

      {/* Subtle Red Diagonal Decorative Lines */}
      <div
        ref={accentLineRef}
        aria-hidden="true"
        className="pointer-events-none absolute -left-8 top-16 z-10 opacity-75"
      >
        <div className="h-[220px] w-[2px] rotate-[28deg] bg-gradient-to-b from-[#E21D35] via-[#E21D35]/50 to-transparent" />
        <div className="ml-4 -mt-44 h-[170px] w-[1px] rotate-[28deg] bg-gradient-to-b from-[#E21D35]/70 to-transparent" />
      </div>

      {/* Subtle Red Radial Ambient Glow */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -top-20 left-1/4 h-72 w-72 rounded-full bg-[#E21D35]/10 blur-[110px]"
      />

      {/* Content Container */}
      <div className="relative z-10 mx-auto -mt-12 md:mt-0 flex md:min-h-[600px] lg:min-h-[660px] max-w-[1320px] flex-col justify-center px-4 pb-12 pt-2 sm:px-6 md:py-20 lg:px-8">
        <div className="max-w-[640px]">
          <div className="hero-stagger mb-3 inline-flex items-center gap-2 rounded-full border border-[#E21D35]/40 bg-[#E21D35]/12 px-3.5 py-1 text-[11px] font-semibold uppercase tracking-[0.16em] text-[#FF7A89]">
            <span className="h-1.5 w-1.5 rounded-full bg-[#E21D35] animate-pulse" />
            Stronger. Healthier. Happier.
          </div>

          <h1 className="heading-athletic hero-headline text-white">
            <span className="hero-stagger block">BUILD YOUR</span>
            <span className="hero-stagger block text-[#E21D35] drop-shadow-[0_0_24px_rgba(226,29,53,0.42)]">
              STRENGTH.
            </span>
            <span className="hero-stagger block">DEFINE YOUR LIMITS.</span>
          </h1>

          <p className="hero-stagger mt-4 max-w-[460px] text-sm sm:text-base md:text-lg leading-relaxed text-[#D0D0D0]">
            Train harder. Stay stronger. Transform your lifestyle with SmartGym.
          </p>

          <div className="hero-cta-group mt-6 flex flex-col sm:flex-row items-stretch sm:items-center gap-3.5">
            <SmartButton onClick={onJoinClick} className="px-7 text-sm sm:text-base">
              Join Now <ArrowRight size={17} />
            </SmartButton>
            <SmartButton
              variant="outline"
              onClick={() => scrollToSectionId("about")}
              className="px-6 text-sm sm:text-base"
            >
              <PlayCircle size={18} className="text-[#E21D35]" />
              Explore Our Gym
            </SmartButton>
          </div>

          {/* Trust Stats Strip */}
          <div className="hero-stagger mt-8 grid grid-cols-3 gap-3 max-w-[430px] border-t border-white/10 pt-5">
            <div>
              <p className="font-display text-xl sm:text-2xl font-bold text-white">10K+</p>
              <p className="text-[11px] text-[#B7B7B7]">Sq. Ft. Floor</p>
            </div>
            <div>
              <p className="font-display text-xl sm:text-2xl font-bold text-[#E21D35]">15+</p>
              <p className="text-[11px] text-[#B7B7B7]">Certified Coaches</p>
            </div>
            <div>
              <p className="font-display text-xl sm:text-2xl font-bold text-white">5:30 AM</p>
              <p className="text-[11px] text-[#B7B7B7]">Daily Opening</p>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
