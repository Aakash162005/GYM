import { useCallback, useState } from "react";
import { Outlet, useLocation } from "react-router-dom";
import { Navbar } from "../Navbar.jsx";
import { NAV_LINKS, scrollToSectionId } from "../../utils/navigation.js";
import { Footer } from "../Footer.jsx";
import { BackToTop } from "../BackToTop.jsx";
import { MembershipModal } from "../MembershipModal.jsx";
import { useActiveSection } from "../../hooks/useActiveSection.js";
import { useLenis } from "../../hooks/useLenis.js";
import { MEMBERSHIP_PLANS } from "../../data/memberships.js";

const SECTION_IDS = NAV_LINKS.map((l) => l.id);

export function PublicLayout() {
  const location = useLocation();
  const isHome = location.pathname === "/";
  const activeId = useActiveSection(isHome ? SECTION_IDS : [], "home");
  useLenis(true);

  const [joinModalOpen, setJoinModalOpen] = useState(false);
  const [selectedPlan, setSelectedPlan] = useState(MEMBERSHIP_PLANS[3]);

  const openJoinModal = useCallback((plan) => {
    setSelectedPlan(plan || MEMBERSHIP_PLANS[3]);
    setJoinModalOpen(true);
  }, []);

  const closeJoinModal = useCallback(() => {
    setJoinModalOpen(false);
  }, []);

  return (
    <div className="min-h-screen flex flex-col bg-[#090909] text-white">
      <Navbar
        activeId={activeId}
        onJoinClick={() => {
          if (isHome) {
            scrollToSectionId("membership");
          } else {
            openJoinModal(MEMBERSHIP_PLANS[3]);
          }
        }}
      />
      <main className="flex-1">
        <Outlet context={{ openJoinModal }} />
      </main>
      <Footer onSelectPlan={openJoinModal} />
      <BackToTop />
      <MembershipModal
        open={joinModalOpen}
        selectedPlan={selectedPlan}
        onSelectPlan={setSelectedPlan}
        onClose={closeJoinModal}
      />
    </div>
  );
}
