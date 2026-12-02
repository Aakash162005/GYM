import { useEffect, useRef } from "react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import {
  ArrowRight,
  Award,
  CalendarCheck,
  Dumbbell,
  HeartPulse,
  ShieldCheck,
  Users,
} from "lucide-react";
import aboutGymImg from "../assets/images/about-gym.jpg";
import { SmartButton } from "./Button.jsx";
import { scrollToSectionId } from "../utils/navigation.js";
import { useReducedMotion } from "../hooks/useReducedMotion.js";

gsap.registerPlugin(ScrollTrigger);

const FEATURES = [
  {
    icon: Dumbbell,
    title: "Modern Equipment",
    description: "Calibrated racks, free weights & biomechanic machines.",
  },
  {
    icon: Award,
    title: "Experienced Trainers",
    description: "Certified coaches guiding every lift & milestone.",
  },
  {
    icon: CalendarCheck,
    title: "Flexible Memberships",
    description: "Monthly to yearly plans built for your routine.",
  },
  {
    icon: Users,
    title: "Friendly Environment",
    description: "Supportive community from day-one beginners to pros.",
  },
  {
    icon: HeartPulse,
    title: "Fitness Guidance",
    description: "Structured splits, mobility drills & progress tracking.",
  },
  {
    icon: ShieldCheck,
    title: "Clean Workout Space",
    description: "Sanitized stations, fresh airflow & spotless floors.",
  },
];

export function About() {
  const sectionRef = useRef(null);
  const reduced = useReducedMotion();

  useEffect(() => {
    if (reduced || !sectionRef.current) return undefined;

    const ctx = gsap.context(() => {
      gsap.fromTo(
        ".about-image-reveal",
        { scale: 1.04, opacity: 0.75, y: 18 },
        {
          scale: 1,
          opacity: 1,
          y: 0,
          duration: 0.6,
          ease: "power3.out",
          scrollTrigger: { trigger: ".about-image-reveal", start: "top 95%", once: true },
        },
      );

      gsap.fromTo(
        ".about-feature-card",
        { y: 18, opacity: 0.75 },
        {
          y: 0,
          opacity: 1,
          duration: 0.45,
          stagger: 0.05,
          ease: "power2.out",
          scrollTrigger: { trigger: ".about-features-grid", start: "top 95%", once: true },
        },
      );
    }, sectionRef);

    return () => ctx.revert();
  }, [reduced]);

  return (
    <section
      id="about"
      ref={sectionRef}
      className="relative bg-[#151515] border-y border-white/10 py-14 sm:py-16 lg:py-24"
    >
      <div className="mx-auto max-w-[1320px] px-4 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 gap-8 lg:grid-cols-12 lg:items-center lg:gap-10">
          {/* Gym Interior Photograph (First on Mobile & Left on Desktop) */}
          <div className="lg:col-span-5">
            <div className="about-image-reveal relative overflow-hidden rounded-2xl border border-white/10 bg-[#1C1C1C] shadow-card">
              <div className="aspect-[16/10] lg:aspect-[4/3] w-full overflow-hidden">
                <img
                  src={aboutGymImg}
                  alt="SmartGym modern dark gym interior with dumbbell racks and benches"
                  loading="lazy"
                  className="h-full w-full object-cover transition-transform duration-700 hover:scale-105"
                />
              </div>
              <div className="absolute inset-0 bg-gradient-to-t from-black/75 via-transparent to-transparent pointer-events-none" />
              <div className="absolute bottom-4 left-4 right-4 flex items-center justify-between rounded-xl border border-white/10 bg-[#090909]/80 px-4 py-2.5 backdrop-blur-md">
                <div>
                  <p className="text-xs font-semibold uppercase tracking-wider text-[#E21D35]">
                    Baner, Pune Flagship
                  </p>
                  <p className="text-xs text-[#B7B7B7]">Open 7 Days a Week</p>
                </div>
                <span className="rounded-md bg-[#E21D35]/20 px-2.5 py-1 font-display text-xs font-semibold uppercase tracking-wider text-white">
                  Pro Equipment
                </span>
              </div>
            </div>
          </div>

          {/* Copy Block */}
          <div className="lg:col-span-4">
            <p className="mb-2 text-xs font-semibold uppercase tracking-[0.18em] text-[#E21D35]">
              About SmartGym
            </p>
            <h2 className="heading-athletic section-heading text-white">
              MORE THAN A GYM.
              <span className="mt-1 block text-[#E21D35]">A FITNESS COMMUNITY.</span>
            </h2>
            <p className="mt-4 text-sm sm:text-base leading-relaxed text-[#B7B7B7]">
              SmartGym Fitness Center is a modern fitness facility designed to help you build
              strength, improve endurance and maintain a healthy lifestyle.
            </p>
            <div className="mt-6">
              <SmartButton onClick={() => scrollToSectionId("facilities")}>
                Explore More <ArrowRight size={16} />
              </SmartButton>
            </div>
          </div>

          {/* Feature Cards: 2-Column on Mobile, 2x3 or 3x2 on Desktop */}
          <div className="lg:col-span-3 xl:col-span-3">
            <div className="about-features-grid grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-2">
              {FEATURES.map((feature) => {
                const Icon = feature.icon;
                return (
                  <div
                    key={feature.title}
                    className="about-feature-card group flex flex-col items-center rounded-xl border border-white/10 bg-[#1C1C1C]/90 p-3.5 sm:p-4 text-center transition-all duration-200 hover:-translate-y-1 hover:border-[#E21D35]/50 hover:shadow-[0_10px_28px_rgba(226,29,53,0.12)]"
                  >
                    <div className="mb-2.5 flex h-10 w-10 items-center justify-center rounded-lg bg-[#E21D35]/12 text-[#E21D35] transition-colors group-hover:bg-[#E21D35] group-hover:text-white">
                      <Icon size={20} strokeWidth={2.2} />
                    </div>
                    <h3 className="text-xs sm:text-sm font-semibold text-white leading-snug">
                      {feature.title}
                    </h3>
                    <p className="mt-1 text-[11px] leading-snug text-[#B7B7B7]">
                      {feature.description}
                    </p>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
