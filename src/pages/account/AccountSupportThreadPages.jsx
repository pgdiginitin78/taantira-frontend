import { useCallback, useEffect, useMemo, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { useForm, Controller } from "react-hook-form";
import { yupResolver } from "@hookform/resolvers/yup";
import { Alert, Button, MenuItem, TextField } from "@mui/material";
import { ArrowLeft, Headphones, MessageSquare, Send } from "lucide-react";
import api from "../../services/api";
import { formatDateTime } from "../../utils/formatters";
import { supportTicketValidationSchema } from "../../validations/schemas";

export function AccountSupportListPage() {
  const [tickets, setTickets] = useState([]);
  const [statusFilter, setStatusFilter] = useState("all");
  const [msg, setMsg] = useState("");
  const [err, setErr] = useState("");

  const {
    control,
    handleSubmit,
    reset,
    formState: { errors, isSubmitting },
  } = useForm({
    resolver: yupResolver(supportTicketValidationSchema),
    defaultValues: {
      subject: "",
      category: "order",
      priority: "medium",
      message: "",
    },
  });

  const loadTickets = useCallback(() => {
    api
      .get("/support")
      .then((res) => setTickets(res.data?.data || []))
      .catch(() => {});
  }, []);

  useEffect(() => {
    loadTickets();
  }, [loadTickets]);

  const filtered = useMemo(() => {
    if (statusFilter === "all") return tickets;
    return tickets.filter((t) => t.status === statusFilter);
  }, [tickets, statusFilter]);

  const onCreate = async (values) => {
    setMsg("");
    setErr("");
    try {
      await api.post("/support", values);
      setMsg(
        "Support ticket opened. Click any ticket below to open its full conversation.",
      );
      reset();
      loadTickets();
    } catch (e) {
      setErr(e.response?.data?.message || "Unable to open support ticket.");
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="flex items-center gap-2 font-serif text-2xl font-bold text-[#3D1023]">
          <Headphones className="h-6 w-6 text-[#641B32]" /> Concierge Support
          Tickets
        </h1>
        <div className="flex flex-wrap gap-1.5">
          {["all", "open", "in_progress", "resolved"].map((st) => (
            <button
              key={st}
              type="button"
              onClick={() => setStatusFilter(st)}
              className={`cursor-pointer rounded-full px-3 py-1 text-xs font-semibold capitalize ${
                statusFilter === st
                  ? "bg-[#641B32] text-[#FFF9F2]"
                  : "border border-[#D9A0A9]/60 bg-white text-[#641B32]"
              }`}
            >
              {st.replace(/_/g, " ")}
            </button>
          ))}
        </div>
      </div>

      <div className="rounded-2xl border border-[#D9A0A9]/40 bg-white p-6 shadow-sm">
        <h2 className="text-base font-bold text-[#3D1023]">
          Start New Request
        </h2>
        {msg && (
          <Alert severity="success" className="mt-3">
            {msg}
          </Alert>
        )}
        {err && (
          <Alert severity="error" className="mt-3">
            {err}
          </Alert>
        )}
        <form
          onSubmit={handleSubmit(onCreate)}
          className="mt-4 flex flex-col gap-3"
        >
          <Controller
            name="subject"
            control={control}
            render={({ field }) => (
              <TextField
                {...field}
                size="small"
                fullWidth
                label="Subject"
                error={Boolean(errors.subject)}
                helperText={errors.subject?.message}
              />
            )}
          />
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <Controller
              name="category"
              control={control}
              render={({ field }) => (
                <TextField {...field} select size="small" label="Category">
                  <MenuItem value="order">Order / Delivery</MenuItem>
                  <MenuItem value="payment">Manual UPI / Refund</MenuItem>
                  <MenuItem value="sizing">Tailoring &amp; Sizing</MenuItem>
                  <MenuItem value="general">General Inquiry</MenuItem>
                </TextField>
              )}
            />
            <Controller
              name="priority"
              control={control}
              render={({ field }) => (
                <TextField {...field} select size="small" label="Priority">
                  <MenuItem value="low">Low</MenuItem>
                  <MenuItem value="medium">Medium</MenuItem>
                  <MenuItem value="high">High</MenuItem>
                </TextField>
              )}
            />
          </div>
          <Controller
            name="message"
            control={control}
            render={({ field }) => (
              <TextField
                {...field}
                size="small"
                fullWidth
                multiline
                rows={3}
                label="Message"
                error={Boolean(errors.message)}
                helperText={errors.message?.message}
              />
            )}
          />
          <Button
            type="submit"
            variant="contained"
            color="primary"
            disabled={isSubmitting}
          >
            Submit Request
          </Button>
        </form>
      </div>

      <div className="space-y-3">
        {filtered.length === 0 ? (
          <div className="rounded-2xl border border-[#D9A0A9]/40 bg-white p-8 text-center text-xs text-[#641B32]/80">
            No support tickets match this filter.
          </div>
        ) : (
          filtered.map((t) => (
            <Link
              key={t.id}
              to={`/account/support/${t.id}`}
              className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[#D9A0A9]/40 bg-white p-5 text-xs shadow-xs transition hover:border-[#641B32]"
            >
              <div>
                <p className="text-sm font-bold text-[#641B32]">
                  {t.ticket_number} &bull; {t.subject}
                </p>
                <p className="mt-1 text-[#641B32]/75">
                  Category: <span className="capitalize">{t.category}</span>{" "}
                  &bull; {(t.messages || []).length} messages &bull; Updated{" "}
                  {formatDateTime(t.updated_at || t.created_at)}
                </p>
              </div>
              <div className="flex items-center gap-2">
                <span className="rounded-full bg-[#F5E7E8] px-3 py-1 font-semibold capitalize text-[#641B32]">
                  {t.status.replace(/_/g, " ")}
                </span>
                <span className="font-bold text-[#A83F5E]">
                  Open Thread &rarr;
                </span>
              </div>
            </Link>
          ))
        )}
      </div>
    </div>
  );
}

export function AccountSupportThreadPage() {
  const { ticketId } = useParams();
  const [ticket, setTicket] = useState(null);
  const [replyText, setReplyText] = useState("");
  const [loading, setLoading] = useState(true);
  const [err, setErr] = useState("");
  const [sending, setSending] = useState(false);

  const loadTicket = useCallback(() => {
    api
      .get("/support")
      .then((res) => {
        const found = (res.data?.data || []).find(
          (t) => String(t.id) === String(ticketId),
        );
        setTicket(found || null);
        if (!found) setErr("Support ticket not found.");
      })
      .catch((e) =>
        setErr(e.response?.data?.message || "Unable to load ticket."),
      )
      .finally(() => setLoading(false));
  }, [ticketId]);

  useEffect(() => {
    loadTicket();
  }, [loadTicket]);

  const onSendReply = async (e) => {
    e.preventDefault();
    if (replyText.trim().length < 2) return;
    setSending(true);
    setErr("");
    try {
      await api.post(`/support/${ticketId}/messages`, {
        message: replyText.trim(),
      });
      setReplyText("");
      loadTicket();
    } catch (e2) {
      setErr(e2.response?.data?.message || "Unable to send reply.");
    } finally {
      setSending(false);
    }
  };

  if (loading)
    return (
      <div className="rounded-2xl bg-white p-6 text-sm text-[#641B32]">
        Loading conversation...
      </div>
    );
  if (!ticket)
    return <Alert severity="error">{err || "Ticket not found."}</Alert>;

  const visibleMessages = (ticket.messages || []).filter((m) => !m.is_internal);

  return (
    <div className="space-y-5">
      <Link
        to="/account/support"
        className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#641B32] hover:underline"
      >
        <ArrowLeft className="h-3.5 w-3.5" /> Back to Support Tickets
      </Link>

      <div className="rounded-2xl border border-[#D9A0A9]/40 bg-white p-6 shadow-sm">
        <div className="flex flex-wrap items-start justify-between gap-3 border-b border-[#F5E7E8] pb-4">
          <div>
            <p className="text-[11px] font-bold uppercase tracking-wider text-[#A83F5E]">
              {ticket.ticket_number} &bull; {ticket.category} &bull; Priority:{" "}
              {ticket.priority}
            </p>
            <h1 className="mt-1 font-serif text-2xl font-bold text-[#3D1023]">
              {ticket.subject}
            </h1>
            {ticket.order && (
              <Link
                to={`/account/orders/${ticket.order.id}`}
                className="mt-1 inline-block text-xs font-semibold text-[#641B32] underline"
              >
                Related Order: {ticket.order.order_number}
              </Link>
            )}
          </div>
          <span className="rounded-full bg-[#F5E7E8] px-3 py-1 text-xs font-semibold capitalize text-[#641B32]">
            {ticket.status.replace(/_/g, " ")}
          </span>
        </div>

        <div className="my-5 space-y-3">
          {visibleMessages.map((m) => (
            <div
              key={m.id}
              className="rounded-2xl border border-[#F5E7E8] bg-[#FFF9F2] p-4 text-xs"
            >
              <div className="flex items-center justify-between gap-2">
                <span className="inline-flex items-center gap-1.5 font-bold text-[#641B32]">
                  <MessageSquare className="h-3.5 w-3.5" />
                  {m.sender?.full_name || "Taantira User"}
                </span>
                <span className="text-[11px] text-[#641B32]/70">
                  {formatDateTime(m.created_at)}
                </span>
              </div>
              <p className="mt-2 leading-relaxed text-[#3D1023]">{m.message}</p>
            </div>
          ))}
        </div>

        {err && (
          <Alert severity="error" className="mb-3">
            {err}
          </Alert>
        )}

        <form
          onSubmit={onSendReply}
          className="flex flex-col gap-2 border-t border-[#F5E7E8] pt-4 sm:flex-row"
        >
          <TextField
            size="small"
            fullWidth
            value={replyText}
            onChange={(e) => setReplyText(e.target.value)}
            placeholder="Write a reply to Taantira care concierge..."
          />
          <Button
            type="submit"
            variant="contained"
            color="primary"
            disabled={sending}
            startIcon={<Send className="h-3.5 w-3.5" />}
          >
            {sending ? "Sending..." : "Send Reply"}
          </Button>
        </form>
      </div>
    </div>
  );
}
