import { ArrowUpRight, Dumbbell, LogOut, Menu, X } from "lucide-react";
import { useState } from "react";
import { Link, NavLink, Outlet, useNavigate } from "react-router-dom";
import { useAuth } from "../../context/AuthContext.jsx";

const memberLinks = [
  { to: "/member", label: "Overview", end: true },
  { to: "/member/memberships", label: "Memberships" },
  { to: "/member/payments", label: "Payments" },
  { to: "/member/settings", label: "Settings" },
];

const adminLinks = [
  { to: "/admin", label: "Overview", end: true },
  { to: "/admin/registrations", label: "Registrations" },
  { to: "/admin/members", label: "Members" },
  { to: "/admin/payments", label: "Payments" },
  { to: "/admin/plans", label: "Plans" },
  { to: "/admin/reports", label: "Reports" },
];

export function PortalLayout({ audience }) {
  const [open, setOpen] = useState(false);
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const isAdmin = audience === "admin";
  const links = isAdmin ? adminLinks : memberLinks;

  async function handleLogout() {
    try {
      await logout();
    } finally {
      navigate("/", { replace: true });
    }
  }

  return (
    <div className="portal-shell">
      <aside className={`portal-sidebar ${open ? "sidebar-open" : ""}`}>
        <Link className="brand sidebar-brand" to={isAdmin ? "/admin" : "/member"}>
          <span className="brand-mark"><Dumbbell size={18} /></span>
          <span>smart<span className="brand-accent">gym</span></span>
        </Link>
        <div className="sidebar-caption">{isAdmin ? "MANAGEMENT" : "YOUR SPACE"}</div>
        <nav className="sidebar-links" aria-label={`${audience} navigation`}>
          {links.map((link) => (
            <NavLink key={link.to} to={link.to} end={link.end} onClick={() => setOpen(false)}>
              <span>{link.label}</span><ArrowUpRight size={15} aria-hidden="true" />
            </NavLink>
          ))}
        </nav>
        <div className="sidebar-bottom">
          <div className="user-chip">
            <span className="avatar">{(user?.member?.fullName || user?.admin?.fullName || "SG").slice(0, 1).toUpperCase()}</span>
            <span className="user-chip-name">{user?.member?.fullName || user?.admin?.fullName || "SmartGym user"}</span>
          </div>
          <button className="sidebar-logout" type="button" onClick={handleLogout}>
            <LogOut size={16} /> Sign out
          </button>
        </div>
      </aside>
      {open && <button className="sidebar-scrim" aria-label="Close navigation" onClick={() => setOpen(false)} />}
      <div className="portal-main">
        <header className="portal-topbar">
          <button
            className="mobile-menu-toggle portal-menu-toggle"
            type="button"
            aria-label={open ? "Close navigation" : "Open navigation"}
            onClick={() => setOpen(!open)}
          >
            {open ? <X size={20} /> : <Menu size={20} />}
          </button>
          <Link className="brand mobile-brand" to={isAdmin ? "/admin" : "/member"}>
            <span className="brand-mark"><Dumbbell size={16} /></span> smart<span className="brand-accent">gym</span>
          </Link>
          <span className="topbar-context">{isAdmin ? "Staff workspace" : "Member portal"}</span>
        </header>
        <main className="portal-content"><Outlet /></main>
      </div>
    </div>
  );
}
