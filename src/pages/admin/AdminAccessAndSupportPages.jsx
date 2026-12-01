import { useCallback, useEffect, useState } from "react";
import { Alert, Button, Checkbox, FormControlLabel, MenuItem, Select, TextField } from "@mui/material";
import { Headphones, Shield, ShieldAlert, UserPlus } from "lucide-react";
import api from "../../services/api";
import { useAuthStore } from "../../store/useAuthStore";
import { formatDateTime } from "../../utils/formatters";

export function AdminAccessPage() {
  const userRoles = useAuthStore((s) => s.user?.roles || []);
  const isSuperAdmin = userRoles.includes("super_admin");
  const [data, setData] = useState({ roles: [], permissions: [], staff: [] });
  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [password, setPassword] = useState("");
  const [roleSlug, setRoleSlug] = useState("order_manager");
  const [msg, setMsg] = useState("");
  const [err, setErr] = useState("");

  const loadStaff = useCallback(() => {
    api
      .get("/admin/staff")
      .then((res) => setData(res.data?.data || { roles: [], permissions: [], staff: [] }))
      .catch((e) => setErr(e.response?.data?.message || "Staff management requires settings.manage permission."));
  }, []);

  useEffect(() => {
    loadStaff();
  }, [loadStaff]);

  const onCreateStaff = async (e) => {
    e.preventDefault();
    setMsg("");
    setErr("");
    try {
      await api.post("/admin/staff", {
        full_name: fullName,
        email,
        phone,
        password,
        role_slug: roleSlug,
      });
      setMsg(`Added staff member ${fullName} (${roleSlug}).`);
      setFullName("");
      setEmail("");
      setPhone("");
      setPassword("");
      loadStaff();
    } catch (e2) {
      setErr(e2.response?.data?.message || "Unable to create staff user.");
    }
  };

  const staffRoles = (data.roles || []).filter(
    (r) => !["customer", "delivery_partner"].includes(r.slug),
  );

  return (
    <div className="space-y-6">
      <div>
        <h1 className="flex items-center gap-2 font-serif text-2xl font-bold text-[#3D1023]">
          <Shield className="h-6 w-6 text-[#641B32]" /> Staff Access, Roles &amp; Permissions Matrix
        </h1>
        <p className="text-xs text-[#641B32]/80">
          Onboard team accounts and inspect RBAC permission privileges per operational role.
        </p>
      </div>

      {msg && <Alert severity="success">{msg}</Alert>}
      {err && <Alert severity="error">{err}</Alert>}

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        {isSuperAdmin ? (
          <div className="rounded-2xl border border-[#C39A52]/60 bg-white p-6 shadow-sm lg:col-span-5">
            <span className="inline-flex items-center gap-1 rounded-full bg-[#3D1023] px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-widest text-[#C39A52]">
              <ShieldAlert className="h-3 w-3" /> Super Admin Exclusive
            </span>
            <h2 className="mt-2 flex items-center gap-2 text-base font-bold text-[#3D1023]">
              <UserPlus className="h-4 w-4 text-[#641B32]" /> Add Role / Staff Member
            </h2>
            <form onSubmit={onCreateStaff} className="mt-4 flex flex-col gap-3">
              <TextField size="small" label="Full Name" value={fullName} onChange={(e) => setFullName(e.target.value)} required />
              <TextField size="small" type="email" label="Staff Email" value={email} onChange={(e) => setEmail(e.target.value)} required />
              <TextField size="small" label="Mobile Number" value={phone} onChange={(e) => setPhone(e.target.value)} required />
              <TextField size="small" type="password" label="Temporary Password (min 8 chars)" value={password} onChange={(e) => setPassword(e.target.value)} required />
              <TextField select size="small" label="Assign Role" value={roleSlug} onChange={(e) => setRoleSlug(e.target.value)}>
                {staffRoles.map((r) => (
                  <MenuItem key={r.slug} value={r.slug}>
                    {r.name}
                  </MenuItem>
                ))}
              </TextField>
              <Button type="submit" variant="contained" color="primary">
                Create Staff Account
              </Button>
            </form>
          </div>
        ) : (
          <div className="rounded-2xl border border-[#D9A0A9]/40 bg-white p-6 text-xs text-[#641B32]/85 lg:col-span-5">
            Only Super Admin can create and assign new staff roles.
          </div>
        )}

        <div className="rounded-2xl border border-[#D9A0A9]/40 bg-white p-6 shadow-sm lg:col-span-7">
          <h2 className="mb-3 text-base font-bold text-[#3D1023]">
            Active Staff Roster ({data.staff?.length || 0})
          </h2>
          <div className="divide-y divide-[#F5E7E8] text-xs">
            {(data.staff || []).map((st) => (
              <div key={st.id} className="flex flex-wrap items-center justify-between gap-2 py-3">
                <div>
                  <p className="font-bold text-[#3D1023]">{st.full_name}</p>
                  <p className="text-[#641B32]/80">{st.email} &bull; {st.phone || "No phone"}</p>
                </div>
                <span className="rounded-full bg-[#F5E7E8] px-3 py-1 font-semibold capitalize text-[#641B32]">
                  {(st.roles || []).map((r) => r.name).join(", ")}
                </span>
              </div>
            ))}
          </div>
        </div>
      </div>

      <div className="rounded-2xl border border-[#D9A0A9]/40 bg-white p-6 shadow-sm">
        <h2 className="mb-4 text-base font-bold text-[#3D1023]">RBAC Role Permission Matrix</h2>
        <div className="grid grid-cols-1 gap-3 md:grid-cols-2 lg:grid-cols-3 text-xs">
          {staffRoles.map((role) => (
            <div key={role.id} className="rounded-xl border border-[#F5E7E8] bg-[#FFF9F2] p-4">
              <p className="font-bold text-[#641B32]">{role.name}</p>
              <p className="mt-1 text-[11px] text-[#A83F5E]">Slug: {role.slug}</p>
              <div className="mt-2 flex flex-wrap gap-1">
                {(role.permissions || []).map((p) => (
                  <span key={p.id} className="rounded bg-white px-2 py-0.5 text-[10px] font-medium text-[#3D1023]">
                    {p.slug}
                  </span>
                ))}
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

export function AdminSupportPage() {
  const [tickets, setTickets] = useState([]);
  const [statusFilter, setStatusFilter] = useState("all");
  const [replyText, setReplyText] = useState({});
  const [internalFlag, setInternalFlag] = useState({});
  const [msg, setMsg] = useState("");

  const load = useCallback(() => {
    api.get("/support").then((res) => setTickets(res.data?.data || [])).catch(() => {});
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const sendReply = async (ticketId, nextStatus) => {
    const text = (replyText[ticketId] || "").trim();
    if (!text) return;
    await api.post(`/support/${ticketId}/messages`, {
      message: text,
      status: nextStatus || "in_progress",
      is_internal: Boolean(internalFlag[ticketId]),
    });
    setReplyText((prev) => ({ ...prev, [ticketId]: "" }));
    setMsg(`Updated ticket #${ticketId}.`);
    load();
  };

  const visible = statusFilter === "all" ? tickets : tickets.filter((t) => t.status === statusFilter);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="flex items-center gap-2 font-serif text-2xl font-bold text-[#3D1023]">
          <Headphones className="h-6 w-6 text-[#641B32]" /> Customer Support Desk
        </h1>
        <Select size="small" value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)} className="bg-white text-xs">
          <MenuItem value="all">All Statuses</MenuItem>
          <MenuItem value="open">Open</MenuItem>
          <MenuItem value="in_progress">In Progress</MenuItem>
          <MenuItem value="resolved">Resolved</MenuItem>
          <MenuItem value="closed">Closed</MenuItem>
        </Select>
      </div>

      {msg && <Alert severity="success">{msg}</Alert>}

      <div className="space-y-4">
        {visible.length === 0 ? (
          <div className="rounded-2xl border border-[#D9A0A9]/40 bg-white p-8 text-center text-xs text-[#641B32]/80">
            No support tickets match this filter.
          </div>
        ) : (
          visible.map((t) => (
            <div key={t.id} className="space-y-3 rounded-2xl border border-[#D9A0A9]/40 bg-white p-5 text-xs shadow-sm">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <span className="font-bold text-[#641B32]">
                    {t.ticket_number} &bull; {t.subject}
                  </span>
                  <p className="text-[#641B32]/80">
                    Client: {t.customer?.full_name} ({t.customer?.email}) &bull; Priority: <strong className="uppercase">{t.priority}</strong>
                  </p>
                </div>
                <span className="rounded-full bg-[#F5E7E8] px-3 py-1 font-semibold capitalize text-[#641B32]">
                  {t.status.replace(/_/g, " ")}
                </span>
              </div>

              <div className="space-y-1.5">
                {(t.messages || []).map((m) => (
                  <div
                    key={m.id}
                    className={`rounded-xl p-2.5 ${m.is_internal ? "border border-amber-300 bg-amber-50" : "bg-[#FFF9F2]"}`}
                  >
                    <div className="flex justify-between">
                      <strong>
                        {m.sender?.full_name || "User"} {m.is_internal ? "(Internal Staff Note)" : ""}
                      </strong>
                      <span className="text-[10px] text-[#641B32]/70">{formatDateTime(m.created_at)}</span>
                    </div>
                    <p className="mt-1">{m.message}</p>
                  </div>
                ))}
              </div>

              <div className="flex flex-wrap items-center gap-2 pt-2">
                <TextField
                  size="small"
                  fullWidth
                  placeholder="Write staff response or internal note..."
                  value={replyText[t.id] || ""}
                  onChange={(e) => setReplyText((prev) => ({ ...prev, [t.id]: e.target.value }))}
                />
                <FormControlLabel
                  control={
                    <Checkbox
                      size="small"
                      checked={Boolean(internalFlag[t.id])}
                      onChange={(e) => setInternalFlag((prev) => ({ ...prev, [t.id]: e.target.checked }))}
                    />
                  }
                  label={<span className="text-xs">Internal Note</span>}
                />
                <Button size="small" variant="contained" color="primary" onClick={() => sendReply(t.id, "in_progress")}>
                  Send Reply
                </Button>
                <Button size="small" variant="outlined" color="success" onClick={() => sendReply(t.id, "resolved")}>
                  Reply &amp; Resolve
                </Button>
              </div>
            </div>
          ))
        )}
      </div>
    </div>
  );
}
