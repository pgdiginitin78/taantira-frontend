import { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import {
  ChevronDown,
  ChevronUp,
  Headphones,
  HelpCircle,
  Search,
  ShieldCheck,
  Truck,
} from "lucide-react";
import api from "../services/api";
import { formatINR } from "../utils/formatters";

const FAQ_TOPICS = [
  {
    id: "delivery",
    topic: "Delivery & OTP Handover",
    question: "How does Taantira Own Partner Delivery with OTP work?",
    answer:
      "Serviceable metro PIN codes receive insured doorstep delivery from verified Taantira partners with live map tracking and a 6-digit authenticated Delivery OTP displayed inside your Order Details page.",
  },
  {
    id: "upi",
    topic: "Payments & Manual UPI",
    question: "How long does Manual UPI UTR verification take?",
    answer:
      "Submit your 12-digit UTR reference during checkout or later from your Order Details page. Our finance team reconciles payments against bank settlement and updates payment status to Paid.",
  },
  {
    id: "tailoring",
    topic: "Blouse Tailoring & Extras",
    question: "Can custom-tailored sarees or stitched blouses be returned?",
    answer:
      "Uncustomized handloom sarees qualify for 7-day easy returns. Sarees with custom stitched blouses, fall/pico modifications, or bespoke measurements are eligible for alteration support unless damaged.",
  },
  {
    id: "courier",
    topic: "Pan-India Courier",
    question: "How do I track third-party courier orders?",
    answer:
      "Open My Orders -> Order Details -> Courier Tracking to copy your AWB number, view warehouse/transit milestones, and launch the courier tracking URL.",
  },
  {
    id: "returns",
    topic: "Returns & Exchanges",
    question: "How do I initiate a return or size exchange?",
    answer:
      "Once your order status is Delivered, open the order page and click Request Return / Exchange to pick the item(s), reason, and preferred resolution.",
  },
  {
    id: "authenticity",
    topic: "Handloom Authenticity",
    question:
      "Are Taantira Banarasi, Kanjivaram, and Paithani weaves silk-certified?",
    answer:
      "Every curated silk weave undergoes loom provenance verification, zari inspection, and 5-angle studio quality documentation prior to dispatch.",
  },
];

export default function HelpCenterPage() {
  const [query, setQuery] = useState("");
  const [activeTopic, setActiveTopic] = useState("all");
  const [openIdx, setOpenIdx] = useState(0);
  const [config, setConfig] = useState(null);

  useEffect(() => {
    api
      .get("/checkout/config")
      .then((res) => setConfig(res.data?.data || null))
      .catch(() => {});
  }, []);

  const filteredFaqs = useMemo(() => {
    const q = query.trim().toLowerCase();
    return FAQ_TOPICS.filter((item) => {
      if (activeTopic !== "all" && item.id !== activeTopic) return false;
      if (!q) return true;
      return (
        item.question.toLowerCase().includes(q) ||
        item.answer.toLowerCase().includes(q) ||
        item.topic.toLowerCase().includes(q)
      );
    });
  }, [query, activeTopic]);

  return (
    <div className="mx-auto max-w-5xl space-y-8 px-4 py-10 sm:px-6">
      <div className="rounded-3xl bg-[#3D1023] p-8 text-[#FFF9F2] shadow-md">
        <p className="text-xs font-semibold uppercase tracking-[0.22em] text-[#C39A52]">
          Taantira Concierge
        </p>
        <h1 className="mt-2 font-serif text-3xl font-bold sm:text-4xl">
          How can we assist you?
        </h1>
        <p className="mt-2 text-xs text-[#F5E7E8]/85 sm:text-sm">
          Complimentary shipping above{" "}
          <strong>{formatINR(config?.free_shipping_threshold ?? 2999)}</strong>{" "}
          &bull; Verified UPI VPA:{" "}
          <strong>{config?.upi_vpa || "taantira.@upi"}</strong>
        </p>

        <div className="relative mt-5 max-w-xl">
          <Search className="pointer-events-none absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-[#641B32]" />
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search shipping, OTP, UPI UTR, tailoring, returns..."
            className="w-full rounded-full bg-[#FFF9F2] py-2.5 pl-11 pr-4 text-sm text-[#3D1023] focus:outline-none"
          />
        </div>
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <Link
          to="/account/orders"
          className="rounded-2xl border border-[#D9A0A9]/45 bg-white p-5 shadow-xs transition hover:border-[#641B32]"
        >
          <Truck className="h-5 w-5 text-[#641B32]" />
          <h2 className="mt-2 text-sm font-bold text-[#3D1023]">
            Track Active Order
          </h2>
          <p className="mt-1 text-xs text-[#641B32]/80">
            View live map tracking, courier AWB, and your delivery OTP.
          </p>
        </Link>
        <Link
          to="/account/support"
          className="rounded-2xl border border-[#D9A0A9]/45 bg-white p-5 shadow-xs transition hover:border-[#641B32]"
        >
          <Headphones className="h-5 w-5 text-[#641B32]" />
          <h2 className="mt-2 text-sm font-bold text-[#3D1023]">
            Open Support Ticket
          </h2>
          <p className="mt-1 text-xs text-[#641B32]/80">
            Message our weave care and finance reconciliation team directly.
          </p>
        </Link>
        <Link
          to="/policies/returns"
          className="rounded-2xl border border-[#D9A0A9]/45 bg-white p-5 shadow-xs transition hover:border-[#641B32]"
        >
          <ShieldCheck className="h-5 w-5 text-[#641B32]" />
          <h2 className="mt-2 text-sm font-bold text-[#3D1023]">
            Store Policies
          </h2>
          <p className="mt-1 text-xs text-[#641B32]/80">
            Read return eligibility, shipping SLA, and privacy guidelines.
          </p>
        </Link>
      </div>

      <div className="flex flex-wrap gap-2">
        <button
          type="button"
          onClick={() => setActiveTopic("all")}
          className={`cursor-pointer rounded-full px-3.5 py-1.5 text-xs font-semibold ${
            activeTopic === "all"
              ? "bg-[#641B32] text-[#FFF9F2]"
              : "border border-[#D9A0A9]/60 bg-white text-[#641B32]"
          }`}
        >
          All Topics
        </button>
        {FAQ_TOPICS.map((item) => (
          <button
            key={item.id}
            type="button"
            onClick={() => setActiveTopic(item.id)}
            className={`cursor-pointer rounded-full px-3.5 py-1.5 text-xs font-semibold ${
              activeTopic === item.id
                ? "bg-[#641B32] text-[#FFF9F2]"
                : "border border-[#D9A0A9]/60 bg-white text-[#641B32]"
            }`}
          >
            {item.topic}
          </button>
        ))}
      </div>

      <div className="space-y-3">
        {filteredFaqs.length === 0 ? (
          <div className="rounded-2xl border border-[#D9A0A9]/40 bg-white p-8 text-center text-xs text-[#641B32]">
            <HelpCircle className="mx-auto h-7 w-7 text-[#D9A0A9]" />
            <p className="mt-2 font-semibold">No matching help topic found.</p>
            <Link
              to="/account/support"
              className="mt-3 inline-block font-bold text-[#641B32] underline"
            >
              Create a Concierge Support Ticket
            </Link>
          </div>
        ) : (
          filteredFaqs.map((faq, idx) => {
            const expanded = openIdx === idx;
            return (
              <div
                key={faq.id}
                className="overflow-hidden rounded-2xl border border-[#D9A0A9]/45 bg-white shadow-xs"
              >
                <button
                  type="button"
                  onClick={() => setOpenIdx(expanded ? -1 : idx)}
                  className="flex w-full cursor-pointer items-center justify-between gap-4 px-5 py-4 text-left"
                >
                  <div>
                    <span className="block text-[10px] font-bold uppercase tracking-wider text-[#A83F5E]">
                      {faq.topic}
                    </span>
                    <span className="text-sm font-bold text-[#3D1023]">
                      {faq.question}
                    </span>
                  </div>
                  {expanded ? (
                    <ChevronUp className="h-4 w-4 shrink-0 text-[#641B32]" />
                  ) : (
                    <ChevronDown className="h-4 w-4 shrink-0 text-[#641B32]" />
                  )}
                </button>
                {expanded && (
                  <div className="border-t border-[#F5E7E8] bg-[#FFF9F2] px-5 py-4 text-xs leading-relaxed text-[#3D1023]/90">
                    {faq.answer}
                  </div>
                )}
              </div>
            );
          })
        )}
      </div>
    </div>
  );
}
