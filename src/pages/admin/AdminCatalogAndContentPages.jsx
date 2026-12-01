import { useCallback, useEffect, useState } from "react";
import { Link } from "react-router-dom";
import {
  Alert,
  Button,
  Checkbox,
  FormControlLabel,
  TextField,
} from "@mui/material";
import {
  FolderTree,
  Image as ImageIcon,
  Layers,
  Megaphone,
  PlusCircle,
  Upload,
} from "lucide-react";
import api from "../../services/api";

const slugify = (val) =>
  String(val || "")
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/(^-|-$)/g, "");

export function AdminCatalogPage() {
  const [categories, setCategories] = useState([]);
  const [collections, setCollections] = useState([]);
  const [name, setName] = useState("");
  const [slug, setSlug] = useState("");
  const [subtitle, setSubtitle] = useState("");
  const [description, setDescription] = useState("");
  const [bannerUrl, setBannerUrl] = useState("");
  const [msg, setMsg] = useState("");
  const [err, setErr] = useState("");

  const loadAll = useCallback(() => {
    api
      .get("/categories", { params: { includeInactive: "true" } })
      .then((r) => setCategories(r.data?.data || []))
      .catch(() => {});
    api
      .get("/collections")
      .then((r) => setCollections(r.data?.data || []))
      .catch(() => {});
  }, []);

  useEffect(() => {
    loadAll();
  }, [loadAll]);

  const mainCats = categories.filter((c) => !c.parent_id);

  const onCreateCollection = async (e) => {
    e.preventDefault();
    setMsg("");
    setErr("");
    try {
      await api.post("/collections", {
        name,
        slug: slug || slugify(name),
        subtitle: subtitle || null,
        description: description || null,
        banner_image_url: bannerUrl || null,
        is_active: true,
        sort_order: collections.length + 1,
      });
      setMsg(`Created collection "${name}".`);
      setName("");
      setSlug("");
      setSubtitle("");
      setDescription("");
      setBannerUrl("");
      loadAll();
    } catch (e2) {
      setErr(e2.response?.data?.message || "Unable to create collection.");
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="font-serif text-2xl font-bold text-[#3D1023]">
            Catalog Structure: Houses &amp; Collections
          </h1>
          <p className="text-xs text-[#641B32]/80">
            Manage 3-tier saree category hierarchy and curated seasonal edits.
          </p>
        </div>
        <div className="flex gap-2">
          <Link
            to="/admin/categories"
            className="rounded-lg border border-[#641B32] px-3 py-1.5 text-xs font-semibold text-[#641B32]"
          >
            Manage Main Categories
          </Link>
          <Link
            to="/admin/subcategories"
            className="rounded-lg border border-[#641B32] px-3 py-1.5 text-xs font-semibold text-[#641B32]"
          >
            Manage Subcategories
          </Link>
        </div>
      </div>

      {msg && <Alert severity="success">{msg}</Alert>}
      {err && <Alert severity="error">{err}</Alert>}

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        <div className="rounded-2xl border border-[#D9A0A9]/40 bg-white p-6 shadow-sm lg:col-span-5">
          <h2 className="flex items-center gap-2 text-base font-bold text-[#3D1023]">
            <PlusCircle className="h-4 w-4 text-[#641B32]" /> Create Curated
            Collection
          </h2>
          <form
            onSubmit={onCreateCollection}
            className="mt-4 flex flex-col gap-3"
          >
            <TextField
              size="small"
              label="Collection Name"
              value={name}
              onChange={(e) => {
                setName(e.target.value);
                setSlug(slugify(e.target.value));
              }}
              required
            />
            <TextField
              size="small"
              label="Slug"
              value={slug}
              onChange={(e) => setSlug(e.target.value)}
              required
            />
            <TextField
              size="small"
              label="Subtitle"
              value={subtitle}
              onChange={(e) => setSubtitle(e.target.value)}
            />
            <TextField
              size="small"
              label="Banner Image URL"
              value={bannerUrl}
              onChange={(e) => setBannerUrl(e.target.value)}
            />
            <TextField
              size="small"
              multiline
              rows={2}
              label="Description"
              value={description}
              onChange={(e) => setDescription(e.target.value)}
            />
            <Button type="submit" variant="contained" color="primary">
              Publish Collection
            </Button>
          </form>
        </div>

        <div className="space-y-4 lg:col-span-7">
          <div className="rounded-2xl border border-[#D9A0A9]/40 bg-white p-6 shadow-sm">
            <h2 className="flex items-center gap-2 text-base font-bold text-[#3D1023]">
              <Layers className="h-4 w-4 text-[#641B32]" /> Active Collections (
              {collections.length})
            </h2>
            <div className="mt-3 grid grid-cols-1 gap-2.5 sm:grid-cols-2 text-xs">
              {collections.map((c) => (
                <div
                  key={c.id}
                  className="rounded-xl border border-[#F5E7E8] bg-[#FFF9F2] p-3"
                >
                  <p className="font-bold text-[#641B32]">{c.name}</p>
                  <p className="text-[11px] text-[#A83F5E]">/{c.slug}</p>
                  <p className="mt-1 line-clamp-2 text-[#3D1023]/80">
                    {c.subtitle || c.description}
                  </p>
                </div>
              ))}
            </div>
          </div>

          <div className="rounded-2xl border border-[#D9A0A9]/40 bg-white p-6 shadow-sm">
            <h2 className="flex items-center gap-2 text-base font-bold text-[#3D1023]">
              <FolderTree className="h-4 w-4 text-[#641B32]" /> Main Category
              Tree ({mainCats.length})
            </h2>
            <div className="mt-3 space-y-2 text-xs">
              {mainCats.map((mc) => (
                <div
                  key={mc.id}
                  className="flex flex-wrap items-center justify-between rounded-xl border border-[#F5E7E8] p-3"
                >
                  <div>
                    <span className="font-bold text-[#3D1023]">{mc.name}</span>
                    <span className="ml-2 text-[#641B32]/75">
                      ({mc.children?.length || 0} sub-weaves)
                    </span>
                  </div>
                  <span className="font-semibold text-[#641B32]">
                    {mc.product_count ?? 0} SKUs
                  </span>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

export function AdminContentPage() {
  const [banners, setBanners] = useState([]);
  const [campaigns, setCampaigns] = useState([]);
  const [title, setTitle] = useState("");
  const [subtitle, setSubtitle] = useState("");
  const [imageUrl, setImageUrl] = useState("");
  const [ctaText, setCtaText] = useState("Shop Weaves");
  const [ctaLink, setCtaLink] = useState("/collections/sarees");
  const [campName, setCampName] = useState("");
  const [campSlug, setCampSlug] = useState("");
  const [campBadge, setCampBadge] = useState("Seasonal  Release");
  const [campBanner, setCampBanner] = useState("");
  const [campActive, setCampActive] = useState(true);
  const [uploading, setUploading] = useState(false);
  const [msg, setMsg] = useState("");
  const [err, setErr] = useState("");

  const loadAssets = useCallback(() => {
    api
      .get("/admin/marketing")
      .then((res) => {
        setBanners(res.data?.data?.banners || []);
        setCampaigns(res.data?.data?.campaigns || []);
      })
      .catch(() => {});
  }, []);

  useEffect(() => {
    loadAssets();
  }, [loadAssets]);

  const handleUploadBanner = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploading(true);
    try {
      const formData = new FormData();
      formData.append("file", file);
      const res = await api.post("/media/upload", formData, {
        headers: { "Content-Type": "multipart/form-data" },
      });
      setImageUrl(res.data?.data?.url || "");
      setMsg("Banner image uploaded to MySQL Media Store.");
    } catch (e2) {
      setErr(
        e2.response?.data?.message || "Image upload requires Super Admin role.",
      );
    } finally {
      setUploading(false);
    }
  };

  const onCreateBanner = async (e) => {
    e.preventDefault();
    setMsg("");
    setErr("");
    try {
      await api.post("/admin/marketing/banners", {
        title,
        subtitle,
        image_url: imageUrl,
        cta_text: ctaText,
        cta_link: ctaLink,
        sort_order: banners.length + 1,
        is_active: true,
      });
      setMsg("Homepage banner published.");
      setTitle("");
      setSubtitle("");
      setImageUrl("");
      loadAssets();
    } catch (e2) {
      setErr(e2.response?.data?.message || "Unable to create banner.");
    }
  };

  const onCreateCampaign = async (e) => {
    e.preventDefault();
    setMsg("");
    setErr("");
    try {
      await api.post("/admin/marketing/campaigns", {
        name: campName,
        slug: campSlug || slugify(campName),
        badge_text: campBadge,
        banner_url: campBanner || null,
        is_active: campActive,
      });
      setMsg("Promotional campaign created.");
      setCampName("");
      setCampSlug("");
      loadAssets();
    } catch (e2) {
      setErr(e2.response?.data?.message || "Unable to save campaign.");
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-serif text-2xl font-bold text-[#3D1023]">
          Banners, Hero Editorial &amp; Campaigns
        </h1>
        <p className="text-xs text-[#641B32]/80">
          Manage storefront hero banners and seasonal promotional campaigns
          backed by MySQL.
        </p>
      </div>

      {msg && <Alert severity="success">{msg}</Alert>}
      {err && <Alert severity="error">{err}</Alert>}

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <div className="rounded-2xl border border-[#D9A0A9]/40 bg-white p-6 shadow-sm">
          <h2 className="flex items-center gap-2 text-base font-bold text-[#3D1023]">
            <ImageIcon className="h-4 w-4 text-[#641B32]" /> Publish Hero Banner
          </h2>
          <form onSubmit={onCreateBanner} className="mt-4 flex flex-col gap-3">
            <TextField
              size="small"
              label="Banner Headline"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              required
            />
            <TextField
              size="small"
              label="Subtitle / Description"
              value={subtitle}
              onChange={(e) => setSubtitle(e.target.value)}
            />
            <div className="flex gap-2">
              <TextField
                size="small"
                fullWidth
                label="Banner Image URL"
                value={imageUrl}
                onChange={(e) => setImageUrl(e.target.value)}
                required
              />
              <label className="inline-flex shrink-0 cursor-pointer items-center gap-1 rounded-lg border border-[#641B32] px-3 py-1.5 text-xs font-semibold text-[#641B32]">
                <Upload className="h-3.5 w-3.5" />
                {uploading ? "..." : "Upload"}
                <input
                  type="file"
                  accept="image/jpeg,image/png,image/webp"
                  onChange={handleUploadBanner}
                  className="hidden"
                />
              </label>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <TextField
                size="small"
                label="CTA Text"
                value={ctaText}
                onChange={(e) => setCtaText(e.target.value)}
              />
              <TextField
                size="small"
                label="CTA Route"
                value={ctaLink}
                onChange={(e) => setCtaLink(e.target.value)}
              />
            </div>
            <Button type="submit" variant="contained" color="primary">
              Save Homepage Banner
            </Button>
          </form>
        </div>

        <div className="rounded-2xl border border-[#D9A0A9]/40 bg-white p-6 shadow-sm">
          <h2 className="flex items-center gap-2 text-base font-bold text-[#3D1023]">
            <Megaphone className="h-4 w-4 text-[#641B32]" /> Create Promotional
            Campaign
          </h2>
          <form
            onSubmit={onCreateCampaign}
            className="mt-4 flex flex-col gap-3"
          >
            <TextField
              size="small"
              label="Campaign Name"
              value={campName}
              onChange={(e) => {
                setCampName(e.target.value);
                setCampSlug(slugify(e.target.value));
              }}
              required
            />
            <TextField
              size="small"
              label="Slug"
              value={campSlug}
              onChange={(e) => setCampSlug(e.target.value)}
              required
            />
            <TextField
              size="small"
              label="Promo Strip / Badge Copy"
              value={campBadge}
              onChange={(e) => setCampBadge(e.target.value)}
            />
            <TextField
              size="small"
              label="Campaign Artwork URL"
              value={campBanner}
              onChange={(e) => setCampBanner(e.target.value)}
            />
            <FormControlLabel
              control={
                <Checkbox
                  size="small"
                  checked={campActive}
                  onChange={(e) => setCampActive(e.target.checked)}
                />
              }
              label={<span className="text-xs">Campaign Active</span>}
            />
            <Button type="submit" variant="outlined" color="primary">
              Save Campaign
            </Button>
          </form>
        </div>
      </div>

      <div className="rounded-2xl border border-[#D9A0A9]/40 bg-white p-6 shadow-sm">
        <h2 className="mb-3 text-base font-bold text-[#3D1023]">
          Live Banners ({banners.length})
        </h2>
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-4 text-xs">
          {banners.map((b) => (
            <div
              key={b.id}
              className="overflow-hidden rounded-xl border border-[#F5E7E8] bg-[#FFF9F2]"
            >
              {b.image_url && (
                <img
                  src={b.image_url}
                  alt={b.title}
                  className="h-28 w-full object-cover"
                />
              )}
              <div className="p-3">
                <p className="font-bold text-[#3D1023]">{b.title}</p>
                <p className="mt-0.5 text-[#A83F5E]">
                  {b.cta_text} &rarr; {b.cta_link}
                </p>
              </div>
            </div>
          ))}
        </div>
      </div>

      <div className="rounded-2xl border border-[#D9A0A9]/40 bg-white p-6 shadow-sm">
        <h2 className="mb-3 text-base font-bold text-[#3D1023]">
          Campaigns ({campaigns.length})
        </h2>
        <div className="divide-y divide-[#F5E7E8] text-xs">
          {campaigns.length === 0 ? (
            <p className="text-[#641B32]/75">
              No promotional campaigns stored yet.
            </p>
          ) : (
            campaigns.map((cp) => (
              <div
                key={cp.id}
                className="flex items-center justify-between py-2.5"
              >
                <div>
                  <p className="font-bold text-[#3D1023]">{cp.name}</p>
                  <p className="text-[#A83F5E]">{cp.badge_text}</p>
                </div>
                <span className="rounded-full bg-[#F5E7E8] px-2.5 py-0.5 font-semibold text-[#641B32]">
                  {cp.is_active ? "Active" : "Draft"}
                </span>
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  );
}
