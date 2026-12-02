import { Archive, Pencil, Plus, X } from "lucide-react";
import { useState } from "react";
import { formatMoney, unwrapList } from "../../api/format.js";
import { getApiError } from "../../api/http.js";
import { adminApi } from "../../api/services.js";
import { AsyncState } from "../../components/ui/AsyncState.jsx";
import { Button } from "../../components/ui/Button.jsx";
import { Card } from "../../components/ui/Card.jsx";
import { FormField } from "../../components/ui/FormField.jsx";
import { PageHeading } from "../../components/ui/PageHeading.jsx";
import { StatusBadge } from "../../components/ui/StatusBadge.jsx";
import { useResource } from "../../hooks/useResource.js";

const emptyPlan = { name: "", description: "", durationDays: "", priceRupees: "", isPublished: true };

export function AdminPlansPage() {
  const resource = useResource(() => adminApi.plans({ page: 1, limit: 50, sort: "name:asc" }), []);
  const plans = unwrapList(resource.data);
  const [values, setValues] = useState(emptyPlan);
  const [editingId, setEditingId] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  function update(event) {
    const { name, value, checked, type } = event.target;
    setValues((current) => ({ ...current, [name]: type === "checkbox" ? checked : value }));
  }

  function startEdit(plan) {
    setEditingId(plan.id);
    setValues({
      name: plan.name,
      description: plan.description || "",
      durationDays: String(plan.durationDays),
      priceRupees: (plan.pricePaise / 100).toFixed(2),
      isPublished: plan.isPublished,
    });
    setError("");
    setNotice("");
  }

  function cancelEdit() {
    setEditingId("");
    setValues(emptyPlan);
  }

  async function submit(event) {
    event.preventDefault();
    setError("");
    setNotice("");
    if (!/^\d+(\.\d{1,2})?$/.test(values.priceRupees)) {
      setError("Enter a plan price with no more than two decimal places.");
      return;
    }
    const pricePaise = Math.round(Number(values.priceRupees) * 100);
    const durationDays = Number(values.durationDays);
    if (!Number.isSafeInteger(pricePaise) || pricePaise < 0 || !Number.isSafeInteger(durationDays) || durationDays < 1) {
      setError("Price must be a non-negative INR amount, and duration must be a positive whole number of days.");
      return;
    }
    const body = {
      name: values.name.trim(),
      description: values.description.trim(),
      durationDays,
      pricePaise,
      ...(editingId ? { isPublished: values.isPublished } : { currency: "INR", isPublished: values.isPublished }),
    };
    setBusy(true);
    try {
      if (editingId) {
        await adminApi.updatePlan(editingId, body);
        setNotice("Plan updated. Existing membership price snapshots are unchanged.");
      } else {
        await adminApi.createPlan(body);
        setNotice("Membership plan created.");
      }
      cancelEdit();
      await resource.reload();
    } catch (requestError) {
      setError(getApiError(requestError).message);
    } finally {
      setBusy(false);
    }
  }

  async function archive(plan) {
    if (!window.confirm(`Archive “${plan.name}”? Existing memberships will keep their saved plan snapshot.`)) return;
    setBusy(true);
    setError("");
    setNotice("");
    try {
      await adminApi.archivePlan(plan.id);
      setNotice("Plan archived and removed from public selection.");
      await resource.reload();
    } catch (requestError) {
      setError(getApiError(requestError).message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <div>
      <PageHeading eyebrow="CATALOG" title="Membership plans" description="Manage published offers without changing historical membership snapshots." />
      {error && <div className="form-alert action-alert" role="alert">{error}</div>}
      {notice && <p className="success-message action-alert" role="status">{notice}</p>}
      <div className="plans-admin-grid">
        <Card className="plan-editor-card">
          <div className="card-overline"><span>{editingId ? "EDIT PLAN" : "NEW PLAN"}</span>{editingId ? <Pencil size={17} /> : <Plus size={17} />}</div>
          <form className="form-stack" onSubmit={submit}>
            <FormField label="Plan name" name="name" value={values.name} onChange={update} required minLength={2} maxLength={100} />
            <FormField as="textarea" label="Description" name="description" rows={3} value={values.description} onChange={update} maxLength={1000} />
            <div className="form-grid">
              <FormField label="Duration (days)" name="durationDays" type="number" min="1" step="1" value={values.durationDays} onChange={update} required />
              <FormField label="Price (INR)" name="priceRupees" type="number" min="0" step="0.01" value={values.priceRupees} onChange={update} required />
            </div>
            <label className="checkbox-row"><input type="checkbox" name="isPublished" checked={values.isPublished} onChange={update} /><span>Published and available for registration</span></label>
            <div className="row-actions">
              <Button type="submit" busy={busy}>{editingId ? "Save changes" : "Create plan"}</Button>
              {editingId && <Button type="button" variant="ghost" onClick={cancelEdit}><X size={15} /> Cancel</Button>}
            </div>
          </form>
        </Card>
        <section>
          <AsyncState loading={resource.loading} error={resource.error} empty={!resource.loading && !resource.error && plans.length === 0} onRetry={resource.reload} emptyText="No membership plans have been created.">
            <div className="plan-admin-list">
              {plans.map((plan) => (
                <Card className="plan-admin-row" key={plan.id}>
                  <div className="plan-admin-main">
                    <div className="record-title-row"><h2>{plan.name}</h2><StatusBadge status={plan.isArchived ? "archived" : plan.isPublished ? "published" : "unpublished"} /></div>
                    <p>{plan.durationDays} days · {formatMoney(plan.pricePaise, plan.currency)}</p>
                    <small>{plan.description || "No description"}</small>
                  </div>
                  <div className="plan-admin-actions">
                    {!plan.isArchived && <Button variant="icon" aria-label={`Edit ${plan.name}`} disabled={busy} onClick={() => startEdit(plan)}><Pencil size={15} /></Button>}
                    {!plan.isArchived && <Button variant="icon-danger" aria-label={`Archive ${plan.name}`} disabled={busy} onClick={() => archive(plan)}><Archive size={15} /></Button>}
                  </div>
                </Card>
              ))}
            </div>
          </AsyncState>
        </section>
      </div>
    </div>
  );
}
