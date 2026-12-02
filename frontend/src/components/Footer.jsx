import { useState } from "react";
import { useForm } from "react-hook-form";
import { AnimatePresence, motion } from "motion/react";
import {
  CheckCircle2,
  Dumbbell,
  Send,
  X,
} from "lucide-react";
import {
  FacebookIcon,
  InstagramIcon,
  LinkedinIcon,
  YoutubeIcon,
} from "./SocialIcons.jsx";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { MEMBERSHIP_PLANS } from "../data/memberships.js";
import { scrollToSectionId } from "../utils/navigation.js";

const QUICK_LINKS = [
  { id: "home", label: "Home" },
  { id: "about", label: "About" },
  { id: "facilities", label: "Facilities" },
  { id: "gallery", label: "Gallery" },
];

const SOCIAL_LINKS = [
  { name: "Facebook", icon: FacebookIcon, href: "https://facebook.com" },
  { name: "Instagram", icon: InstagramIcon, href: "https://instagram.com" },
  { name: "YouTube", icon: YoutubeIcon, href: "https://youtube.com" },
  { name: "LinkedIn", icon: LinkedinIcon, href: "https://linkedin.com" },
];

export function Footer({ onSelectPlan }) {
  const [legalModal, setLegalModal] = useState(null);
  const location = useLocation();
  const navigate = useNavigate();
  const isHome = location.pathname === "/";

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors, isSubmitSuccessful },
  } = useForm({
    defaultValues: { email: "" },
  });

  function handleSectionJump(id) {
    if (isHome) {
      scrollToSectionId(id);
    } else {
      navigate(`/#${id}`);
      setTimeout(() => scrollToSectionId(id), 80);
    }
  }

  function handlePlanClick(plan) {
    if (onSelectPlan) {
      onSelectPlan(plan);
    } else {
      handleSectionJump("membership");
    }
  }

  const onSubscribe = () => {
    // Demo newsletter state handled by react-hook-form
  };

  return (
    <footer className="bg-[#090909] border-t border-white/10 text-white">
      <div className="mx-auto max-w-[1320px] px-4 py-12 sm:px-6 lg:px-8 lg:py-16">
        <div className="grid grid-cols-1 gap-9 sm:grid-cols-2 lg:grid-cols-12">
          {/* Brand Column */}
          <div className="lg:col-span-3">
            <Link
              to="/"
              onClick={(e) => {
                if (isHome) {
                  e.preventDefault();
                  handleSectionJump("home");
                }
              }}
              className="inline-flex items-center gap-2.5"
            >
              <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-[#E21D35]/15 text-[#E21D35] border border-[#E21D35]/30">
                <Dumbbell size={20} strokeWidth={2.5} />
              </span>
              <span className="font-display text-2xl font-bold italic tracking-tight">
                <span className="text-white">Smart</span>
                <span className="text-[#E21D35]">Gym</span>
              </span>
            </Link>
            <p className="mt-3 text-sm font-medium text-[#B7B7B7]">
              Stronger. Healthier. Happier.
            </p>
            <p className="mt-3 text-xs leading-relaxed text-[#B7B7B7]/75 max-w-xs">
              Shop No. 12, Fitness Plaza, Baner Road, Pune – 411045. Modern equipment and expert
              coaching built around real results.
            </p>
          </div>

          {/* Quick Links */}
          <div className="lg:col-span-2">
            <h3 className="font-display text-sm font-bold uppercase tracking-wider text-white">
              Quick Links
            </h3>
            <ul className="mt-3.5 space-y-2.5 text-sm text-[#B7B7B7]">
              {QUICK_LINKS.map((item) => (
                <li key={item.id}>
                  <a
                    href={`/#${item.id}`}
                    onClick={(e) => {
                      e.preventDefault();
                      handleSectionJump(item.id);
                    }}
                    className="inline-block py-0.5 hover:text-[#E21D35] transition-colors"
                  >
                    {item.label}
                  </a>
                </li>
              ))}
            </ul>
          </div>

          {/* Membership Links */}
          <div className="lg:col-span-2">
            <h3 className="font-display text-sm font-bold uppercase tracking-wider text-white">
              Membership
            </h3>
            <ul className="mt-3.5 space-y-2.5 text-sm text-[#B7B7B7]">
              {MEMBERSHIP_PLANS.map((plan) => (
                <li key={plan.id}>
                  <button
                    type="button"
                    onClick={() => handlePlanClick(plan)}
                    className="inline-block py-0.5 text-left hover:text-[#E21D35] transition-colors"
                  >
                    {plan.name} Plan
                  </button>
                </li>
              ))}
            </ul>
          </div>

          {/* Follow Us */}
          <div className="lg:col-span-2">
            <h3 className="font-display text-sm font-bold uppercase tracking-wider text-white">
              Follow Us
            </h3>
            <div className="mt-4 flex items-center gap-2.5">
              {SOCIAL_LINKS.map((soc) => {
                const Icon = soc.icon;
                return (
                  <a
                    key={soc.name}
                    href={soc.href}
                    target="_blank"
                    rel="noreferrer"
                    aria-label={soc.name}
                    className="flex h-10 w-10 items-center justify-center rounded-full border border-white/15 bg-[#151515] text-white hover:border-[#E21D35] hover:bg-[#E21D35] transition-colors"
                  >
                    <Icon size={17} />
                  </a>
                );
              })}
            </div>
            <div className="mt-4">
              <Link
                to="/login"
                className="text-xs font-semibold text-[#B7B7B7] hover:text-[#E21D35] transition-colors"
              >
                Member & Staff Portal →
              </Link>
            </div>
          </div>

          {/* Newsletter */}
          <div className="lg:col-span-3">
            <h3 className="font-display text-sm font-bold uppercase tracking-wider text-white">
              Newsletter
            </h3>
            <p className="mt-2 text-xs text-[#B7B7B7]">
              Get fitness tips, workout guides, and club updates.
            </p>

            {isSubmitSuccessful ? (
              <div className="mt-4 rounded-xl border border-[#E21D35]/40 bg-[#E21D35]/10 p-3.5 text-xs text-white">
                <div className="flex items-center gap-2 font-semibold">
                  <CheckCircle2 size={16} className="text-[#E21D35]" />
                  <span>Subscribed (Demo Preview)!</span>
                </div>
                <p className="mt-1 text-[#B7B7B7]">
                  Thanks for joining the SmartGym newsletter list.
                </p>
                <button
                  type="button"
                  onClick={() => reset()}
                  className="mt-2 text-[11px] font-semibold text-[#E21D35] hover:underline"
                >
                  Subscribe another email
                </button>
              </div>
            ) : (
              <form onSubmit={handleSubmit(onSubscribe)} className="mt-3.5" noValidate>
                <label htmlFor="footer-newsletter" className="sr-only">
                  Email address for newsletter
                </label>
                <div className="flex items-stretch overflow-hidden rounded-xl border border-white/15 bg-[#151515] focus-within:border-[#E21D35]">
                  <input
                    id="footer-newsletter"
                    type="email"
                    placeholder="Enter your email"
                    className="min-w-0 flex-1 bg-transparent px-3.5 py-3 text-sm text-white placeholder:text-white/40 focus:outline-none"
                    aria-invalid={Boolean(errors.email)}
                    {...register("email", {
                      required: "Please enter your email",
                      pattern: {
                        value: /^[^\s@]+@[^\s@]+\.[^\s@]+$/,
                        message: "Enter a valid email address",
                      },
                    })}
                  />
                  <button
                    type="submit"
                    aria-label="Subscribe to newsletter"
                    className="flex min-w-[48px] items-center justify-center bg-[#E21D35] px-4 text-white hover:bg-[#FF3048] transition-colors"
                  >
                    <Send size={16} />
                  </button>
                </div>
                {errors.email && (
                  <p className="mt-1.5 text-xs text-[#FF6B7C]" role="alert">
                    {errors.email.message}
                  </p>
                )}
              </form>
            )}
          </div>
        </div>

        {/* Bottom Copyright Bar */}
        <div className="mt-10 flex flex-col gap-3 border-t border-white/10 pt-6 text-xs text-[#B7B7B7] sm:flex-row sm:items-center sm:justify-between">
          <p>© 2026 SmartGym. All rights reserved.</p>
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => setLegalModal("privacy")}
              className="hover:text-white transition-colors"
            >
              Privacy Policy
            </button>
            <span aria-hidden="true">|</span>
            <button
              type="button"
              onClick={() => setLegalModal("terms")}
              className="hover:text-white transition-colors"
            >
              Terms &amp; Conditions
            </button>
          </div>
        </div>
      </div>

      {/* Legal Info Modal */}
      <AnimatePresence>
        {legalModal && (
          <motion.div
            className="fixed inset-0 z-50 flex items-center justify-center p-4"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
          >
            <button
              type="button"
              aria-label="Close legal info"
              onClick={() => setLegalModal(null)}
              className="absolute inset-0 bg-black/80 backdrop-blur-sm"
            />
            <motion.div
              role="dialog"
              aria-modal="true"
              className="relative z-10 w-full max-w-md rounded-2xl border border-white/15 bg-[#151515] p-6 shadow-2xl"
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: 12 }}
            >
              <div className="flex items-center justify-between border-b border-white/10 pb-3">
                <h3 className="font-display text-xl font-bold uppercase text-white">
                  {legalModal === "privacy" ? "Privacy Policy" : "Terms & Conditions"}
                </h3>
                <button
                  type="button"
                  onClick={() => setLegalModal(null)}
                  aria-label="Close"
                  className="flex h-9 w-9 items-center justify-center rounded-lg border border-white/15 bg-[#1C1C1C] text-white"
                >
                  <X size={16} />
                </button>
              </div>
              <p className="mt-4 text-sm leading-relaxed text-[#B7B7B7]">
                {legalModal === "privacy"
                  ? "SmartGym collects contact and membership registration details solely to manage club access, trainer scheduling, and member-requested updates. We never sell personal data to third parties."
                  : "All SmartGym memberships are valid for the selected plan duration from the approved start date. Members agree to follow gym floor safety, equipment hygiene, and coach guidelines."}
              </p>
              <button
                type="button"
                onClick={() => setLegalModal(null)}
                className="mt-5 w-full min-h-[42px] rounded-lg bg-[#E21D35] text-sm font-semibold text-white hover:bg-[#FF3048]"
              >
                Got it
              </button>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </footer>
  );
}
