import { useEffect } from "react";
import { AnimatePresence, motion } from "motion/react";
import { useForm } from "react-hook-form";
import { ArrowRight, CheckCircle2, Dumbbell, Info, X } from "lucide-react";
import { Link } from "react-router-dom";
import { MEMBERSHIP_PLANS } from "../data/memberships.js";
import { SmartButton } from "./Button.jsx";
import { useReducedMotion } from "../hooks/useReducedMotion.js";

export function MembershipModal({ open, selectedPlan, onSelectPlan, onClose }) {
  const reduced = useReducedMotion();
  const {
    register,
    handleSubmit,
    reset,
    formState: { errors, isSubmitting, isSubmitSuccessful },
  } = useForm({
    defaultValues: {
      fullName: "",
      mobileNumber: "",
      email: "",
      preferredStart: "Immediately",
    },
  });

  const activePlan = selectedPlan || MEMBERSHIP_PLANS[3];

  useEffect(() => {
    if (!open) return undefined;
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const onKey = (e) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => {
      document.body.style.overflow = prev;
      window.removeEventListener("keydown", onKey);
    };
  }, [open, onClose]);

  useEffect(() => {
    if (!open) reset();
  }, [open, reset]);

  const onSubmit = async () => {
    await new Promise((resolve) => setTimeout(resolve, 350));
  };

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          className="fixed inset-0 z-50 flex items-center justify-center p-4"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
        >
          <button
            type="button"
            aria-label="Close membership dialog"
            onClick={onClose}
            className="absolute inset-0 bg-black/80 backdrop-blur-sm"
          />

          <motion.div
            role="dialog"
            aria-modal="true"
            aria-labelledby="join-modal-title"
            initial={reduced ? false : { opacity: 0, scale: 0.96, y: 14 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={reduced ? { opacity: 0 } : { opacity: 0, scale: 0.96, y: 14 }}
            transition={{ duration: 0.2 }}
            className="relative z-10 max-h-[92vh] w-full max-w-xl overflow-y-auto rounded-2xl border border-white/15 bg-[#151515] p-5 sm:p-7 shadow-2xl"
          >
            <div className="flex items-start justify-between gap-4 border-b border-white/10 pb-4">
              <div className="flex items-center gap-3">
                <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#E21D35]/15 text-[#E21D35] border border-[#E21D35]/30">
                  <Dumbbell size={20} />
                </span>
                <div>
                  <p className="text-[11px] font-semibold uppercase tracking-[0.16em] text-[#E21D35]">
                    SmartGym Membership
                  </p>
                  <h2
                    id="join-modal-title"
                    className="font-display text-2xl font-bold uppercase italic text-white"
                  >
                    Start Your Membership
                  </h2>
                </div>
              </div>
              <button
                type="button"
                onClick={onClose}
                aria-label="Close modal"
                className="flex h-10 w-10 items-center justify-center rounded-lg border border-white/10 bg-[#1C1C1C] text-white hover:border-[#E21D35]"
              >
                <X size={18} />
              </button>
            </div>

            {isSubmitSuccessful ? (
              <div className="py-6 text-center">
                <div className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-2xl bg-[#E21D35]/15 text-[#E21D35] border border-[#E21D35]/30">
                  <CheckCircle2 size={30} />
                </div>
                <h3 className="font-display text-2xl font-bold uppercase text-white">
                  Demo Inquiry Recorded!
                </h3>
                <p className="mt-2 text-sm leading-relaxed text-[#B7B7B7]">
                  You selected the <strong className="text-white">{activePlan.name}</strong> plan (
                  {activePlan.priceLabel} / {activePlan.durationLabel}).
                </p>
                <div className="mt-4 flex items-start gap-2.5 rounded-xl border border-white/10 bg-[#1C1C1C] p-3.5 text-left text-xs text-[#B7B7B7]">
                  <Info size={16} className="mt-0.5 shrink-0 text-[#E21D35]" />
                  <span>
                    Demo mode preview: no data was sent to an external server from this quick form.
                    Want to create an actual member portal account? Continue to full registration below.
                  </span>
                </div>
                <div className="mt-6 flex flex-col xs:flex-row gap-3">
                  <Link
                    to="/register"
                    onClick={onClose}
                    className="inline-flex min-h-[46px] flex-1 items-center justify-center gap-2 rounded-lg bg-[#E21D35] px-5 text-sm font-semibold text-white hover:bg-[#FF3048]"
                  >
                    Open Full Account Signup <ArrowRight size={16} />
                  </Link>
                  <SmartButton variant="outline" onClick={onClose}>
                    Done
                  </SmartButton>
                </div>
              </div>
            ) : (
              <form onSubmit={handleSubmit(onSubmit)} className="mt-5 space-y-4" noValidate>
                {/* Plan selector */}
                <div>
                  <span className="mb-2 block text-xs font-semibold uppercase tracking-wider text-[#B7B7B7]">
                    Select Plan
                  </span>
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                    {MEMBERSHIP_PLANS.map((plan) => {
                      const selected = activePlan.id === plan.id;
                      return (
                        <button
                          key={plan.id}
                          type="button"
                          onClick={() => onSelectPlan?.(plan)}
                          className={`rounded-xl border p-2.5 text-left transition-all ${
                            selected
                              ? "border-[#E21D35] bg-[#E21D35]/15 text-white shadow-[0_0_18px_rgba(226,29,53,0.25)]"
                              : "border-white/10 bg-[#1C1C1C] text-[#B7B7B7] hover:border-white/30"
                          }`}
                        >
                          <p className="text-[11px] font-bold uppercase tracking-wider">
                            {plan.name}
                          </p>
                          <p className="mt-0.5 font-display text-lg font-bold text-white">
                            {plan.priceLabel}
                          </p>
                          <p className="text-[10px] opacity-80">{plan.durationLabel}</p>
                        </button>
                      );
                    })}
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label
                      htmlFor="join-fullName"
                      className="mb-1.5 block text-xs font-semibold text-[#E2E2E2]"
                    >
                      Full Name *
                    </label>
                    <input
                      id="join-fullName"
                      type="text"
                      placeholder="e.g. Aarav Mehta"
                      className="w-full min-h-[44px] rounded-lg border border-white/15 bg-[#1C1C1C] px-3.5 text-sm text-white placeholder:text-white/35 focus:border-[#E21D35] focus:outline-none"
                      {...register("fullName", {
                        required: "Please enter your full name",
                        minLength: { value: 2, message: "Name must be at least 2 characters" },
                      })}
                    />
                    {errors.fullName && (
                      <p className="mt-1 text-xs text-[#FF6B7C]">{errors.fullName.message}</p>
                    )}
                  </div>

                  <div>
                    <label
                      htmlFor="join-mobile"
                      className="mb-1.5 block text-xs font-semibold text-[#E2E2E2]"
                    >
                      Mobile Number *
                    </label>
                    <input
                      id="join-mobile"
                      type="tel"
                      inputMode="numeric"
                      placeholder="10-digit mobile number"
                      className="w-full min-h-[44px] rounded-lg border border-white/15 bg-[#1C1C1C] px-3.5 text-sm text-white placeholder:text-white/35 focus:border-[#E21D35] focus:outline-none"
                      {...register("mobileNumber", {
                        required: "Mobile number is required",
                        pattern: {
                          value: /^[0-9]{10}$/,
                          message: "Enter a valid 10-digit mobile number",
                        },
                      })}
                    />
                    {errors.mobileNumber && (
                      <p className="mt-1 text-xs text-[#FF6B7C]">{errors.mobileNumber.message}</p>
                    )}
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label
                      htmlFor="join-email"
                      className="mb-1.5 block text-xs font-semibold text-[#E2E2E2]"
                    >
                      Email Address *
                    </label>
                    <input
                      id="join-email"
                      type="email"
                      placeholder="you@example.com"
                      className="w-full min-h-[44px] rounded-lg border border-white/15 bg-[#1C1C1C] px-3.5 text-sm text-white placeholder:text-white/35 focus:border-[#E21D35] focus:outline-none"
                      {...register("email", {
                        required: "Email is required",
                        pattern: {
                          value: /^[^\s@]+@[^\s@]+\.[^\s@]+$/,
                          message: "Enter a valid email address",
                        },
                      })}
                    />
                    {errors.email && (
                      <p className="mt-1 text-xs text-[#FF6B7C]">{errors.email.message}</p>
                    )}
                  </div>

                  <div>
                    <label
                      htmlFor="join-start"
                      className="mb-1.5 block text-xs font-semibold text-[#E2E2E2]"
                    >
                      Preferred Start
                    </label>
                    <select
                      id="join-start"
                      className="w-full min-h-[44px] rounded-lg border border-white/15 bg-[#1C1C1C] px-3.5 text-sm text-white focus:border-[#E21D35] focus:outline-none"
                      {...register("preferredStart")}
                    >
                      <option value="Immediately">Immediately (Today)</option>
                      <option value="This Week">This Week</option>
                      <option value="Next Month">Next Month</option>
                    </select>
                  </div>
                </div>

                <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3 pt-2">
                  <SmartButton type="submit" fullWidth disabled={isSubmitting}>
                    {isSubmitting
                      ? "Submitting..."
                      : `Reserve ${activePlan.name} (${activePlan.priceLabel})`}
                    <ArrowRight size={16} />
                  </SmartButton>
                </div>

                <div className="flex items-center justify-between border-t border-white/10 pt-3 text-xs text-[#B7B7B7]">
                  <span>Demo inquiry preview</span>
                  <Link
                    to="/register"
                    onClick={onClose}
                    className="font-semibold text-[#E21D35] hover:underline"
                  >
                    Create full member account →
                  </Link>
                </div>
              </form>
            )}
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
