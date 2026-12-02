import { useEffect } from "react";
import { useForm } from "react-hook-form";
import {
  CheckCircle2,
  Clock,
  ExternalLink,
  Info,
  Mail,
  MapPin,
  Phone,
  Send,
} from "lucide-react";
import { SmartButton } from "./Button.jsx";

export function Contact({ prefillMessage = "" }) {
  const {
    register,
    handleSubmit,
    reset,
    setValue,
    formState: { errors, isSubmitting, isSubmitSuccessful },
  } = useForm({
    defaultValues: {
      fullName: "",
      email: "",
      mobileNumber: "",
      message: "",
    },
  });

  useEffect(() => {
    if (prefillMessage) {
      setValue("message", prefillMessage);
    }
  }, [prefillMessage, setValue]);

  const onSubmit = async () => {
    await new Promise((resolve) => setTimeout(resolve, 350));
  };

  return (
    <section
      id="contact"
      className="relative bg-[#151515] border-t border-white/10 py-14 sm:py-16 lg:py-24"
    >
      <div className="mx-auto max-w-[1320px] px-4 sm:px-6 lg:px-8">
        <div className="mb-8 sm:mb-12">
          <p className="mb-2 text-xs font-semibold uppercase tracking-[0.18em] text-[#E21D35]">
            Get In Touch
          </p>
          <h2 className="heading-athletic section-heading text-white">
            CONTACT <span className="text-[#E21D35]">US</span>
          </h2>
          <p className="mt-2 text-sm sm:text-base text-[#B7B7B7]">
            We&apos;re here to help you on your fitness journey.
          </p>
        </div>

        {/* Mobile order: Contact Details -> Map -> Full-Width Form; Desktop: 2-col */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 lg:gap-8">
          {/* Left Column: Details + Map */}
          <div className="lg:col-span-6 space-y-6">
            <div className="rounded-2xl border border-white/10 bg-[#1C1C1C] p-5 sm:p-6 space-y-5">
              <div className="flex items-start gap-4">
                <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-[#E21D35]/15 text-[#E21D35] border border-[#E21D35]/25">
                  <MapPin size={20} />
                </span>
                <div>
                  <h3 className="text-xs font-semibold uppercase tracking-wider text-[#B7B7B7]">
                    Gym Address
                  </h3>
                  <p className="mt-1 text-sm sm:text-base font-medium text-white leading-relaxed">
                    Shop No. 12, Fitness Plaza,
                    <br />
                    Baner Road, Pune – 411045
                  </p>
                </div>
              </div>

              <div className="flex items-start gap-4">
                <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-[#E21D35]/15 text-[#E21D35] border border-[#E21D35]/25">
                  <Phone size={20} />
                </span>
                <div>
                  <h3 className="text-xs font-semibold uppercase tracking-wider text-[#B7B7B7]">
                    Phone
                  </h3>
                  <a
                    href="tel:+919876543210"
                    className="mt-1 inline-block text-sm sm:text-base font-medium text-white hover:text-[#E21D35] transition-colors"
                  >
                    +91 98765 43210
                  </a>
                </div>
              </div>

              <div className="flex items-start gap-4">
                <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-[#E21D35]/15 text-[#E21D35] border border-[#E21D35]/25">
                  <Mail size={20} />
                </span>
                <div>
                  <h3 className="text-xs font-semibold uppercase tracking-wider text-[#B7B7B7]">
                    Email
                  </h3>
                  <a
                    href="mailto:info@smartgym-demo.com"
                    className="mt-1 inline-block break-all text-sm sm:text-base font-medium text-white hover:text-[#E21D35] transition-colors"
                  >
                    info@smartgym-demo.com
                  </a>
                </div>
              </div>

              <div className="flex items-start gap-4">
                <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-[#E21D35]/15 text-[#E21D35] border border-[#E21D35]/25">
                  <Clock size={20} />
                </span>
                <div>
                  <h3 className="text-xs font-semibold uppercase tracking-wider text-[#B7B7B7]">
                    Opening Hours
                  </h3>
                  <p className="mt-1 text-sm text-white">
                    Monday – Saturday: <span className="font-semibold">5:30 AM – 10:00 PM</span>
                  </p>
                  <p className="mt-0.5 text-sm text-[#B7B7B7]">
                    Sunday: <span className="font-semibold text-white">7:00 AM – 12:00 PM</span>
                  </p>
                </div>
              </div>
            </div>

            {/* Interactive Location Map Card */}
            <div className="relative overflow-hidden rounded-2xl border border-white/10 bg-[#1C1C1C]">
              <div
                className="relative h-56 sm:h-64 w-full overflow-hidden bg-[#121212]"
                aria-label="Map showing SmartGym location at Baner Road, Pune"
              >
                {/* Stylised crisp vector road grid */}
                <svg
                  viewBox="0 0 600 280"
                  className="h-full w-full opacity-55"
                  aria-hidden="true"
                >
                  <defs>
                    <pattern id="grid" width="32" height="32" patternUnits="userSpaceOnUse">
                      <path
                        d="M 32 0 L 0 0 0 32"
                        fill="none"
                        stroke="rgba(255,255,255,0.06)"
                        strokeWidth="1"
                      />
                    </pattern>
                  </defs>
                  <rect width="600" height="280" fill="url(#grid)" />
                  <path d="M 0 185 Q 240 140 600 105" stroke="#2D2D2D" strokeWidth="14" fill="none" />
                  <path d="M 0 185 Q 240 140 600 105" stroke="#E21D35" strokeWidth="1.5" strokeDasharray="6 6" fill="none" opacity="0.5" />
                  <path d="M 180 0 L 220 280" stroke="#262626" strokeWidth="9" fill="none" />
                  <path d="M 390 0 L 350 280" stroke="#262626" strokeWidth="7" fill="none" />
                  <text x="115" y="130" fill="#777" fontSize="11" fontFamily="Inter, sans-serif">
                    Baner Road
                  </text>
                  <text x="365" y="210" fill="#666" fontSize="10" fontFamily="Inter, sans-serif">
                    Fitness Plaza
                  </text>
                </svg>

                {/* Location Pin */}
                <div className="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 flex flex-col items-center">
                  <span className="relative flex h-12 w-12 items-center justify-center rounded-full bg-[#E21D35]/25">
                    <span className="absolute h-12 w-12 rounded-full bg-[#E21D35]/40 animate-ping" />
                    <span className="relative flex h-8 w-8 items-center justify-center rounded-full bg-[#E21D35] text-white shadow-lg">
                      <MapPin size={17} />
                    </span>
                  </span>
                  <span className="mt-2 rounded-lg border border-white/15 bg-[#090909]/90 px-3 py-1 text-xs font-semibold text-white shadow-lg backdrop-blur-md">
                    SmartGym • Baner, Pune
                  </span>
                </div>

                <a
                  href="https://maps.google.com/?q=Baner+Road+Pune+411045"
                  target="_blank"
                  rel="noreferrer"
                  className="absolute bottom-3 right-3 inline-flex items-center gap-1.5 rounded-lg border border-white/15 bg-[#090909]/90 px-3 py-1.5 text-xs font-semibold text-white hover:border-[#E21D35] hover:text-[#E21D35] transition-colors backdrop-blur-md"
                >
                  Open in Maps <ExternalLink size={13} />
                </a>
              </div>
            </div>
          </div>

          {/* Right Column: Contact Form */}
          <div className="lg:col-span-6">
            <div className="h-full rounded-2xl border border-white/10 bg-[#1C1C1C] p-5 sm:p-8 shadow-card">
              <h3 className="font-display text-2xl font-bold uppercase italic text-white">
                Send Us a <span className="text-[#E21D35]">Message</span>
              </h3>
              <p className="mt-1 text-sm text-[#B7B7B7]">
                Ask about memberships, personal training, or schedule a complimentary gym tour.
              </p>

              {isSubmitSuccessful ? (
                <div className="mt-6 rounded-xl border border-white/10 bg-[#151515] p-6 text-center">
                  <div className="mx-auto mb-3 flex h-12 w-12 items-center justify-center rounded-full bg-[#E21D35]/15 text-[#E21D35]">
                    <CheckCircle2 size={26} />
                  </div>
                  <h4 className="font-display text-xl font-bold uppercase text-white">
                    Message Validated (Demo Preview)
                  </h4>
                  <p className="mt-2 text-sm text-[#B7B7B7]">
                    Thank you for reaching out to SmartGym! Your inquiry passed validation.
                  </p>
                  <div className="mt-4 flex items-start gap-2 rounded-lg border border-white/10 bg-[#1C1C1C] p-3 text-left text-xs text-[#B7B7B7]">
                    <Info size={15} className="mt-0.5 shrink-0 text-[#E21D35]" />
                    <span>
                      Demo mode notice: No email backend is connected on this static contact form.
                      Call <strong className="text-white">+91 98765 43210</strong> for live support.
                    </span>
                  </div>
                  <SmartButton
                    variant="outline"
                    className="mt-5"
                    onClick={() => reset()}
                  >
                    Send Another Message
                  </SmartButton>
                </div>
              ) : (
                <form onSubmit={handleSubmit(onSubmit)} className="mt-6 space-y-4" noValidate>
                  <div>
                    <label
                      htmlFor="contact-fullName"
                      className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-[#E2E2E2]"
                    >
                      Full Name *
                    </label>
                    <input
                      id="contact-fullName"
                      type="text"
                      placeholder="Enter your full name"
                      className="w-full min-h-[46px] rounded-xl border border-white/15 bg-[#151515] px-4 text-sm text-white placeholder:text-white/35 focus:border-[#E21D35] focus:outline-none"
                      aria-invalid={Boolean(errors.fullName)}
                      {...register("fullName", {
                        required: "Full name is required",
                        minLength: { value: 2, message: "Enter at least 2 characters" },
                      })}
                    />
                    {errors.fullName && (
                      <p className="mt-1.5 text-xs text-[#FF6B7C]" role="alert">
                        {errors.fullName.message}
                      </p>
                    )}
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <label
                        htmlFor="contact-email"
                        className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-[#E2E2E2]"
                      >
                        Email *
                      </label>
                      <input
                        id="contact-email"
                        type="email"
                        placeholder="you@example.com"
                        className="w-full min-h-[46px] rounded-xl border border-white/15 bg-[#151515] px-4 text-sm text-white placeholder:text-white/35 focus:border-[#E21D35] focus:outline-none"
                        aria-invalid={Boolean(errors.email)}
                        {...register("email", {
                          required: "Email address is required",
                          pattern: {
                            value: /^[^\s@]+@[^\s@]+\.[^\s@]+$/,
                            message: "Please enter a valid email address",
                          },
                        })}
                      />
                      {errors.email && (
                        <p className="mt-1.5 text-xs text-[#FF6B7C]" role="alert">
                          {errors.email.message}
                        </p>
                      )}
                    </div>

                    <div>
                      <label
                        htmlFor="contact-mobile"
                        className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-[#E2E2E2]"
                      >
                        Mobile Number *
                      </label>
                      <input
                        id="contact-mobile"
                        type="tel"
                        inputMode="numeric"
                        placeholder="10-digit number"
                        className="w-full min-h-[46px] rounded-xl border border-white/15 bg-[#151515] px-4 text-sm text-white placeholder:text-white/35 focus:border-[#E21D35] focus:outline-none"
                        aria-invalid={Boolean(errors.mobileNumber)}
                        {...register("mobileNumber", {
                          required: "Mobile number is required",
                          pattern: {
                            value: /^[0-9]{10}$/,
                            message: "Enter a valid 10-digit mobile number",
                          },
                        })}
                      />
                      {errors.mobileNumber && (
                        <p className="mt-1.5 text-xs text-[#FF6B7C]" role="alert">
                          {errors.mobileNumber.message}
                        </p>
                      )}
                    </div>
                  </div>

                  <div>
                    <label
                      htmlFor="contact-message"
                      className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-[#E2E2E2]"
                    >
                      Message *
                    </label>
                    <textarea
                      id="contact-message"
                      rows={4}
                      placeholder="Tell us about your fitness goals or preferred membership..."
                      className="w-full rounded-xl border border-white/15 bg-[#151515] p-4 text-sm text-white placeholder:text-white/35 focus:border-[#E21D35] focus:outline-none resize-y"
                      aria-invalid={Boolean(errors.message)}
                      {...register("message", {
                        required: "Please enter a message",
                        minLength: {
                          value: 10,
                          message: "Message should be at least 10 characters",
                        },
                      })}
                    />
                    {errors.message && (
                      <p className="mt-1.5 text-xs text-[#FF6B7C]" role="alert">
                        {errors.message.message}
                      </p>
                    )}
                  </div>

                  <SmartButton type="submit" fullWidth disabled={isSubmitting}>
                    {isSubmitting ? "Sending..." : "Send Message"}
                    <Send size={16} />
                  </SmartButton>
                </form>
              )}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
