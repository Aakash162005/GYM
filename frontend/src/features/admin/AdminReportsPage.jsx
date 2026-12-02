import { Download, FileBarChart } from "lucide-react";
import { useState } from "react";
import { formatMoney } from "../../api/format.js";
import { adminApi } from "../../api/services.js";
import { AsyncState } from "../../components/ui/AsyncState.jsx";
import { Button } from "../../components/ui/Button.jsx";
import { Card } from "../../components/ui/Card.jsx";
import { FormField } from "../../components/ui/FormField.jsx";
import { PageHeading } from "../../components/ui/PageHeading.jsx";
import { StatusBadge } from "../../components/ui/StatusBadge.jsx";
import { useResource } from "../../hooks/useResource.js";

function localDate(date) {
  const offset = date.getTimezoneOffset() * 60000;
  return new Date(date.getTime() - offset).toISOString().slice(0, 10);
}

const today = localDate(new Date());
const firstOfMonth = `${today.slice(0, 7)}-01`;

export function AdminReportsPage() {
  const [fromInput, setFromInput] = useState(firstOfMonth);
  const [toInput, setToInput] = useState(today);
  const [range, setRange] = useState({ from: firstOfMonth, to: today });
  const [rangeError, setRangeError] = useState("");
  const resource = useResource(
    () => Promise.all([
      adminApi.membershipReport(range),
      adminApi.paymentReport(range),
    ]),
    [range.from, range.to],
  );
  const membershipReport = resource.data?.[0]?.data;
  const paymentReport = resource.data?.[1]?.data;

  function submit(event) {
    event.preventDefault();
    if (!fromInput || !toInput || fromInput > toInput) {
      setRangeError("Choose a valid date range with the start date on or before the end date.");
      return;
    }
    const start = new Date(`${fromInput}T00:00:00Z`);
    const end = new Date(`${toInput}T00:00:00Z`);
    if ((end - start) / 86400000 > 365) {
      setRangeError("The report date range cannot exceed 366 days.");
      return;
    }
    setRangeError("");
    setRange({ from: fromInput, to: toInput });
  }

  return (
    <div>
      <PageHeading eyebrow="INSIGHTS" title="Reports" description="Operational summaries based on approved records and verified payment ledger entries." />
      <Card className="report-filter-card">
        <form className="report-filter-form" onSubmit={submit}>
          <FormField label="From" name="reportFrom" type="date" value={fromInput} onChange={(event) => setFromInput(event.target.value)} required />
          <FormField label="To" name="reportTo" type="date" value={toInput} onChange={(event) => setToInput(event.target.value)} required />
          <Button type="submit">Run report <FileBarChart size={16} /></Button>
          <Button type="button" variant="secondary" onClick={() => window.print()}><Download size={15} /> Print / save</Button>
        </form>
        {rangeError && <p className="field-error" role="alert">{rangeError}</p>}
      </Card>
      <AsyncState loading={resource.loading} error={resource.error} onRetry={resource.reload}>
        <div className="report-grid">
          <Card className="report-card">
            <div className="card-overline"><span>MEMBERSHIPS</span><FileBarChart size={17} /></div>
            <h2>{membershipReport?.from || range.from} — {membershipReport?.to || range.to}</h2>
            {membershipReport?.countsByStatus ? (
              <div className="report-status-list">
                {Object.entries(membershipReport.countsByStatus).map(([status, value]) => <div key={status}><StatusBadge status={status} /><strong>{value}</strong></div>)}
              </div>
            ) : <p className="subtle-text">No membership summary is available.</p>}
            {Array.isArray(membershipReport?.byPlan) && membershipReport.byPlan.length > 0 && (
              <div className="report-plan-list">{membershipReport.byPlan.map((item) => <div key={item.planName}><span>{item.planName}</span><strong>{item.count}</strong></div>)}</div>
            )}
          </Card>
          <Card className="report-card">
            <div className="card-overline"><span>PAYMENTS</span><FileBarChart size={17} /></div>
            <h2>{paymentReport?.from || range.from} — {paymentReport?.to || range.to}</h2>
            {paymentReport?.countsByStatus ? (
              <>
                <div className="report-status-list">
                  {Object.entries(paymentReport.countsByStatus).map(([status, value]) => <div key={status}><StatusBadge status={status} /><strong>{value}</strong></div>)}
                </div>
                <div className="report-money"><span>Verified collections</span><strong>{formatMoney(paymentReport.collectedPaise)}</strong></div>
                <div className="report-money"><span>Verified refunds</span><strong>{formatMoney(paymentReport.refundedPaise)}</strong></div>
              </>
            ) : <p className="subtle-text">No payment summary is available.</p>}
          </Card>
        </div>
      </AsyncState>
      <p className="table-footnote">Pending provider orders do not count as revenue. Membership status is calculated from membership dates and cancellation state.</p>
    </div>
  );
}
