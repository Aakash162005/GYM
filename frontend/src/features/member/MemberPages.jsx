import { ArrowUpRight, Bell, CalendarDays, CreditCard, UserRound } from "lucide-react";
import { useState } from "react";
import { Link } from "react-router-dom";
import { formatBusinessDate, formatMoney, unwrapList } from "../../api/format.js";
import { getApiError } from "../../api/http.js";
import { memberApi, paymentApi } from "../../api/services.js";
import { AsyncState } from "../../components/ui/AsyncState.jsx";
import { Button } from "../../components/ui/Button.jsx";
import { Card } from "../../components/ui/Card.jsx";
import { FormField } from "../../components/ui/FormField.jsx";
import { PageHeading } from "../../components/ui/PageHeading.jsx";
import { StatusBadge } from "../../components/ui/StatusBadge.jsx";
import { useResource } from "../../hooks/useResource.js";

export function MemberOverviewPage() {
  const resource = useResource(
    () => Promise.all([
      memberApi.profile(),
      memberApi.memberships({ page: 1, limit: 5, sort: "startsOn:desc" }),
      paymentApi.memberPayments({ page: 1, limit: 5, sort: "createdAt:desc" }),
    ]),
    [],
  );
  const [profile, membershipResult, paymentResult] = resource.data || [];
  const memberships = unwrapList(membershipResult);
  const payments = unwrapList(paymentResult);
  const currentMembership = memberships.find((item) => item.status === "active" || item.status === "upcoming");

  return (
    <div>
      <PageHeading
        eyebrow="MEMBER PORTAL"
        title={`Hello${profile?.data?.fullName ? `, ${profile.data.fullName.split(" ")[0]}` : ""}.`}
        description="A clear view of your membership and payment history."
        action={<Link className="button button-dark" to="/member/settings">Account settings <ArrowUpRight size={15} /></Link>}
      />
      <AsyncState loading={resource.loading} error={resource.error} onRetry={resource.reload}>
        <div className="member-overview-grid">
          <Card className="membership-feature-card">
            <div className="card-overline"><span>YOUR MEMBERSHIP</span><UserRound size={17} /></div>
            {currentMembership ? (
              <>
                <div className="membership-feature-title"><h2>{currentMembership.planSnapshot?.planName || "Membership"}</h2><StatusBadge status={currentMembership.status} /></div>
                <p className="membership-date-range">{formatBusinessDate(currentMembership.startsOn)} — {formatBusinessDate(currentMembership.endsOn)}</p>
                <div className="feature-card-bottom">
                  <span>{currentMembership.status === "upcoming" ? "Starts on your selected date" : "You're currently active"}</span>
                  <Link to="/member/memberships" aria-label="View all memberships"><ArrowUpRight size={19} /></Link>
                </div>
              </>
            ) : (
              <div className="empty-feature">
                <h2>No current membership</h2>
                <p>Your membership history will appear here after a registration is approved.</p>
                <Link to="/member/apply" className="inline-link">Apply for membership <ArrowUpRight size={15} /></Link>
              </div>
            )}
          </Card>
          <Card className="member-side-card">
            <div className="card-overline"><span>PAYMENTS</span><CreditCard size={17} /></div>
            {payments.length ? (
              <>
                <p className="side-card-total">{formatMoney(payments[0].amountDuePaise, payments[0].currency)}</p>
                <p className="side-card-label">Most recent payment obligation</p>
                <StatusBadge status={payments[0].status} />
                <Link to="/member/payments" className="inline-link">Payment history <ArrowUpRight size={15} /></Link>
              </>
            ) : (
              <div className="empty-small"><p>No payment records yet.</p><Link to="/member/payments">View history <ArrowUpRight size={14} /></Link></div>
            )}
          </Card>
        </div>
        <div className="member-welcome-strip">
          <div className="strip-icon"><CalendarDays size={20} /></div>
          <div><strong>Every membership begins with approval.</strong><p>Payment and membership status are independent. Check your records for the latest updates.</p></div>
          <Link to="/member/memberships" aria-label="View memberships"><ArrowUpRight size={17} /></Link>
        </div>
        <section className="member-latest">
          <div className="section-title-row"><div><p className="eyebrow">RECENT ACTIVITY</p><h2>Latest payments</h2></div><Link to="/member/payments" className="inline-link">See all <ArrowUpRight size={15} /></Link></div>
          <PaymentsTable payments={payments.slice(0, 3)} />
        </section>
      </AsyncState>
    </div>
  );
}

export function MemberMembershipsPage() {
  const resource = useResource(() => memberApi.memberships({ page: 1, limit: 50, sort: "startsOn:desc" }), []);
  const memberships = unwrapList(resource.data);
  return (
    <div>
      <PageHeading eyebrow="YOUR RECORDS" title="Memberships" description="Your current and historical membership periods." />
      <AsyncState
        loading={resource.loading}
        error={resource.error}
        empty={!resource.loading && !resource.error && memberships.length === 0}
        onRetry={resource.reload}
        emptyText="No memberships yet. Once a registration is approved, the membership record will appear here."
      >
        <div className="records-list">
          {memberships.map((membership) => (
            <Card className="record-card" key={membership.id}>
              <div className="record-icon"><CalendarDays size={18} /></div>
              <div className="record-main">
                <div className="record-title-row"><h2>{membership.planSnapshot?.planName || "Membership"}</h2><StatusBadge status={membership.status} /></div>
                <p>{formatBusinessDate(membership.startsOn)} – {formatBusinessDate(membership.endsOn)}</p>
                <small>{membership.planSnapshot?.durationDays} days · {formatMoney(membership.planSnapshot?.pricePaise, membership.planSnapshot?.currency)}</small>
              </div>
              {membership.renewalOfMembershipId && <span className="record-renewal">Renewal</span>}
            </Card>
          ))}
        </div>
      </AsyncState>
    </div>
  );
}

export function MemberPaymentsPage() {
  const resource = useResource(() => paymentApi.memberPayments({ page: 1, limit: 50, sort: "createdAt:desc" }), []);
  const payments = unwrapList(resource.data);
  return (
    <div>
      <PageHeading eyebrow="YOUR RECORDS" title="Payments" description="Payment obligations and verified collections. All amounts are shown in INR." />
      <AsyncState
        loading={resource.loading}
        error={resource.error}
        empty={!resource.loading && !resource.error && payments.length === 0}
        onRetry={resource.reload}
        emptyText="Payment history will appear here when an obligation is created."
      >
        <PaymentsTable payments={payments} />
      </AsyncState>
    </div>
  );
}

export function MemberSettingsPage() {
  const resource = useResource(() => memberApi.profile(), []);
  const profile = resource.data?.data;
  const [name, setName] = useState("");
  const [savedName, setSavedName] = useState(null);
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState("");
  const [error, setError] = useState("");
  const [consentBusy, setConsentBusy] = useState(false);

  async function saveProfile(event) {
    event.preventDefault();
    setBusy(true);
    setError("");
    setNotice("");
    try {
      const response = await memberApi.updateProfile({ fullName: name.trim() });
      setSavedName(response.data);
      setNotice("Profile updated.");
    } catch (requestError) {
      setError(getApiError(requestError).message);
    } finally {
      setBusy(false);
    }
  }

  async function changeConsent(status) {
    setConsentBusy(true);
    setError("");
    setNotice("");
    try {
      await memberApi.setWhatsappConsent(
        status === "opted_in" ? { status, policyVersion: "v1" } : { status },
      );
      await resource.reload();
      setNotice(`WhatsApp consent ${status === "opted_in" ? "enabled" : "withdrawn"}.`);
    } catch (requestError) {
      setError(getApiError(requestError).message);
    } finally {
      setConsentBusy(false);
    }
  }

  const currentProfile = savedName || profile;
  const consent = currentProfile?.whatsappConsent?.status;
  return (
    <div>
      <PageHeading eyebrow="ACCOUNT" title="Settings" description="Manage your profile and communication preferences." />
      <AsyncState loading={resource.loading} error={resource.error} onRetry={resource.reload}>
        <div className="settings-grid">
          <Card>
            <div className="card-overline"><span>PROFILE DETAILS</span><UserRound size={17} /></div>
            <form className="form-stack settings-form" onSubmit={saveProfile}>
              <FormField label="Full name" name="profileName" value={name || currentProfile?.fullName || ""} onChange={(event) => setName(event.target.value)} required minLength={2} maxLength={120} />
              <FormField label="Member number" name="memberNumber" value={currentProfile?.memberNumber || ""} readOnly />
              {error && <div className="form-alert" role="alert">{error}</div>}
              {notice && <p className="success-message" role="status">{notice}</p>}
              <Button type="submit" busy={busy}>Save profile</Button>
            </form>
          </Card>
          <Card>
            <div className="card-overline"><span>WHATSAPP UPDATES</span><Bell size={17} /></div>
            <h2 className="settings-card-title">You’re in control.</h2>
            <p className="settings-card-copy">WhatsApp messages are sent only with your consent. You can opt out at any time.</p>
            <p className="consent-status">Current setting <StatusBadge status={consent || "not_set"} /></p>
            <div className="consent-actions">
              <Button variant={consent === "opted_in" ? "secondary" : "primary"} disabled={consent === "opted_in"} busy={consentBusy} onClick={() => changeConsent("opted_in")}>Opt in</Button>
              <Button variant="secondary" disabled={consent === "opted_out"} busy={consentBusy} onClick={() => changeConsent("opted_out")}>Opt out</Button>
            </div>
          </Card>
        </div>
      </AsyncState>
    </div>
  );
}

function PaymentsTable({ payments }) {
  if (!payments.length) return <div className="state-box">No payment records to display.</div>;
  return (
    <div className="table-scroll">
      <table className="data-table">
        <thead><tr><th>Payment</th><th>Amount due</th><th>Collected</th><th>Refunded</th><th>Status</th></tr></thead>
        <tbody>
          {payments.map((payment) => (
            <tr key={payment.id}>
              <td><span className="table-primary">#{payment.id?.slice(-8) || "—"}</span><small>{payment.currency || "INR"} · {payment.channel || "—"}</small></td>
              <td>{formatMoney(payment.amountDuePaise, payment.currency)}</td>
              <td>{formatMoney(payment.amountCollectedPaise, payment.currency)}</td>
              <td>{formatMoney(payment.amountRefundedPaise, payment.currency)}</td>
              <td><StatusBadge status={payment.status} /></td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
