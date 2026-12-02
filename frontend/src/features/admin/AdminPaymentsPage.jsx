import { Plus, Search } from "lucide-react";
import { useState } from "react";
import { formatMoney, unwrapList } from "../../api/format.js";
import { getApiError, makeIdempotencyKey } from "../../api/http.js";
import { adminApi, paymentApi } from "../../api/services.js";
import { AsyncState } from "../../components/ui/AsyncState.jsx";
import { Button } from "../../components/ui/Button.jsx";
import { FormField } from "../../components/ui/FormField.jsx";
import { PageHeading } from "../../components/ui/PageHeading.jsx";
import { StatusBadge } from "../../components/ui/StatusBadge.jsx";
import { useResource } from "../../hooks/useResource.js";

export function AdminPaymentsPage() {
  const [status, setStatus] = useState("");
  const resource = useResource(() => paymentApi.adminPayments({ status: status || undefined, page: 1, limit: 50, sort: "createdAt:desc" }), [status]);
  const payments = unwrapList(resource.data);
  const [editingId, setEditingId] = useState("");
  const [amount, setAmount] = useState("");
  const [method, setMethod] = useState("cash");
  const [receiptNumber, setReceiptNumber] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  async function recordCollection(payment) {
    const rupees = Number(amount);
    const amountPaise = Math.round(rupees * 100);
    if (!Number.isFinite(rupees) || amountPaise <= 0 || !Number.isSafeInteger(amountPaise)) {
      setError("Enter a valid collection amount greater than zero.");
      return;
    }
    setBusy(true);
    setError("");
    setNotice("");
    try {
      await paymentApi.recordOffline(
        payment.id,
        { kind: "collection", amountPaise, method, ...(receiptNumber.trim() ? { receiptNumber: receiptNumber.trim() } : {}) },
        makeIdempotencyKey(),
      );
      setEditingId("");
      setAmount("");
      setReceiptNumber("");
      setNotice("Offline collection recorded.");
      await resource.reload();
    } catch (requestError) {
      setError(getApiError(requestError).message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <div>
      <PageHeading eyebrow="OPERATIONS" title="Payments" description="Payment obligations and verified collections. Record in-person payments only against offline obligations." />
      <div className="toolbar">
        <div className="toolbar-label"><Search size={16} /> Filter by status</div>
        <label className="filter-control"><span className="sr-only">Filter payments by status</span>
          <select value={status} onChange={(event) => setStatus(event.target.value)}>
            <option value="">All statuses</option><option value="pending">Pending</option><option value="partial">Partial</option><option value="paid">Paid</option><option value="overdue">Overdue</option><option value="refunded">Refunded</option>
          </select>
        </label>
      </div>
      {error && <div className="form-alert action-alert" role="alert">{error}</div>}
      {notice && <p className="success-message action-alert" role="status">{notice}</p>}
      <AsyncState loading={resource.loading} error={resource.error} empty={!resource.loading && !resource.error && payments.length === 0} onRetry={resource.reload} emptyText="No payments match this view.">
        <div className="table-scroll">
          <table className="data-table">
            <thead><tr><th>Payment record</th><th>Channel</th><th>Amount due</th><th>Collected</th><th>Refunded</th><th>Status</th><th>Action</th></tr></thead>
            <tbody>
              {payments.map((payment) => (
                <tr key={payment.id}>
                  <td><span className="table-primary">#{payment.id?.slice(-8) || "—"}</span><small>{payment.purpose?.replaceAll("_", " ") || "Membership payment"}</small></td>
                  <td>{payment.channel || "—"}</td>
                  <td>{formatMoney(payment.amountDuePaise, payment.currency)}</td>
                  <td>{formatMoney(payment.amountCollectedPaise, payment.currency)}</td>
                  <td>{formatMoney(payment.amountRefundedPaise, payment.currency)}</td>
                  <td><StatusBadge status={payment.status} /></td>
                  <td>
                    {payment.channel === "offline" && ["pending", "partial", "overdue"].includes(payment.status) ? (
                      editingId === payment.id ? (
                        <div className="collection-editor">
                          <FormField label="Amount (INR)" name={`amount-${payment.id}`} type="number" min="0.01" step="0.01" value={amount} onChange={(event) => setAmount(event.target.value)} required />
                          <FormField as="select" label="Method" name={`method-${payment.id}`} value={method} onChange={(event) => setMethod(event.target.value)}>
                            <option value="cash">Cash</option><option value="card">Card</option><option value="bank_transfer">Bank transfer</option><option value="other">Other</option>
                          </FormField>
                          <FormField label="Receipt number (optional)" name={`receipt-${payment.id}`} value={receiptNumber} onChange={(event) => setReceiptNumber(event.target.value)} maxLength={100} />
                          <div className="row-actions"><Button busy={busy} onClick={() => recordCollection(payment)}>Record</Button><Button variant="ghost" onClick={() => setEditingId("")}>Cancel</Button></div>
                        </div>
                      ) : <Button variant="secondary" onClick={() => { setEditingId(payment.id); setError(""); }}><Plus size={15} /> Record collection</Button>
                    ) : <span className="subtle-text">—</span>}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </AsyncState>
      <p className="table-footnote">Collection actions use integer paise at the API boundary. Provider payment status is confirmed by verified server-side events.</p>
    </div>
  );
}
