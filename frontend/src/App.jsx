import { Suspense, lazy } from "react";
import { Link, Navigate, Route, Routes } from "react-router-dom";
import { PublicLayout } from "./components/layout/PublicLayout.jsx";
import { PortalLayout } from "./components/layout/PortalLayout.jsx";
import { RequireAuth, useAuth } from "./context/AuthContext.jsx";
import { HomePage } from "./features/public/HomePage.jsx";

const PlansPage = lazy(() =>
  import("./features/public/HomePage.jsx").then((m) => ({ default: m.PlansPage })),
);
const RegisterPage = lazy(() =>
  import("./features/public/RegisterPage.jsx").then((m) => ({ default: m.RegisterPage })),
);
const MembershipApplicationPage = lazy(() =>
  import("./features/public/RegisterPage.jsx").then((m) => ({
    default: m.MembershipApplicationPage,
  })),
);
const LoginPage = lazy(() =>
  import("./features/auth/LoginPage.jsx").then((m) => ({ default: m.LoginPage })),
);
const MemberOverviewPage = lazy(() =>
  import("./features/member/MemberPages.jsx").then((m) => ({ default: m.MemberOverviewPage })),
);
const MemberMembershipsPage = lazy(() =>
  import("./features/member/MemberPages.jsx").then((m) => ({
    default: m.MemberMembershipsPage,
  })),
);
const MemberPaymentsPage = lazy(() =>
  import("./features/member/MemberPages.jsx").then((m) => ({ default: m.MemberPaymentsPage })),
);
const MemberSettingsPage = lazy(() =>
  import("./features/member/MemberPages.jsx").then((m) => ({ default: m.MemberSettingsPage })),
);
const AdminDashboardPage = lazy(() =>
  import("./features/admin/AdminDashboardPage.jsx").then((m) => ({
    default: m.AdminDashboardPage,
  })),
);
const AdminRegistrationsPage = lazy(() =>
  import("./features/admin/AdminRegistrationsPage.jsx").then((m) => ({
    default: m.AdminRegistrationsPage,
  })),
);
const AdminMembersPage = lazy(() =>
  import("./features/admin/AdminMembersPage.jsx").then((m) => ({ default: m.AdminMembersPage })),
);
const AdminPaymentsPage = lazy(() =>
  import("./features/admin/AdminPaymentsPage.jsx").then((m) => ({
    default: m.AdminPaymentsPage,
  })),
);
const AdminPlansPage = lazy(() =>
  import("./features/admin/AdminPlansPage.jsx").then((m) => ({ default: m.AdminPlansPage })),
);
const AdminReportsPage = lazy(() =>
  import("./features/admin/AdminReportsPage.jsx").then((m) => ({ default: m.AdminReportsPage })),
);

function RouteFallback() {
  return (
    <div className="page-loading" aria-live="polite">
      Loading SmartGym…
    </div>
  );
}

function PublicLoginRoute() {
  const { user, ready } = useAuth();
  if (!ready) return <div className="page-loading" aria-live="polite">Checking your session…</div>;
  if (user) return <Navigate to={user.user?.role === "member" ? "/member" : "/admin"} replace />;
  return <LoginPage />;
}

function NotFoundPage() {
  return (
    <div className="dark-subpage flex items-center justify-center px-4 py-28">
      <div className="max-w-lg text-center">
        <p className="text-xs font-semibold uppercase tracking-[0.18em] text-[#E21D35] mb-2">
          404 / Not Found
        </p>
        <h1 className="heading-athletic section-heading text-white">
          THIS PAGE TOOK A <span className="text-[#E21D35]">WRONG TURN.</span>
        </h1>
        <p className="mt-3 text-sm text-[#B7B7B7]">
          The address may be outdated, or the page may have moved.
        </p>
        <Link
          className="mt-6 inline-flex min-h-[46px] items-center justify-center rounded-lg bg-[#E21D35] px-6 text-sm font-semibold text-white hover:bg-[#FF3048]"
          to="/"
        >
          Return to SmartGym
        </Link>
      </div>
    </div>
  );
}

export default function App() {
  return (
    <Suspense fallback={<RouteFallback />}>
      <Routes>
        <Route element={<PublicLayout />}>
          <Route index element={<HomePage />} />
          <Route path="plans" element={<PlansPage />} />
          <Route path="register" element={<RegisterPage />} />
          <Route path="login" element={<PublicLoginRoute />} />
          <Route path="*" element={<NotFoundPage />} />
        </Route>
        <Route
          path="/member"
          element={
            <RequireAuth roles={["member"]}>
              <PortalLayout audience="member" />
            </RequireAuth>
          }
        >
          <Route index element={<MemberOverviewPage />} />
          <Route path="apply" element={<MembershipApplicationPage />} />
          <Route path="memberships" element={<MemberMembershipsPage />} />
          <Route path="payments" element={<MemberPaymentsPage />} />
          <Route path="settings" element={<MemberSettingsPage />} />
        </Route>
        <Route
          path="/admin"
          element={
            <RequireAuth roles={["staff", "admin"]}>
              <PortalLayout audience="admin" />
            </RequireAuth>
          }
        >
          <Route index element={<AdminDashboardPage />} />
          <Route path="registrations" element={<AdminRegistrationsPage />} />
          <Route path="members" element={<AdminMembersPage />} />
          <Route path="payments" element={<AdminPaymentsPage />} />
          <Route
            path="plans"
            element={
              <RequireAuth roles={["admin"]}>
                <AdminPlansPage />
              </RequireAuth>
            }
          />
          <Route path="reports" element={<AdminReportsPage />} />
        </Route>
      </Routes>
    </Suspense>
  );
}
