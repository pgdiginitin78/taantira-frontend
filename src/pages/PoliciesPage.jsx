import { Link, useParams } from "react-router-dom";
import { Printer } from "lucide-react";

const POLICY_DOCS = {
  returns: {
    title: "Returns, Exchanges & Refund Policy",
    updated: "November 2026",
    sections: [
      {
        heading: "7-Day Inspection & Eligibility",
        body: "Uncustomized handloom sarees and heirloom jewellery with intact silk mark tags and original keepsake packaging are eligible for return or exchange within 7 calendar days of delivery.",
      },
      {
        heading: "Custom Tailoring & Fall/Pico",
        body: "Sarees altered with bespoke blouse stitching, custom measurements, or fall-and-pico finishing are excluded from standard returns unless received with a verified transit or weaving defect.",
      },
      {
        heading: "Refund Processing Timeline",
        body: "Once picked up and inspected by our  team, approved refunds for Manual UPI or COD orders are remitted via bank/UPI reference within 3–5 business days and logged in Payments & Refunds.",
      },
    ],
  },
  shipping: {
    title: "Shipping & Doorstep Delivery Policy",
    updated: "November 2026",
    sections: [
      {
        heading: "Taantira Own Fleet vs Insured Courier",
        body: "Metro zones with active Taantira partners receive tracked doorstep delivery secured by a 6-digit customer Delivery OTP. All other serviceable Indian PIN codes dispatch via insured partner couriers with AWB tracking.",
      },
      {
        heading: "Order Preparation Window",
        body: "Ready-to-ship weaves dispatch within 24–48 hours. Pieces selected with matching tailored blouses require 2–3 additional  finishing days.",
      },
      {
        heading: "Cash on Delivery & Prepaid",
        body: "PIN eligibility for COD and Direct UPI is checked automatically at checkout. Never hand over parcel OTP without verifying your order bag.",
      },
    ],
  },
  privacy: {
    title: "Privacy & Client Data Policy",
    updated: "November 2026",
    sections: [
      {
        heading: "Data Collected",
        body: "Taantira stores account contact details, saved delivery addresses, blouse fit preferences, and order histories strictly to fulfill purchases, delivery verification, and support requests.",
      },
      {
        heading: "Security & Authentication",
        body: "Passwords are hashed using bcryptjs, API access relies on short-lived JWT tokens with rotating refresh tokens, and uploaded product media stays isolated inside server-controlled endpoints.",
      },
    ],
  },
  terms: {
    title: "Terms of  Service",
    updated: "November 2026",
    sections: [
      {
        heading: "Handloom Artisanal Variance",
        body: "Authentic handwoven silks (Banarasi, Kanjivaram, Paithani, Jamdani) may show subtle artisanal slubs and natural zari patina, hallmarking genuine loom craft rather than defects.",
      },
      {
        heading: "Pricing & Manual UPI Verification",
        body: "Orders paid via Direct UPI remain in awaiting verification until reconciled by our finance team against the customer UTR number.",
      },
    ],
  },
};

export default function PoliciesPage() {
  const { slug = "returns" } = useParams();
  const doc = POLICY_DOCS[slug];

  return (
    <div className="mx-auto max-w-5xl px-4 py-10 sm:px-6">
      <div className="grid grid-cols-1 gap-8 lg:grid-cols-12">
        <aside className="rounded-2xl border border-[#D9A0A9]/45 bg-white p-5 lg:col-span-4 lg:self-start">
          <p className="text-xs font-bold uppercase tracking-wider text-[#A83F5E]">
            Taantira Policies
          </p>
          <nav className="mt-3 flex flex-col gap-1.5 text-xs">
            {Object.entries(POLICY_DOCS).map(([key, item]) => (
              <Link
                key={key}
                to={`/policies/${key}`}
                className={`rounded-xl px-3 py-2 font-semibold transition ${
                  slug === key
                    ? "bg-[#641B32] text-[#FFF9F2]"
                    : "text-[#3D1023] hover:bg-[#F5E7E8]"
                }`}
              >
                {item.title}
              </Link>
            ))}
          </nav>
          <Link
            to="/help"
            className="mt-4 block border-t border-[#F5E7E8] pt-3 text-xs font-semibold text-[#641B32] hover:underline"
          >
            Visit Help Center &amp; FAQs
          </Link>
        </aside>

        <article className="space-y-6 rounded-3xl border border-[#D9A0A9]/45 bg-white p-7 shadow-sm lg:col-span-8">
          {!doc ? (
            <div className="space-y-3 text-sm">
              <h1 className="font-serif text-2xl font-bold text-[#3D1023]">
                Policy Document Not Found
              </h1>
              <p className="text-xs text-[#641B32]/80">
                Choose one of Taantira&apos;s published policies from the index.
              </p>
              <Link
                to="/policies/returns"
                className="inline-block rounded-full bg-[#641B32] px-5 py-2 text-xs font-semibold text-[#FFF9F2]"
              >
                Read Returns Policy
              </Link>
            </div>
          ) : (
            <>
              <div className="flex flex-wrap items-start justify-between gap-3 border-b border-[#F5E7E8] pb-4">
                <div>
                  <p className="text-[11px] uppercase tracking-wider text-[#A83F5E]">
                    Last Updated: {doc.updated}
                  </p>
                  <h1 className="mt-1 font-serif text-2xl font-bold text-[#3D1023] sm:text-3xl">
                    {doc.title}
                  </h1>
                </div>
                <button
                  type="button"
                  onClick={() => window.print()}
                  className="inline-flex cursor-pointer items-center gap-1.5 rounded-full border border-[#D9A0A9] px-3.5 py-1.5 text-xs font-semibold text-[#641B32] hover:bg-[#F5E7E8]"
                >
                  <Printer className="h-3.5 w-3.5" /> Print
                </button>
              </div>

              <div className="space-y-5">
                {doc.sections.map((sec) => (
                  <section key={sec.heading} className="space-y-1.5">
                    <h2 className="font-serif text-lg font-bold text-[#641B32]">
                      {sec.heading}
                    </h2>
                    <p className="text-xs leading-relaxed text-[#3D1023]/90 sm:text-sm">
                      {sec.body}
                    </p>
                  </section>
                ))}
              </div>
            </>
          )}
        </article>
      </div>
    </div>
  );
}
