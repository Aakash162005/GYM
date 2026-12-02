import { Check, Filter, Search, X } from "lucide-react";
import { useState } from "react";
import { formatBusinessDate, formatMoney, unwrapList } from "../../api/format.js";
import { getApiError } from "../../api/http.js";
import { adminApi } from "../../api/services.js";
import { AsyncState } from "../../components/ui/AsyncState.jsx";
import { Button } from "../../components/ui/Button.jsx";
import { FormField } from "../../components/ui/FormField.jsx";
import { PageHeading } from "../../components/ui/PageHeading.jsx";
import { StatusBadge } from "../../components/ui/StatusBadge.jsx";
import { useResource } from "../../hooks/useResource.js";

export function AdminRegistrationsPage() {
  const [status, setStatus] = useState("pending");
  const [queryInput, setQueryInput] = useState("");
  const [query, setQuery] = useState("");
  const resource = useResource(
    () => adminApi.registrations({ status: status === "all" ? undefined : status, q: query || undefined, page: 1, limit: 50, sort: "createdAt:asc" }),
    [status, query],
  );
  const [workingId, setWorkingId] = useState("");
  const [rejectId, setRejectId] = useState("");
  const [reason, setReason] = useState("");
  const [actionError, setActionError] = useState("");
  const [actionNotice, setActionNotice] = useState("");
  const registrations = unwrapList(resource.data);

  async function approve(registration) {
    if (!window.confirm(`Approve this registration for ${registration.member?.fullName || "this member"}?`)) return;
    setWorkingId(registration.id);
    setActionError("");
    setActionNotice("");
    try {
      await adminApi.approveRegistration(registration.id, {});
      setActionNotice("Registration approved. Its membership begins on the selected date.");
      await resource.reload();
    } catch (error) {
      setActionError(getApiError(error).message);
    } finally {
      setWorkingId("");
    }
  }

  async function reject(registration) {
    if (reason.trim().length < 3) {
      setActionError("Enter a rejection reason with at least 3 characters.");
      return;
    }
    setWorkingId(registration.id);
    setActionError("");
    setActionNotice("");
    try {
      await adminApi.rejectRegistration(registration.id, { reason: reason.trim() });
      setRejectId("");
      setReason("");
      setActionNotice("Registration rejected. Its record and any payment history remain preserved.");
      await resource.reload();
    } catch (error) {
      setActionError(getApiError(error).message);
    } finally {
      setWorkingId("");
    }
  }

  function search(event) {
    event.preventDefault();
    setQuery(queryInput.trim());
  }

  return (
    <div>
      <PageHeading eyebrow="OPERATIONS" title="Registrations" description="Review online membership requests and record a clear decision." />
      <div className="toolbar">
        <form className="search-form" onSubmit={search}>
          <Search size={17} aria-hidden="true" />
          <input aria-label="Search registrations" placeholder="Search name, email or phone" value={queryInput} onChange={(event) => setQueryInput(event.target.value)} />
          <button type="submit">Search</button>
        </form>
        <label className="filter-control"><Filter size={16} /><span className="sr-only">Filter by registration status</span>
          <select value={status} onChange={(event) => setStatus(event.target.value)}>
            <option value="pending">Pending</option><option value="approved">Approved</option><option value="rejected">Rejected</option><option value="all">All statuses</option>
          </select>
        </label>
      </div>
      {actionError && <div className="form-alert action-alert" role="alert">{actionError}</div>}
      {actionNotice && <p className="success-message action-alert" role="status">{actionNotice}</p>}
      <AsyncState
        loading={resource.loading}
        error={resource.error}
        empty={!resource.loading && !resource.error && registrations.length === 0}
        onRetry={resource.reload}
        emptyText="No registrations match this view."
      >
        <div className="table-scroll">
          <table className="data-table">
            <thead><tr><th>Applicant</th><th>Plan</th><th>Joining date</th><th>Payment</th><th>Request</th><th>Decision</th></tr></thead>
            <tbody>
              {registrations.map((item) => (
                <tr key={item.id}>
                  <td><span className="table-primary">{item.member?.fullName || "Member"}</span><small>{item.member?.email || item.member?.phoneE164 || item.member?.memberNumber || "—"}</small></td>
                  <td><span className="table-primary">{item.planSnapshot?.planName || item.plan?.name || "Selected plan"}</span><small>{item.planSnapshot ? `${item.planSnapshot.durationDays} days` : ""}</small></td>
                  <td>{formatBusinessDate(item.joiningDate)}</td>
                  <td><span className="table-primary">{item.paymentPreference === "offline" ? "Pay at gym" : "Online"}</span><small>{item.payment?.status || "Not required"}</small></td>
                  <td><StatusBadge status={item.status} /></td>
                  <td>
                    {item.status === "pending" ? (
                      <div className="row-actions">
                        {rejectId === item.id ? (
                          <div className="reject-editor">
                            <FormField as="textarea" label="Reason for rejection" name={`reason-${item.id}`} rows={2} maxLength={1000} value={reason} onChange={(event) => setReason(event.target.value)} required minLength={3} />
                            <div><Button variant="danger" busy={workingId === item.id} onClick={() => reject(item)}>Confirm reject</Button><Button variant="ghost" onClick={() => { setRejectId(""); setReason(""); }}>Cancel</Button></div>
                          </div>
                        ) : (
                          <>
                            <Button className="action-icon-button" variant="icon" aria-label={`Approve ${item.member?.fullName || "registration"}`} busy={workingId === item.id} onClick={() => approve(item)}><Check size={16} /></Button>
                            <Button className="action-icon-button" variant="icon-danger" aria-label={`Reject ${item.member?.fullName || "registration"}`} disabled={Boolean(workingId)} onClick={() => { setRejectId(item.id); setActionError(""); }}><X size={16} /></Button>
                          </>
                        )}
                      </div>
                    ) : <span className="subtle-text">{item.decision?.reason || "—"}</span>}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </AsyncState>
    </div>
  );
}
