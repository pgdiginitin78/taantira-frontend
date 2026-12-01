import { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { ArrowRight, RefreshCw, Sparkles, Tag } from "lucide-react";
import api from "../services/api";

export default function CollectionsIndexPage() {
  const [collections, setCollections] = useState([]);
  const [categories, setCategories] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [sortBy, setSortBy] = useState("featured");
  const [filterKind, setFilterKind] = useState("all");

  const loadData = async () => {
    setLoading(true);
    setError("");
    try {
      const [colRes, catRes] = await Promise.all([
        api.get("/collections"),
        api.get("/categories"),
      ]);
      setCollections((colRes.data?.data || []).filter((c) => c.is_active !== false));
      setCategories((catRes.data?.data || []).filter((c) => !c.parent_id));
    } catch (err) {
      setError(
        err.response?.data?.message ||
          "Unable to load curated collections from database.",
      );
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    let active = true;
    Promise.all([api.get("/collections"), api.get("/categories")])
      .then(([colRes, catRes]) => {
        if (!active) return;
        setCollections((colRes.data?.data || []).filter((c) => c.is_active !== false));
        setCategories((catRes.data?.data || []).filter((c) => !c.parent_id));
        setError("");
      })
      .catch((err) => {
        if (active) {
          setError(
            err.response?.data?.message ||
              "Unable to load curated collections from database.",
          );
        }
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  const cards = useMemo(() => {
    const colCards = collections.map((c, idx) => ({
      key: `col-${c.id}`,
      type: "collection",
      name: c.name,
      slug: c.slug,
      subtitle: c.subtitle || "Curated Seasonal Release",
      description: c.description || "Handloom weaves selected by Taantira curators.",
      image_url: c.banner_image_url || categories[idx % Math.max(1, categories.length)]?.image_url || null,
      sort_order: Number(c.sort_order ?? idx),
      item_count: null,
    }));

    const catCards = categories.map((c, idx) => ({
      key: `cat-${c.id}`,
      type: "category",
      name: c.name,
      slug: c.slug,
      subtitle: `${c.children?.length || 0} Sub-weaves`,
      description:
        c.description || "Signature regional handloom weave house from Taantira.",
      image_url: c.image_url || null,
      sort_order: Number(c.sort_order ?? idx + 100),
      item_count: Number(c.product_count ?? 0),
    }));

    const combined =
      filterKind === "collections"
        ? colCards
        : filterKind === "houses"
        ? catCards
        : [...colCards, ...catCards];

    if (sortBy === "name_asc") {
      return [...combined].sort((a, b) => a.name.localeCompare(b.name));
    }
    if (sortBy === "pieces_desc") {
      return [...combined].sort(
        (a, b) => Number(b.item_count || 0) - Number(a.item_count || 0),
      );
    }
    return [...combined].sort((a, b) => a.sort_order - b.sort_order);
  }, [collections, categories, filterKind, sortBy]);

  const featuredBanner = collections[0] || null;

  return (
    <div className="mx-auto max-w-[1440px] space-y-10 px-4 py-8 sm:px-6">
      <div className="flex flex-wrap items-end justify-between gap-4 border-b border-[#D9A0A9]/35 pb-5">
        <div>
          <nav className="text-xs text-[#641B32]/75">
            <Link to="/" className="hover:underline">
              Home
            </Link>{" "}
            / <span className="font-semibold text-[#3D1023]">Collections</span>
          </nav>
          <h1 className="mt-2 font-serif text-3xl font-bold text-[#3D1023] sm:text-4xl">
            Curated Collections &amp; Weave Houses
          </h1>
          <p className="mt-1 max-w-2xl text-xs leading-relaxed text-[#641B32]/85 sm:text-sm">
            Explore limited handloom edits alongside Taantira&apos;s regional saree traditions and heritage jewellery capsules.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {[
            { id: "all", label: "All Edits" },
            { id: "collections", label: "Curated Edits" },
            { id: "houses", label: "Weave Houses" },
          ].map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setFilterKind(tab.id)}
              className={`cursor-pointer rounded-full px-4 py-1.5 text-xs font-semibold transition ${
                filterKind === tab.id
                  ? "bg-[#641B32] text-[#FFF9F2]"
                  : "border border-[#D9A0A9]/60 bg-white text-[#641B32] hover:bg-[#F5E7E8]"
              }`}
            >
              {tab.label}
            </button>
          ))}
          <select
            aria-label="Sort collections"
            value={sortBy}
            onChange={(e) => setSortBy(e.target.value)}
            className="rounded-full border border-[#D9A0A9]/60 bg-white px-3.5 py-1.5 text-xs font-medium text-[#3D1023] focus:border-[#641B32] focus:outline-none"
          >
            <option value="featured">Curated Order</option>
            <option value="name_asc">Name: A to Z</option>
            <option value="pieces_desc">Most Pieces</option>
          </select>
        </div>
      </div>

      {featuredBanner && (
        <section className="relative overflow-hidden rounded-3xl border border-[#C39A52]/50 bg-[#3D1023] text-[#FFF9F2] shadow-md">
          {featuredBanner.banner_image_url && (
            <img
              src={featuredBanner.banner_image_url}
              alt={featuredBanner.name}
              className="absolute inset-0 h-full w-full object-cover opacity-35"
            />
          )}
          <div className="relative z-10 flex flex-col justify-between gap-6 p-7 sm:flex-row sm:items-center sm:p-10">
            <div className="max-w-xl space-y-2">
              <span className="inline-flex items-center gap-1.5 rounded-full bg-[#C39A52] px-3 py-1 text-[10px] font-bold uppercase tracking-widest text-[#3D1023]">
                <Sparkles className="h-3.5 w-3.5" /> Featured Capsule
              </span>
              <h2 className="font-serif text-2xl font-bold sm:text-3xl">
                {featuredBanner.name}
              </h2>
              <p className="text-xs leading-relaxed text-[#F5E7E8]/90 sm:text-sm">
                {featuredBanner.description || featuredBanner.subtitle}
              </p>
            </div>
            <Link
              to={`/collections/${featuredBanner.slug}`}
              className="inline-flex shrink-0 items-center gap-2 rounded-full bg-[#FFF9F2] px-6 py-3 text-xs font-bold uppercase tracking-wider text-[#641B32] transition hover:bg-[#F5E7E8]"
            >
              Explore Capsule <ArrowRight className="h-4 w-4" />
            </Link>
          </div>
        </section>
      )}

      {error && (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[#D9A0A9] bg-white p-5 text-xs text-[#641B32]">
          <span>{error}</span>
          <button
            type="button"
            onClick={loadData}
            className="inline-flex cursor-pointer items-center gap-1.5 rounded-full bg-[#641B32] px-4 py-1.5 font-semibold text-[#FFF9F2]"
          >
            <RefreshCw className="h-3.5 w-3.5" /> Retry
          </button>
        </div>
      )}

      {loading ? (
        <div className="grid grid-cols-2 gap-4 md:grid-cols-3 lg:grid-cols-4">
          {Array.from({ length: 8 }).map((_, idx) => (
            <div
              key={idx}
              className="aspect-[3/4] animate-pulse rounded-2xl bg-[#F5E7E8]"
            />
          ))}
        </div>
      ) : cards.length === 0 ? (
        <div className="rounded-3xl border border-[#D9A0A9]/40 bg-white p-12 text-center">
          <Tag className="mx-auto h-8 w-8 text-[#D9A0A9]" />
          <p className="mt-3 text-sm font-semibold text-[#3D1023]">
            No published collections match this filter.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-2 gap-4 sm:gap-6 md:grid-cols-3 lg:grid-cols-4">
          {cards.map((card) => (
            <Link
              key={card.key}
              to={`/collections/${card.slug}`}
              className="group flex flex-col overflow-hidden rounded-2xl border border-[#D9A0A9]/40 bg-white shadow-sm transition hover:-translate-y-1 hover:shadow-md"
            >
              <div className="relative aspect-[4/3] w-full overflow-hidden bg-[#F5E7E8]">
                {card.image_url ? (
                  <img
                    src={card.image_url}
                    alt={card.name}
                    loading="lazy"
                    className="h-full w-full object-cover object-top transition duration-500 group-hover:scale-105"
                  />
                ) : (
                  <div className="flex h-full items-center justify-center bg-gradient-to-br from-[#641B32] to-[#3D1023] p-4 text-center font-serif text-lg font-bold text-[#FFF9F2]">
                    {card.name}
                  </div>
                )}
                <span className="absolute left-3 top-3 rounded-full bg-white/95 px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wider text-[#641B32] shadow-xs">
                  {card.type === "collection" ? "Edit" : "House"}
                </span>
              </div>
              <div className="flex flex-1 flex-col justify-between p-4">
                <div>
                  <p className="text-[10px] font-semibold uppercase tracking-wider text-[#A83F5E]">
                    {card.subtitle}
                  </p>
                  <h3 className="mt-1 font-serif text-base font-bold text-[#3D1023] group-hover:text-[#641B32]">
                    {card.name}
                  </h3>
                  <p className="mt-1 line-clamp-2 text-xs text-[#641B32]/80">
                    {card.description}
                  </p>
                </div>
                <div className="mt-3 flex items-center justify-between border-t border-[#F5E7E8] pt-2.5 text-xs font-semibold text-[#641B32]">
                  <span>
                    {card.item_count !== null
                      ? `${card.item_count} Pieces`
                      : "View Edit"}
                  </span>
                  <ArrowRight className="h-3.5 w-3.5 transition group-hover:translate-x-1" />
                </div>
              </div>
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}
