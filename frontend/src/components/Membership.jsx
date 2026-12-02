import { useEffect, useRef } from "react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { ArrowRight, Check, Sparkles } from "lucide-react";
import { MEMBERSHIP_PLANS } from "../data/memberships.js";
import { SmartButton } from "./Button.jsx";
import { useReducedMotion } from "../hooks/useReducedMotion.js";

gsap.registerPlugin(ScrollTrigger);

export function Membership({ onSelectPlan }) {
  const sectionRef = useRef(null);
  const reduced = useReducedMotion();

  useEffect(() => {
    if (reduced || !sectionRef.current) return undefined;

    const ctx = gsap.context(() => {
      gsap.fromTo(
        ".membership-card-anim",
        { y: 18, opacity: 0.75 },
        {
          y: 0,
          opacity: 1,
          duration: 0.45,
          stagger: 0.05,
          ease: "power2.out",
          scrollTrigger: { trigger: ".membership-grid", start: "top 95%", once: true },
        },
      );
    }, sectionRef);

    return () => ctx.revert();
  }, [reduced]);

  return (
    <section
      id="membership"
      ref={sectionRef}
      className="relative bg-[#151515] border-y border-white/10 py-14 sm:py-16 lg:py-24 overflow-hidden"
    >
      {/* Ambient crimson radial backdrop */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute right-0 top-1/2 -translate-y-1/2 h-80 w-80 rounded-full bg-[#E21D35]/10 blur-[130px]"
      />

      <div className="relative mx-auto max-w-[1320px] px-4 sm:px-6 lg:px-8">
        <div className="mb-9 sm:mb-12 flex flex-col gap-3 md:flex-row md:items-end md:justify-between">
          <div>
            <p className="mb-2 text-xs font-semibold uppercase tracking-[0.18em] text-[#E21D35]">
              Transparent Pricing
            </p>
            <h2 className="heading-athletic section-heading text-white">
              MEMBERSHIP <span className="text-[#E21D35]">PLANS</span>
            </h2>
            <p className="mt-2 text-sm sm:text-base text-[#B7B7B7]">
              Choose the plan that fits your fitness goals.
            </p>
          </div>
          <p className="text-xs sm:text-sm text-[#B7B7B7]">
            No hidden registration fees • Upgrade anytime
          </p>
        </div>

        {/* Stacked clearly on small mobile, 2 cols on sm/md, 4 cols on lg+ */}
        <div className="membership-grid grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
          {MEMBERSHIP_PLANS.map((plan) => {
            const isBestValue = plan.featured;
            return (
              <article
                key={plan.id}
                className={`membership-card-anim relative flex flex-col rounded-2xl p-6 transition-all duration-300 hover:-translate-y-1.5 ${
                  isBestValue
                    ? "bg-gradient-to-b from-[#231417] to-[#1C1C1C] yearly-glow"
                    : "border border-white/10 bg-[#1C1C1C] hover:border-white/25"
                }`}
              >
                {plan.badge && (
                  <div
                    className={`mb-4 inline-flex w-fit items-center gap-1.5 rounded-full px-3 py-1 text-[11px] font-bold uppercase tracking-wider ${
                      isBestValue
                        ? "bg-[#E21D35] text-white shadow-[0_0_16px_rgba(226,29,53,0.5)]"
                        : "bg-white/10 text-[#E2E2E2]"
                    }`}
                  >
                    {isBestValue && <Sparkles size={12} />}
                    {plan.badge}
                  </div>
                )}

                <div className={!plan.badge ? "mt-7" : ""}>
                  <h3 className="font-display text-xl font-bold uppercase tracking-wider text-white">
                    {plan.name}
                  </h3>
                  <p className="mt-1 text-xs text-[#B7B7B7]">{plan.tagline}</p>
                </div>

                <div className="my-5 border-y border-white/10 py-5">
                  <div className="flex items-baseline gap-2">
                    <span className="font-display text-4xl sm:text-[42px] font-bold tracking-tight text-white">
                      {plan.priceLabel}
                    </span>
                    <span className="text-sm font-medium text-[#B7B7B7]">
                      / {plan.durationLabel}
                    </span>
                  </div>
                </div>

                <ul className="mb-6 flex-1 space-y-2.5">
                  {plan.benefits.map((benefit) => (
                    <li key={benefit} className="flex items-start gap-2.5 text-sm text-[#D6D6D6]">
                      <span className="mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-[#E21D35]/15 text-[#E21D35]">
                        <Check size={13} strokeWidth={2.8} />
                      </span>
                      <span>{benefit}</span>
                    </li>
                  ))}
                </ul>

                <SmartButton
                  fullWidth
                  variant="primary"
                  onClick={() => onSelectPlan?.(plan)}
                  className={isBestValue ? "shadow-[0_10px_28px_rgba(226,29,53,0.48)]" : ""}
                >
                  Join Now <ArrowRight size={16} />
                </SmartButton>
              </article>
            );
          })}
        </div>
      </div>
    </section>
  );
}
