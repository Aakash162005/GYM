import { Search, UsersRound } from "lucide-react";
import { useState } from "react";
import { unwrapList } from "../../api/format.js";
import { adminApi } from "../../api/services.js";
import { AsyncState } from "../../components/ui/AsyncState.jsx";
import { PageHeading } from "../../components/ui/PageHeading.jsx";
import { StatusBadge } from "../../components/ui/StatusBadge.jsx";
import { useResource } from "../../hooks/useResource.js";

export function AdminMembersPage() {
  const [input, setInput] = useState("");
  const [query, setQuery] = useState("");
  const resource = useResource(
    () => adminApi.members({ q: query || undefined, page: 1, limit: 50, sort: "fullName:asc" }),
    [query],
  );
  const members = unwrapList(resource.data);
  return (
    <div>
      <PageHeading eyebrow="OPERATIONS" title="Members" description="Search the member directory and view account status." />
      <form className="search-form directory-search" onSubmit={(event) => { event.preventDefault(); setQuery(input.trim()); }}>
        <Search size={17} aria-hidden="true" />
        <input aria-label="Search members" placeholder="Search name, member number, email or phone" value={input} onChange={(event) => setInput(event.target.value)} />
        <button type="submit">Search</button>
      </form>
      <AsyncState
        loading={resource.loading}
        error={resource.error}
        empty={!resource.loading && !resource.error && members.length === 0}
        onRetry={resource.reload}
        emptyText="No members found. Try a different search."
      >
        <div className="table-scroll">
          <table className="data-table">
            <thead><tr><th>Member</th><th>Member number</th><th>Account</th><th>Joined</th></tr></thead>
            <tbody>
              {members.map((member) => (
                <tr key={member.id}>
                  <td><span className="member-name-cell"><span className="avatar avatar-small">{(member.fullName || "M").slice(0, 1).toUpperCase()}</span><span><span className="table-primary">{member.fullName}</span><small>{member.email || member.phoneE164 || "—"}</small></span></span></td>
                  <td>{member.memberNumber || "—"}</td>
                  <td><StatusBadge status={member.status} /></td>
                  <td>{member.joinedAt ? new Date(member.joinedAt).toLocaleDateString("en-IN") : "—"}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </AsyncState>
      <div className="directory-note"><UsersRound size={16} /> Member changes and sensitive account data are restricted to authorized staff APIs.</div>
    </div>
  );
}
