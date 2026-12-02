export const NAV_LINKS = [
  { id: "home", label: "Home" },
  { id: "about", label: "About" },
  { id: "facilities", label: "Facilities" },
  { id: "gallery", label: "Gallery" },
  { id: "trainers", label: "Trainers" },
  { id: "membership", label: "Membership" },
  { id: "contact", label: "Contact" },
];

export function scrollToSectionId(id) {
  const el = document.getElementById(id);
  if (!el) return;
  if (window.__smartgymLenis) {
    window.__smartgymLenis.scrollTo(el, { offset: -76 });
  } else {
    const top = el.getBoundingClientRect().top + window.scrollY - 76;
    window.scrollTo({ top, behavior: "smooth" });
  }
}
