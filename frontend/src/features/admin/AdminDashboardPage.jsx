import { Activity, ArrowUpRight, CircleDollarSign, ClipboardList, UsersRound } from "lucide-react";
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { Link } from "react-router-dom";
import { formatMoney } from "../../api/format.js";
import { adminApi } from "../../api/services.js";
import { AsyncState } from "../../components/ui/AsyncState.jsx";
import { Card } from "../../components/ui/Card.jsx";
import { PageHeading } from "../../components/ui/PageHeading.jsx";
import { StatusBadge } from "../../components/ui/StatusBadge.jsx";
import { useResource } from "../../hooks/useResource.js";

const chartColors = ["#c5f467", "#8ba2ff", "#ffcb79", "#c5c9c1"];

export function AdminDashboardPage() {
  const resource = useResource(() => adminApi.summary(), []);
  const summary = resource.data?.data;
  const membershipData = summary?.memberships
    ? Object.entries(summary.memberships).map(([name, value]) => ({ name, value }))
    : [];
  const registrationTotal = summary?.registrations
    ? Object.values(summary.registrations).reduce((total, count) => total + count, 0)
    : 0;
  const activeMemberships = summary?.memberships?.active ?? 0;
  const collected = summary?.payments?.collectedPaise;

  return (
    <div>
      <PageHeading eyebrow="SMARTGYM / OVERVIEW" title="Good day." description="Your gym operations at a glance." />
      <AsyncState loading={resource.loading} error={resource.error} onRetry={resource.reload}>
        <div className="kpi-grid">
          <KpiCard icon={<ClipboardList size={18} />} label="Pending registrations" value={summary?.registrations?.pending ?? "—"} note={`${registrationTotal} requests in selected period`} tint="lime" />
          <KpiCard icon={<UsersRound size={18} />} label="Active memberships" value={activeMemberships} note={`${summary?.memberships?.upcoming ?? 0} upcoming`} tint="blue" />
          <KpiCard icon={<CircleDollarSign size={18} />} label="Collected revenue" value={Number.isSafeInteger(collected) ? formatMoney(collected) : "—"} note="Verified collections only" tint="amber" />
          <KpiCard icon={<Activity size={18} />} label="Payment follow-up" value={(summary?.payments?.pending ?? 0) + (summary?.payments?.partial ?? 0) + (summary?.payments?.overdue ?? 0)} note="Pending, partial, or overdue" tint="rose" />
        </div>
        <div className="dashboard-grid">
          <Card className="chart-card">
            <div className="card-title-row"><div><p className="eyebrow">MEMBERSHIP MIX</p><h2>Lifecycle overview</h2></div><Link to="/admin/reports" className="icon-link" aria-label="View reports"><ArrowUpRight size={17} /></Link></div>
            {membershipData.length ? (
              <>
                <div className="chart-canvas" role="img" aria-label="Membership count by lifecycle status bar chart">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={membershipData} margin={{ top: 10, right: 12, left: -18, bottom: 0 }}>
                      <CartesianGrid stroke="#edf0e9" vertical={false} />
                      <XAxis dataKey="name" tickLine={false} axisLine={false} tick={{ fill: "#73796f", fontSize: 12 }} />
                      <YAxis allowDecimals={false} tickLine={false} axisLine={false} tick={{ fill: "#73796f", fontSize: 12 }} />
                      <Tooltip cursor={{ fill: "#f6f7f2" }} />
                      <Bar dataKey="value" radius={[7, 7, 0, 0]} maxBarSize={44}>
                        {membershipData.map((item, index) => <Cell key={item.name} fill={chartColors[index % chartColors.length]} />)}
                      </Bar>
                    </BarChart>
                  </ResponsiveContainer>
                </div>
                <div className="chart-data-table">
                  {membershipData.map((item) => <span key={item.name}><StatusBadge status={item.name} /> <strong>{item.value}</strong></span>)}
                </div>
              </>
            ) : <div className="state-box">Membership analytics are not available.</div>}
          </Card>
          <Card className="queue-card">
            <div className="card-title-row"><div><p className="eyebrow">NEEDS ATTENTION</p><h2>Registration queue</h2></div><ClipboardList size={18} /></div>
            <div className="queue-count">{summary?.registrations?.pending ?? "—"}<span>waiting for review</span></div>
            <p className="queue-copy">Review each applicant and approve or reject their request. Payment status does not determine the decision.</p>
            <Link className="button button-dark button-full" to="/admin/registrations">Review registrations <ArrowUpRight size={16} /></Link>
          </Card>
        </div>
      </AsyncState>
    </div>
  );
}

function KpiCard({ icon, label, value, note, tint }) {
  return (
    <Card className="kpi-card">
      <div className={`kpi-icon kpi-${tint}`}>{icon}</div>
      <p className="kpi-label">{label}</p>
      <p className="kpi-value">{value}</p>
      <p className="kpi-note">{note}</p>
    </Card>
  );
}
