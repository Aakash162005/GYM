import { useState } from "react";
import { MoveUpRight } from "lucide-react";
import { Link, useOutletContext } from "react-router-dom";
import { formatMoney } from "../../api/format.js";
import { publicApi } from "../../api/services.js";
import { useResource } from "../../hooks/useResource.js";
import { AsyncState } from "../../components/ui/AsyncState.jsx";
import { useAuth } from "../../context/AuthContext.jsx";
import { Hero } from "../../components/Hero.jsx";
import { About } from "../../components/About.jsx";
import { Facilities } from "../../components/Facilities.jsx";
import { Membership } from "../../components/Membership.jsx";
import { Trainers } from "../../components/Trainers.jsx";
import { Gallery } from "../../components/Gallery.jsx";
import { Testimonials } from "../../components/Testimonials.jsx";
import { Contact } from "../../components/Contact.jsx";
import { scrollToSectionId } from "../../utils/navigation.js";

export function HomePage() {
  const outlet = useOutletContext() || {};
  const { openJoinModal } = outlet;
  const [contactPrefill, setContactPrefill] = useState("");

  function handleBookTrainer(trainer) {
    setContactPrefill(
      `Hi SmartGym team, I would like to book a consultation / personal training assessment with ${trainer.name} (${trainer.specialization}).`,
    );
    scrollToSectionId("contact");
  }

  return (
    <div>
      <Hero onJoinClick={() => openJoinModal?.()} />
      <About />
      <Facilities onJoinClick={() => openJoinModal?.()} />
      <Membership onSelectPlan={(plan) => openJoinModal?.(plan)} />
      <Trainers onBookTrainer={handleBookTrainer} />
      <Gallery />
      <Testimonials />
      <Contact prefillMessage={contactPrefill} />
    </div>
  );
}

export function PlansPage() {
  const { user } = useAuth();
  const resource = useResource(() => publicApi.plans(), []);
  const plans = Array.isArray(resource.data?.data) ? resource.data.data : [];

  return (
    <div className="dark-subpage pt-28 pb-20 px-4 sm:px-6 lg:px-8">
      <div className="mx-auto max-w-[1200px]">
        <div className="max-w-2xl mb-10">
          <p className="text-xs font-semibold uppercase tracking-[0.18em] text-[#E21D35] mb-2">
            Memberships
          </p>
          <h1 className="heading-athletic section-heading text-white">
            FIND YOUR <span className="text-[#E21D35]">RHYTHM.</span>
          </h1>
          <p className="mt-3 text-sm sm:text-base text-[#B7B7B7] leading-relaxed">
            Choose an option to continue to account signup and a separate membership application.
            Every request is reviewed by the gym team.
          </p>
        </div>

        <AsyncState
          loading={resource.loading}
          error={resource.error}
          empty={!resource.loading && !resource.error && plans.length === 0}
          onRetry={resource.reload}
          emptyText="There are no membership plans available right now. Please check back soon."
        >
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
            {plans.map((plan, index) => (
              <article
                key={plan.id}
                className={`relative flex flex-col rounded-2xl p-6 border ${
                  index === 1
                    ? "border-[#E21D35]/70 bg-[#1C1C1C] yearly-glow"
                    : "border-white/10 bg-[#151515]"
                }`}
              >
                {index === 1 && (
                  <span className="mb-3 inline-flex w-fit rounded-full bg-[#E21D35] px-3 py-1 text-[10px] font-bold uppercase tracking-wider text-white">
                    Popular
                  </span>
                )}
                <p className="text-xs font-semibold uppercase tracking-widest text-[#B7B7B7]">
                  {plan.durationDays} Days
                </p>
                <h2 className="mt-1 font-display text-2xl font-bold uppercase text-white">
                  {plan.name}
                </h2>
                <p className="mt-2 text-sm text-[#B7B7B7] flex-1">
                  {plan.description || "Gym access for your next training chapter."}
                </p>
                <div className="my-5 font-display text-3xl font-bold text-white">
                  {formatMoney(plan.pricePaise, plan.currency)}
                  <span className="text-sm font-sans font-normal text-[#B7B7B7]">
                    {" "}
                    / {plan.durationDays} days
                  </span>
                </div>
                <Link
                  to={
                    user
                      ? `/member/apply?planId=${encodeURIComponent(plan.id)}`
                      : `/register?planId=${encodeURIComponent(plan.id)}`
                  }
                  className="inline-flex min-h-[46px] w-full items-center justify-center gap-2 rounded-lg bg-[#E21D35] px-5 text-sm font-semibold text-white hover:bg-[#FF3048] transition-colors"
                >
                  Choose this plan <MoveUpRight size={16} />
                </Link>
              </article>
            ))}
          </div>
        </AsyncState>
      </div>
    </div>
  );
}
