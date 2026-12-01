import { useCallback, useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { Alert, Button, Checkbox, FormControlLabel, TextField } from "@mui/material";
import { ArrowLeft, MessageSquare, Save } from "lucide-react";
import api from "../../services/api";
import VariantStudioList from "../../components/admin/VariantStudioList";
import { createVariantDraft, populateAngleSlotsFromImages } from "../../utils/galleryAngles";

function useAdminProductByParam(idParam) {
  const [product, setProduct] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const fetchProductData = useCallback(async () => {
    const res = await api.get("/products", { params: { includeInactive: "true", limit: 250 } });
    const list = res.data?.data?.products || [];
    const match = list.find(
      (p) => String(p.id) === String(idParam) || p.slug === String(idParam),
    );
    if (!match) {
      throw new Error("Product not found.");
    }
    try {
      const d = await api.get(`/products/${match.slug}`);
      return d.data?.data?.product || match;
    } catch {
      return match;
    }
  }, [idParam]);

  const reload = useCallback(() => {
    fetchProductData()
      .then((prod) => {
        setProduct(prod);
        setError("");
      })
      .catch((e) => setError(e.response?.data?.message || e.message || "Unable to load product."))
      .finally(() => setLoading(false));
  }, [fetchProductData]);

  useEffect(() => {
    let active = true;
    fetchProductData()
      .then((prod) => {
        if (!active) return;
        setProduct(prod);
        setError("");
      })
      .catch((e) => {
        if (active) setError(e.response?.data?.message || e.message || "Unable to load product.");
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [fetchProductData]);

  return { product, loading, error, reload };
}

function ProductOptionsEditor({ product, reload }) {
  const buildInitialVariants = () => {
    const allImages = Array.isArray(product.images) ? product.images : [];
    const activeVars = (product.variants || []).filter((v) => v.is_active !== false);
    const list = activeVars.length > 0 ? activeVars : product.variants || [];
    if (list.length === 0) return [createVariantDraft(product.sku, 0)];
    return list.map((v, idx) => {
      const ownImages =
        Array.isArray(v.images) && v.images.length > 0
          ? v.images
          : allImages.filter((img) => Number(img.variant_id) === Number(v.id));
      return {
        localKey: `opt-${v.id || idx}`,
        id: v.id,
        sku: v.sku || `${product.sku}-V${idx + 1}`,
        size: v.size || "Free Size",
        color_name: v.color_name || "Wine Burgundy",
        color_hex: v.color_hex || "#641B32",
        price_override: v.price_override ? String(Number(v.price_override)) : "",
        stock_qty: Number(v.stock_qty ?? 0),
        is_active: v.is_active !== false,
        angleSlots: populateAngleSlotsFromImages(ownImages),
      };
    });
  };

  const [variantsList, setVariantsList] = useState(buildInitialVariants);
  const [saving, setSaving] = useState(false);
  const [answerMap, setAnswerMap] = useState({});
  const [msg, setMsg] = useState("");
  const [err, setErr] = useState("");

  const onSaveAllVariants = async () => {
    setMsg("");
    setErr("");

    if (!variantsList.length) {
      setErr("At least one variant is required.");
      return;
    }

    const skuSet = new Set();
    const payload = [];
    for (let i = 0; i < variantsList.length; i += 1) {
      const v = variantsList[i];
      const vSku = String(v.sku || "").trim();
      const vSize = String(v.size || "").trim();
      const vColor = String(v.color_name || "").trim();
      const vHex = String(v.color_hex || "").trim().toUpperCase();
      const vStock = Number(v.stock_qty);
      const vOverride =
        v.price_override !== "" && v.price_override !== null && v.price_override !== undefined
          ? Number(v.price_override)
          : null;

      if (!vSku || !vSize || !vColor) {
        setErr(`Variant #${i + 1}: Color name, Size/Drape, and SKU are required.`);
        return;
      }
      if (!/^#[0-9A-Fa-f]{6}$/.test(vHex)) {
        setErr(`Variant #${i + 1} (${vColor}): Valid 6-digit hex color (e.g. #641B32) is required.`);
        return;
      }
      if (Number.isNaN(vStock) || vStock < 0) {
        setErr(`Variant #${i + 1} (${vColor}): Stock quantity cannot be negative.`);
        return;
      }
      if (vOverride !== null && (Number.isNaN(vOverride) || vOverride <= 0)) {
        setErr(`Variant #${i + 1} (${vColor}): Price override must be positive.`);
        return;
      }
      if (skuSet.has(vSku.toUpperCase())) {
        setErr(`Duplicate SKU "${vSku}" across variants.`);
        return;
      }
      skuSet.add(vSku.toUpperCase());

      const vAngles = (v.angleSlots || [])
        .map((s) => ({
          angle_key: s.angle_key,
          sort_order: s.sort_order,
          image_url: String(s.image_url || "").trim(),
          alt_text: `${product.name} (${vColor}) — ${s.label}`,
        }))
        .filter((s) => Boolean(s.image_url));

      if (new Set(vAngles.map((a) => a.image_url)).size !== vAngles.length) {
        setErr(`Variant #${i + 1} (${vColor}): Do not repeat the same photo URL across angles.`);
        return;
      }

      payload.push({
        ...(v.id ? { id: v.id } : {}),
        sku: vSku,
        size: vSize,
        color_name: vColor,
        color_hex: vHex,
        price_override: vOverride,
        stock_qty: Math.floor(vStock),
        is_active: v.is_active !== false,
        gallery_images: vAngles,
      });
    }

    setSaving(true);
    try {
      await api.put(`/products/${product.id}`, { variants: payload });
      setMsg(`Saved ${payload.length} variant(s) and colour-specific angle photos for "${product.name}".`);
      reload();
    } catch (e) {
      setErr(e.response?.data?.message || "Unable to save product variants.");
    } finally {
      setSaving(false);
    }
  };

  const onAnswerQuestion = async (questionId) => {
    const answer = answerMap[questionId];
    if (!answer?.trim()) return;
    setMsg("");
    try {
      await api.put(`/products/questions/${questionId}/answer`, { answer: answer.trim() });
      setMsg("Customer Q&A answer published.");
      setAnswerMap((prev) => ({ ...prev, [questionId]: "" }));
      reload();
    } catch (e) {
      setErr(e.response?.data?.message || "Unable to answer question.");
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <Link to="/admin/products" className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#641B32] hover:underline">
            <ArrowLeft className="h-3.5 w-3.5" /> Back to Products
          </Link>
          <h1 className="mt-1 font-serif text-2xl font-bold text-[#3D1023]">
            Variants, Colours &amp; Extras: {product.name}
          </h1>
        </div>
        <div className="flex flex-wrap gap-2">
          <Link to={`/admin/products/${product.id}/media`} className="rounded-lg border border-[#641B32] px-3 py-1.5 text-xs font-semibold text-[#641B32]">
            Main 5-Angle Photos
          </Link>
          <Link to={`/admin/products/${product.id}/content`} className="rounded-lg border border-[#641B32] px-3 py-1.5 text-xs font-semibold text-[#641B32]">
            Content &amp; Care
          </Link>
          <a
            href={`/products/${product.slug}`}
            target="_blank"
            rel="noreferrer"
            className="rounded-lg bg-[#641B32] px-3 py-1.5 text-xs font-semibold text-[#FFF9F2]"
          >
            Preview Product Page
          </a>
        </div>
      </div>

      {msg && <Alert severity="success">{msg}</Alert>}
      {err && <Alert severity="error">{err}</Alert>}

      <div className="space-y-4">
        <VariantStudioList
          variants={variantsList}
          onChange={setVariantsList}
          productSku={product.sku}
          productName={product.name}
          onMediaStatus={(m) => setMsg(m)}
          onError={(e2) => setErr(e2)}
        />
        <div className="flex items-center justify-end">
          <Button
            type="button"
            variant="contained"
            color="primary"
            disabled={saving}
            startIcon={<Save className="h-4 w-4" />}
            onClick={onSaveAllVariants}
          >
            {saving ? "Saving Variants..." : "Save All Variants & Photos"}
          </Button>
        </div>
      </div>

      <div className="rounded-2xl border border-[#D9A0A9]/40 bg-white p-6 shadow-sm">
        <h2 className="flex items-center gap-2 text-base font-bold text-[#3D1023]">
          <MessageSquare className="h-4 w-4 text-[#641B32]" /> Customer Questions ({product.questions?.length || 0})
        </h2>
        <div className="mt-3 space-y-3 text-xs">
          {(product.questions || []).length === 0 ? (
            <p className="text-[#641B32]/75">No customer questions asked on this product yet.</p>
          ) : (
            product.questions.map((q) => (
              <div key={q.id} className="rounded-xl border border-[#F5E7E8] bg-[#FFF9F2] p-3.5">
                <p className="font-bold text-[#3D1023]">Q: {q.question}</p>
                {q.answer && <p className="mt-1 text-[#641B32]">A: {q.answer}</p>}
                <div className="mt-2 flex gap-2">
                  <TextField
                    size="small"
                    fullWidth
                    placeholder="Write official answer..."
                    value={answerMap[q.id] || ""}
                    onChange={(e) => setAnswerMap((prev) => ({ ...prev, [q.id]: e.target.value }))}
                  />
                  <Button size="small" variant="outlined" onClick={() => onAnswerQuestion(q.id)}>
                    Publish Answer
                  </Button>
                </div>
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  );
}

export function AdminProductOptionsPage() {
  const { id } = useParams();
  const { product, loading, error, reload } = useAdminProductByParam(id);

  if (loading) return <div className="rounded-2xl bg-white p-6 text-sm text-[#641B32]">Loading options...</div>;
  if (error || !product) return <Alert severity="error">{error || "Product not found."}</Alert>;

  return <ProductOptionsEditor key={`${product.id}-${(product.variants || []).length}-${(product.images || []).length}`} product={product} reload={reload} />;
}

function ProductContentEditorForm({ product, reload }) {
  const [lengthWidth, setLengthWidth] = useState(product.length_width || "");
  const [washCare, setWashCare] = useState(product.wash_care || "");
  const [shortDesc, setShortDesc] = useState(product.short_description || "");
  const [isFeatured, setIsFeatured] = useState(Boolean(product.is_featured));
  const [isNew, setIsNew] = useState(Boolean(product.is_new_arrival));
  const [isTrending, setIsTrending] = useState(Boolean(product.is_trending));
  const [isActive, setIsActive] = useState(Boolean(product.is_active ?? true));
  const [msg, setMsg] = useState("");
  const [err, setErr] = useState("");

  const onSaveContent = async (e) => {
    e.preventDefault();
    setMsg("");
    setErr("");
    try {
      await api.put(`/products/${product.id}`, {
        length_width: lengthWidth || null,
        wash_care: washCare || null,
        short_description: shortDesc || null,
        is_featured: isFeatured,
        is_new_arrival: isNew,
        is_trending: isTrending,
        is_active: isActive,
      });
      setMsg("Merchandising, care guide, and visibility flags updated.");
      reload();
    } catch (e2) {
      setErr(e2.response?.data?.message || "Unable to update product content.");
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <Link to="/admin/products" className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#641B32] hover:underline">
            <ArrowLeft className="h-3.5 w-3.5" /> Back to Products
          </Link>
          <h1 className="mt-1 font-serif text-2xl font-bold text-[#3D1023]">
            Content &amp; Care Guide: {product.name}
          </h1>
        </div>
        <a
          href={`/products/${product.slug}`}
          target="_blank"
          rel="noreferrer"
          className="rounded-full border border-[#641B32] px-4 py-1.5 text-xs font-semibold text-[#641B32]"
        >
          Preview Storefront Page
        </a>
      </div>

      {msg && <Alert severity="success">{msg}</Alert>}
      {err && <Alert severity="error">{err}</Alert>}

      <form onSubmit={onSaveContent} className="space-y-4 rounded-2xl border border-[#D9A0A9]/40 bg-white p-6 shadow-sm">
        <TextField size="small" fullWidth label="Short Editorial Summary" value={shortDesc} onChange={(e) => setShortDesc(e.target.value)} />
        <TextField size="small" fullWidth label="Length & Width Dimensions (e.g. 6.3m incl. blouse)" value={lengthWidth} onChange={(e) => setLengthWidth(e.target.value)} />
        <TextField size="small" fullWidth multiline rows={3} label="Wash & Care Guide" value={washCare} onChange={(e) => setWashCare(e.target.value)} />
        <div className="flex flex-wrap gap-4">
          <FormControlLabel control={<Checkbox size="small" checked={isFeatured} onChange={(e) => setIsFeatured(e.target.checked)} />} label={<span className="text-xs">Featured Saree</span>} />
          <FormControlLabel control={<Checkbox size="small" checked={isNew} onChange={(e) => setIsNew(e.target.checked)} />} label={<span className="text-xs">New Arrival</span>} />
          <FormControlLabel control={<Checkbox size="small" checked={isTrending} onChange={(e) => setIsTrending(e.target.checked)} />} label={<span className="text-xs">Trending Weave</span>} />
          <FormControlLabel control={<Checkbox size="small" checked={isActive} onChange={(e) => setIsActive(e.target.checked)} />} label={<span className="text-xs">Published Active</span>} />
        </div>
        <Button type="submit" variant="contained" color="primary" startIcon={<Save className="h-4 w-4" />}>
          Save Content &amp; Flags
        </Button>
      </form>
    </div>
  );
}

export function AdminProductContentPage() {
  const { id } = useParams();
  const { product, loading, error, reload } = useAdminProductByParam(id);

  if (loading) return <div className="rounded-2xl bg-white p-6 text-sm text-[#641B32]">Loading product content...</div>;
  if (error || !product) return <Alert severity="error">{error || "Product not found."}</Alert>;

  return <ProductContentEditorForm key={product.id} product={product} reload={reload} />;
}
