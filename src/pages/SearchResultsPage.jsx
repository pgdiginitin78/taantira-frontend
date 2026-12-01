import { useCallback, useEffect, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { Button, Drawer, Pagination } from "@mui/material";
import { Clock, Search, SlidersHorizontal, Sparkles, X } from "lucide-react";
import api from "../services/api";
import ProductCard from "../components/ProductCard";
import QuickViewModal from "../components/QuickViewModal";
import { useWishlistStore } from "../store/useWishlistStore";
import { useCartStore } from "../store/useCartStore";

const RECENT_KEY = "taantira_recent_searches";
const SUGGESTED_TERMS = [
  "Banarasi",
  "Kanjivaram",
  "Paithani",
  "Nauvari",
  "Organza",
  "Jamdani",
  "Pure Silk",
  "Jhumka",
];

const readRecentSearches = () => {
  try {
    const raw = localStorage.getItem(RECENT_KEY);
    const list = raw ? JSON.parse(raw) : [];
    return Array.isArray(list) ? list : [];
  } catch {
    return [];
  }
};

export default function SearchResultsPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const initialQuery = searchParams.get("q") || "";
  const activeFabric = searchParams.get("fabric") || "";
  const activeSort = searchParams.get("sort") || "newest";
  const page = Math.max(1, Number.parseInt(searchParams.get("page") || "1", 10) || 1);

  const [draftQuery, setDraftQuery] = useState(null);
  const queryInput = draftQuery !== null ? draftQuery : initialQuery;
  const [suggestions, setSuggestions] = useState({ products: [], categories: [] });
  const [recentSearches, setRecentSearches] = useState(readRecentSearches);
  const [products, setProducts] = useState([]);
  const [facets, setFacets] = useState({ categories: [], fabrics: [] });
  const [meta, setMeta] = useState({ total: 0, page: 1, totalPages: 1 });
  const [loadedKey, setLoadedKey] = useState("");
  const [quickViewProduct, setQuickViewProduct] = useState(null);
  const [mobileFilterOpen, setMobileFilterOpen] = useState(false);

  const requestKey = `${initialQuery}|${activeFabric}|${activeSort}|${page}`;
  const loading = loadedKey !== requestKey;
  const visibleSuggestions =
    queryInput.trim().length >= 2 ? suggestions : { products: [], categories: [] };

  const wishlistItems = useWishlistStore((s) => s.items);
  const toggleWishlist = useWishlistStore((s) => s.toggleWishlist);
  const addItem = useCartStore((s) => s.addItem);

  const wishlistedIds = new Set(
    wishlistItems.map((entry) => Number(entry.id || entry.product?.id)),
  );

  const recordSearch = useCallback((term) => {
    const clean = String(term || "").trim();
    if (!clean) return;
    setRecentSearches((prev) => {
      const next = [clean, ...prev.filter((t) => t.toLowerCase() !== clean.toLowerCase())].slice(0, 6);
      try {
        localStorage.setItem(RECENT_KEY, JSON.stringify(next));
      } catch {
        return next;
      }
      return next;
    });
  }, []);

  useEffect(() => {
    const trimmed = queryInput.trim();
    if (trimmed.length < 2) {
      return undefined;
    }
    const timer = setTimeout(() => {
      api
        .get("/products/search/suggestions", { params: { q: trimmed } })
        .then((res) =>
          setSuggestions(res.data?.data || { products: [], categories: [] }),
        )
        .catch(() => setSuggestions({ products: [], categories: [] }));
    }, 220);
    return () => clearTimeout(timer);
  }, [queryInput]);

  useEffect(() => {
    let active = true;
    api
      .get("/products", {
        params: {
          q: initialQuery || undefined,
          fabrics: activeFabric || undefined,
          sort: activeSort,
          page,
          limit: 20,
        },
      })
      .then((res) => {
        if (!active) return;
        const d = res.data?.data || {};
        setProducts(d.products || []);
        setFacets(d.facets || { categories: [], fabrics: [] });
        setMeta(res.data?.meta || { total: 0, page: 1, totalPages: 1 });
        setLoadedKey(requestKey);
      })
      .catch(() => {
        if (!active) return;
        setProducts([]);
        setLoadedKey(requestKey);
      });
    return () => {
      active = false;
    };
  }, [initialQuery, activeFabric, activeSort, page, requestKey]);

  const applyParams = (updates) => {
    if (updates.q !== undefined) {
      setDraftQuery(null);
      if (updates.q) recordSearch(updates.q);
    }
    const next = new URLSearchParams(searchParams);
    for (const [k, v] of Object.entries(updates)) {
      if (v) next.set(k, String(v));
      else next.delete(k);
    }
    if (updates.page === undefined) next.delete("page");
    setSearchParams(next, { replace: true });
  };

  const onSubmitSearch = (e) => {
    e.preventDefault();
    const term = queryInput.trim();
    applyParams({ q: term });
    setSuggestions({ products: [], categories: [] });
  };

  const handleQuickAdd = (product, chosenVariant = null) => {
    const variant = chosenVariant || product?.variants?.[0];
    if (!variant) return;
    return addItem({
      product_id: product.id,
      variant_id: variant.id,
      quantity: 1,
      productPreview: product,
    });
  };

  const filterPanel = (
    <div className="space-y-5">
      <div>
        <h3 className="text-xs font-bold uppercase tracking-wider text-[#641B32]">
          Fabric &amp; Weave
        </h3>
        <div className="mt-2.5 flex flex-wrap gap-1.5">
          <button
            type="button"
            onClick={() => applyParams({ fabric: "" })}
            className={`cursor-pointer rounded-full px-3 py-1 text-xs ${
              !activeFabric
                ? "bg-[#641B32] font-semibold text-[#FFF9F2]"
                : "border border-[#D9A0A9]/60 bg-white text-[#3D1023]"
            }`}
          >
            All Fabrics
          </button>
          {(facets.fabrics || []).map((f) => {
            const label = f.name || f;
            const selected = activeFabric === label;
            return (
              <button
                key={label}
                type="button"
                onClick={() => applyParams({ fabric: selected ? "" : label })}
                className={`cursor-pointer rounded-full px-3 py-1 text-xs ${
                  selected
                    ? "bg-[#641B32] font-semibold text-[#FFF9F2]"
                    : "border border-[#D9A0A9]/60 bg-white text-[#3D1023] hover:bg-[#F5E7E8]"
                }`}
              >
                {label}
              </button>
            );
          })}
        </div>
      </div>

      <div>
        <h3 className="text-xs font-bold uppercase tracking-wider text-[#641B32]">
          Popular Houses
        </h3>
        <div className="mt-2 flex flex-col gap-1.5 text-xs">
          {(facets.categories || []).map((c) => (
            <Link
              key={c.slug}
              to={`/collections/${c.slug}`}
              className="rounded-lg px-2 py-1 text-[#3D1023] hover:bg-[#F5E7E8] hover:text-[#641B32]"
            >
              {c.name} ({c.count ?? c.product_count ?? ""})
            </Link>
          ))}
        </div>
      </div>
    </div>
  );

  return (
    <div className="mx-auto max-w-[1440px] space-y-6 px-4 py-8 sm:px-6">
      <div className="rounded-3xl border border-[#D9A0A9]/45 bg-white p-6 shadow-sm">
        <p className="text-xs font-semibold uppercase tracking-[0.22em] text-[#A83F5E]">
          Catalogue Search
        </p>
        <h1 className="mt-1 font-serif text-2xl font-bold text-[#3D1023] sm:text-3xl">
          {initialQuery ? `Search Results for "${initialQuery}"` : "Search Sarees & Jewellery"}
        </h1>

        <div className="relative mt-4 max-w-2xl">
          <form onSubmit={onSubmitSearch} className="flex gap-2">
            <div className="relative flex-1">
              <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#641B32]/60" />
              <input
                type="search"
                value={queryInput}
                onChange={(e) => setDraftQuery(e.target.value)}
                placeholder="Search Banarasi, Paithani, Silk, Zari, Jhumka..."
                className="w-full rounded-full border border-[#D9A0A9] bg-[#FFF9F2] py-2.5 pl-10 pr-4 text-sm text-[#3D1023] focus:border-[#641B32] focus:outline-none"
              />
            </div>
            <Button type="submit" variant="contained" color="primary">
              Search
            </Button>
          </form>

          {(visibleSuggestions.products?.length > 0 || visibleSuggestions.categories?.length > 0) && (
            <div className="absolute left-0 right-0 top-full z-30 mt-2 rounded-2xl border border-[#D9A0A9]/50 bg-white p-2 shadow-lg">
              {(visibleSuggestions.categories || []).map((c) => (
                <Link
                  key={`cat-${c.id}`}
                  to={`/collections/${c.slug}`}
                  onClick={() => setSuggestions({ products: [], categories: [] })}
                  className="flex items-center justify-between rounded-xl px-3 py-2 text-xs hover:bg-[#F5E7E8]"
                >
                  <span className="font-semibold text-[#641B32]">{c.name}</span>
                  <span className="text-[10px] uppercase text-[#A83F5E]">Category</span>
                </Link>
              ))}
              {(visibleSuggestions.products || []).map((s) => (
                <Link
                  key={s.id}
                  to={`/products/${s.slug}`}
                  onClick={() => setSuggestions({ products: [], categories: [] })}
                  className="flex items-center justify-between rounded-xl px-3 py-2 text-xs hover:bg-[#F5E7E8]"
                >
                  <span className="font-semibold text-[#3D1023]">{s.name}</span>
                  <span className="text-[#A83F5E]">{s.fabric}</span>
                </Link>
              ))}
            </div>
          )}
        </div>

        <div className="mt-4 flex flex-wrap items-center gap-2 text-xs">
          {recentSearches.length > 0 && (
            <span className="inline-flex items-center gap-1 font-semibold text-[#641B32]/80">
              <Clock className="h-3.5 w-3.5" /> Recent:
            </span>
          )}
          {recentSearches.map((term) => (
            <button
              key={term}
              type="button"
              onClick={() => applyParams({ q: term })}
              className="cursor-pointer rounded-full bg-[#F5E7E8] px-3 py-1 font-medium text-[#641B32] hover:bg-[#D9A0A9]/40"
            >
              {term}
            </button>
          ))}
          <span className="ml-1 inline-flex items-center gap-1 font-semibold text-[#A83F5E]">
            <Sparkles className="h-3.5 w-3.5" /> Try:
          </span>
          {SUGGESTED_TERMS.map((term) => (
            <button
              key={term}
              type="button"
              onClick={() => applyParams({ q: term })}
              className="cursor-pointer rounded-full border border-[#D9A0A9]/50 px-2.5 py-0.5 text-[#3D1023] hover:bg-[#FFF9F2]"
            >
              {term}
            </button>
          ))}
        </div>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2 text-xs text-[#641B32]">
          <button
            type="button"
            onClick={() => setMobileFilterOpen(true)}
            className="inline-flex cursor-pointer items-center gap-1.5 rounded-full border border-[#D9A0A9] bg-white px-3.5 py-1.5 font-semibold lg:hidden"
          >
            <SlidersHorizontal className="h-3.5 w-3.5" /> Filters
          </button>
          <span>
            Showing <strong>{meta.total || 0}</strong> matching pieces
          </span>
          {(initialQuery || activeFabric) && (
            <button
              type="button"
              onClick={() => applyParams({ q: "", fabric: "" })}
              className="inline-flex cursor-pointer items-center gap-1 rounded-full bg-[#F5E7E8] px-2.5 py-1 font-semibold text-[#641B32]"
            >
              Clear <X className="h-3 w-3" />
            </button>
          )}
        </div>

        <select
          aria-label="Sort results"
          value={activeSort}
          onChange={(e) => applyParams({ sort: e.target.value })}
          className="rounded-full border border-[#D9A0A9]/60 bg-white px-4 py-1.5 text-xs font-medium text-[#3D1023]"
        >
          <option value="newest">Curated Order</option>
          <option value="price_asc">Price: Low to High</option>
          <option value="price_desc">Price: High to Low</option>
          <option value="rating">Top Rated</option>
          <option value="name_asc">Name: A to Z</option>
        </select>
      </div>

      <div className="grid grid-cols-1 gap-8 lg:grid-cols-12">
        <aside className="hidden rounded-2xl border border-[#D9A0A9]/40 bg-white p-5 lg:col-span-3 lg:block lg:self-start">
          {filterPanel}
        </aside>

        <div className="space-y-6 lg:col-span-9">
          {loading ? (
            <div className="grid grid-cols-2 gap-4 sm:grid-cols-3">
              {Array.from({ length: 6 }).map((_, idx) => (
                <div key={idx} className="aspect-[3/4] animate-pulse rounded-2xl bg-[#F5E7E8]" />
              ))}
            </div>
          ) : products.length === 0 ? (
            <div className="rounded-3xl border border-[#D9A0A9]/40 bg-white p-10 text-center">
              <p className="font-serif text-xl font-bold text-[#3D1023]">
                No matching handloom weaves found
              </p>
              <p className="mt-2 text-xs text-[#641B32]/80">
                Try broader weave terms such as <strong>Banarasi</strong>, <strong>Kanjivaram</strong>, <strong>Paithani</strong>, or <strong>Silk</strong>.
              </p>
              <div className="mt-5 flex flex-wrap justify-center gap-2">
                {SUGGESTED_TERMS.slice(0, 5).map((term) => (
                  <button
                    key={term}
                    type="button"
                    onClick={() => applyParams({ q: term, fabric: "" })}
                    className="cursor-pointer rounded-full border border-[#641B32]/40 px-4 py-1.5 text-xs font-semibold text-[#641B32] hover:bg-[#F5E7E8]"
                  >
                    Search &ldquo;{term}&rdquo;
                  </button>
                ))}
              </div>
            </div>
          ) : (
            <>
              <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 xl:grid-cols-4">
                {products.map((prod) => (
                  <ProductCard
                    key={prod.id}
                    product={prod}
                    onQuickView={setQuickViewProduct}
                    onToggleWishlist={toggleWishlist}
                    onQuickAddToCart={handleQuickAdd}
                    isWishlisted={wishlistedIds.has(Number(prod.id))}
                  />
                ))}
              </div>
              {meta.totalPages > 1 && (
                <div className="flex justify-center pt-4">
                  <Pagination
                    count={meta.totalPages}
                    page={page}
                    onChange={(_e, nextPage) => applyParams({ page: nextPage })}
                    color="primary"
                  />
                </div>
              )}
            </>
          )}
        </div>
      </div>

      <Drawer
        anchor="bottom"
        open={mobileFilterOpen}
        onClose={() => setMobileFilterOpen(false)}
      >
        <div className="max-h-[75vh] overflow-y-auto bg-[#FFF9F2] p-6">
          <div className="mb-4 flex items-center justify-between">
            <h2 className="font-serif text-lg font-bold text-[#3D1023]">Filters</h2>
            <button type="button" onClick={() => setMobileFilterOpen(false)} className="cursor-pointer">
              <X className="h-5 w-5 text-[#641B32]" />
            </button>
          </div>
          {filterPanel}
        </div>
      </Drawer>

      <QuickViewModal
        product={quickViewProduct}
        open={Boolean(quickViewProduct)}
        onClose={() => setQuickViewProduct(null)}
        onAddToCart={handleQuickAdd}
      />
    </div>
  );
}
