import { useCallback, useEffect, useMemo, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { Alert } from "@mui/material";
import {
  ShoppingBag,
  Zap,
  ShieldCheck,
  RotateCcw,
  Sparkles,
  Gem,
  ChevronRight,
  Truck,
  Home,
  Flame,
  Gift,
  Award,
  ShoppingCart,
  Check,
  Heart,
  RefreshCw,
} from "lucide-react";
import api from "../services/api";
import { useCartStore } from "../store/useCartStore";
import { useAuthStore } from "../store/useAuthStore";
import { useAuthModalStore } from "../store/useAuthModalStore";
import { useWishlistStore } from "../store/useWishlistStore";
import { formatINR, calcDiscountPercent } from "../utils/formatters";
import { ADDON_FEES } from "../utils/addons";
import ProductCard from "../components/ProductCard";
import SareeImageGallery from "../components/SareeImageGallery";
import ColorSwatchDot from "../components/ColorSwatchDot";

export default function ProductDetailPage() {
  const { slug } = useParams();
  return <ProductDetailContent key={slug} slug={slug} />;
}

const pickDefaultVariant = (variants = []) => {
  const active = variants.filter((v) => v.is_active !== false);
  const pool = active.length > 0 ? active : variants;
  return (
    pool.find((v) => Number(v.stock_qty || 0) - Number(v.reserved_qty || 0) > 0) ||
    pool[0] ||
    null
  );
};

function ProductDetailContent({ slug }) {
  const navigate = useNavigate();
  const isAuthenticated = useAuthStore((s) => s.isAuthenticated);
  const openAuthModal = useAuthModalStore((s) => s.openAuthModal);
  const addItem = useCartStore((s) => s.addItem);
  const wishlistItems = useWishlistStore((s) => s.items);
  const toggleWishlist = useWishlistStore((s) => s.toggleWishlist);

  const [detail, setDetail] = useState(null);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState("");
  const [selectedVariant, setSelectedVariant] = useState(null);
  const [quantity, setQuantity] = useState(1);
  const [activeTab, setActiveTab] = useState("details");
  const [justAddedCart, setJustAddedCart] = useState(false);

  const [readyToWear, setReadyToWear] = useState("");
  const [hipIn, setHipIn] = useState("");
  const [waistIn, setWaistIn] = useState("");
  const [lengthIn, setLengthIn] = useState("");
  const [bustIn, setBustIn] = useState("");
  const [showMeasureGuide, setShowMeasureGuide] = useState(false);
  const [matchingBlouse, setMatchingBlouse] = useState(false);
  const [blouseNotes, setBlouseNotes] = useState("");
  const [petticoat, setPetticoat] = useState(false);
  const [giftWrap, setGiftWrap] = useState(false);
  const [toteBag, setToteBag] = useState(false);
  const [giftBox, setGiftBox] = useState(false);

  const [pincode, setPincode] = useState("");
  const [pincodeInfo, setPincodeInfo] = useState(null);
  const [pincodeErr, setPincodeErr] = useState("");

  const [actionMsg, setActionMsg] = useState("");
  const [actionErr, setActionErr] = useState("");

  const wishlistedIds = new Set(
    wishlistItems.map((entry) => Number(entry.id || entry.product?.id)),
  );

  const fetchProduct = useCallback(async () => {
    try {
      const res = await api.get(`/products/${slug}`);
      const d = res.data?.data;
      setDetail(d);
      setSelectedVariant(pickDefaultVariant(d?.product?.variants || []));
      setLoadError("");
    } catch (err) {
      setDetail(null);
      setLoadError(
        err.response?.data?.message ||
          "Product could not be loaded from database.",
      );
    } finally {
      setLoading(false);
    }
  }, [slug]);

  useEffect(() => {
    let active = true;
    api
      .get(`/products/${slug}`)
      .then((res) => {
        if (!active) return;
        const d = res.data?.data;
        setDetail(d);
        setSelectedVariant(pickDefaultVariant(d?.product?.variants || []));
        setLoadError("");
      })
      .catch((err) => {
        if (!active) return;
        setDetail(null);
        setLoadError(
          err.response?.data?.message ||
            "Product could not be loaded from database.",
        );
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [slug]);

  const usableVariants = useMemo(() => {
    const raw = detail?.product?.variants || [];
    const active = raw.filter((v) => v.is_active !== false);
    return active.length > 0 ? active : raw;
  }, [detail]);

  const colorOptions = useMemo(() => {
    const map = new Map();
    const productImages = detail?.product?.images || [];
    for (const v of usableVariants) {
      const colorName = String(v.color_name || "Standard").trim();
      const colorHex = String(v.color_hex || "#641B32").trim();
      const key = `${colorName.toLowerCase()}::${colorHex.toLowerCase()}`;
      const avail = Math.max(0, Number(v.stock_qty || 0) - Number(v.reserved_qty || 0));
      const hasOwnImages =
        (Array.isArray(v.images) && v.images.length > 0) ||
        productImages.some((img) => Number(img.variant_id) === Number(v.id));

      if (!map.has(key)) {
        map.set(key, {
          key,
          color_name: colorName,
          color_hex: colorHex,
          variants: [v],
          hasStock: avail > 0,
          hasOwnImages,
        });
      } else {
        const group = map.get(key);
        group.variants.push(v);
        if (avail > 0) group.hasStock = true;
        if (hasOwnImages) group.hasOwnImages = true;
      }
    }
    return Array.from(map.values());
  }, [usableVariants, detail]);

  const activeColorKey = selectedVariant
    ? `${String(selectedVariant.color_name || "Standard").trim().toLowerCase()}::${String(selectedVariant.color_hex || "#641B32").trim().toLowerCase()}`
    : colorOptions[0]?.key || "";

  const sizeOptions = useMemo(() => {
    const uniqueSizes = [];
    const seen = new Set();
    for (const v of usableVariants) {
      const sz = String(v.size || "Free Size").trim();
      if (!seen.has(sz)) {
        seen.add(sz);
        uniqueSizes.push(sz);
      }
    }
    return uniqueSizes.map((sz) => {
      const inActiveShade = usableVariants.find((v) => {
        const vKey = `${String(v.color_name || "Standard").trim().toLowerCase()}::${String(v.color_hex || "#641B32").trim().toLowerCase()}`;
        return String(v.size || "Free Size").trim() === sz && vKey === activeColorKey;
      });
      const anyShadeMatch = usableVariants.find(
        (v) => String(v.size || "Free Size").trim() === sz,
      );
      const target = inActiveShade || anyShadeMatch;
      const avail = target
        ? Math.max(0, Number(target.stock_qty || 0) - Number(target.reserved_qty || 0))
        : 0;
      return {
        size: sz,
        variant: target,
        inCurrentShade: Boolean(inActiveShade),
        inStock: avail > 0,
      };
    });
  }, [usableVariants, activeColorKey]);

  const handleSelectColor = (group) => {
    const currentSize = selectedVariant?.size;
    const sameSizeVariant =
      group.variants.find((v) => v.size === currentSize) ||
      group.variants.find((v) => Number(v.stock_qty || 0) - Number(v.reserved_qty || 0) > 0) ||
      group.variants[0];
    if (!sameSizeVariant) return;
    setSelectedVariant(sameSizeVariant);
    const nextAvail = Math.max(
      1,
      Number(sameSizeVariant.stock_qty || 0) - Number(sameSizeVariant.reserved_qty || 0),
    );
    setQuantity((q) => Math.min(q, nextAvail));
  };

  const handleSelectSize = (sizeEntry) => {
    if (!sizeEntry?.variant) return;
    setSelectedVariant(sizeEntry.variant);
    const nextAvail = Math.max(
      1,
      Number(sizeEntry.variant.stock_qty || 0) - Number(sizeEntry.variant.reserved_qty || 0),
    );
    setQuantity((q) => Math.min(q, nextAvail));
  };

  const loadProduct = () => {
    setLoading(true);
    setLoadError("");
    fetchProduct();
  };

  if (loading) {
    return (
      <div className="mx-auto max-w-[1440px] px-4 py-12 sm:px-6">
        <div className="grid grid-cols-1 gap-8 lg:grid-cols-12">
          <div className="aspect-[3/4] animate-pulse rounded-2xl bg-[#F5E7E8] lg:col-span-5" />
          <div className="h-96 animate-pulse rounded-2xl bg-[#F5E7E8]/60 lg:col-span-4" />
          <div className="h-64 animate-pulse rounded-2xl bg-[#F5E7E8]/60 lg:col-span-3" />
        </div>
      </div>
    );
  }

  if (loadError || !detail?.product) {
    return (
      <div className="mx-auto flex max-w-xl flex-col items-center gap-4 px-4 py-16 text-center">
        <p className="font-serif text-2xl font-bold text-[#3D1023]">
          Product Unavailable
        </p>
        <p className="text-sm text-[#641B32]/85">
          {loadError || "This saree could not be found in the database."}
        </p>
        <div className="flex flex-wrap gap-3">
          <button
            type="button"
            onClick={loadProduct}
            className="inline-flex cursor-pointer items-center gap-2 rounded-full bg-[#641B32] px-5 py-2.5 text-xs font-semibold text-[#FFF9F2] hover:bg-[#3D1023]"
          >
            <RefreshCw className="h-3.5 w-3.5" /> Retry
          </button>
          <Link
            to="/collections/sarees"
            className="inline-flex items-center rounded-full border border-[#641B32]/30 bg-white px-5 py-2.5 text-xs font-semibold text-[#641B32] hover:bg-[#F5E7E8]"
          >
            Browse Sarees
          </Link>
        </div>
      </div>
    );
  }

  const product = detail.product;
  const wishlisted = wishlistedIds.has(Number(product.id));
  const subCategory = product.primaryCategory || {};
  const mainCategory =
    subCategory.parent ||
    (subCategory.slug === "jewellery"
      ? subCategory
      : { name: product.category || "Sarees", slug: "sarees" });
  const isJewellery = subCategory.slug === "jewellery";

  const matchingProductsList = Array.isArray(detail.matching_products)
    ? detail.matching_products
    : [];

  const supportsBlouse = Boolean(
    subCategory.supports_blouse_option ||
      subCategory.parent?.supports_blouse_option,
  );
  const supportsPetticoat = Boolean(
    subCategory.supports_petticoat_option ||
      subCategory.parent?.supports_petticoat_option,
  );
  const supportsGift =
    subCategory.supports_gift_options !== false &&
    subCategory.parent?.supports_gift_options !== false;

  const variantOrSalePrice =
    selectedVariant?.price_override ?? product.sale_price ?? product.base_price;
  const baseUnit = Number(variantOrSalePrice || 0);
  const supportsSareeTailoring = supportsBlouse || supportsPetticoat;
  const hasAnyAddonSelected = Boolean(
    (supportsSareeTailoring && readyToWear) ||
      (supportsBlouse && matchingBlouse) ||
      (supportsPetticoat && petticoat) ||
      (supportsGift && (giftWrap || toteBag || giftBox)),
  );
  const showMrpStrike = Number(product.base_price) > baseUnit;
  const discount = showMrpStrike
    ? calcDiscountPercent(product.base_price, baseUnit)
    : 0;
  const availableStock = selectedVariant
    ? Math.max(
        0,
        Number(selectedVariant.stock_qty || 0) -
          Number(selectedVariant.reserved_qty || 0),
      )
    : 0;
  const lowStockThreshold = Number(selectedVariant?.low_stock_threshold ?? 4);
  const isLowStock = availableStock > 0 && availableStock <= lowStockThreshold;
  const clampedQuantity = Math.min(quantity, Math.max(1, availableStock));
  const hasRealSales = Number(product.sales_count || 0) > 0;

  const handleToggleWishlist = async () => {
    setActionErr("");
    setActionMsg("");
    try {
      const saved = await toggleWishlist(product, selectedVariant?.id || null);
      setActionMsg(
        saved ? "Saved to your Taantira wishlist." : "Removed from wishlist.",
      );
    } catch (err) {
      setActionErr(
        err.response?.data?.message || "Unable to update database wishlist.",
      );
    }
  };

  const handleShare = async () => {
    try {
      await navigator.clipboard?.writeText(window.location.href);
      setActionMsg("Product link copied to clipboard.");
    } catch {
      setActionMsg("Copy URL from your address bar to share.");
    }
  };

  const handleBagAction = async (buyNow = false) => {
    setActionErr("");
    setActionMsg("");
    if (!selectedVariant) return;

    if (supportsSareeTailoring && readyToWear === "customise") {
      const hipVal = Number(hipIn);
      const waistVal = Number(waistIn);
      const lenVal = Number(lengthIn);
      if (
        !hipIn.trim() ||
        !waistIn.trim() ||
        !lengthIn.trim() ||
        !Number.isFinite(hipVal) ||
        hipVal <= 0 ||
        !Number.isFinite(waistVal) ||
        waistVal <= 0 ||
        !Number.isFinite(lenVal) ||
        lenVal <= 0
      ) {
        setActionErr(
          "Please enter valid Hip (in), Waist (in), and Length (in) measurements to Customise Ready-to-Wear.",
        );
        return;
      }
    }

    const customMeasurements =
      supportsSareeTailoring &&
      (readyToWear === "customise" || matchingBlouse) &&
      (hipIn.trim() || waistIn.trim() || lengthIn.trim() || bustIn.trim())
        ? {
            hip_in: readyToWear === "customise" ? hipIn.trim() || null : null,
            waist_in: readyToWear === "customise" ? waistIn.trim() || null : null,
            length_in: readyToWear === "customise" ? lengthIn.trim() || null : null,
            bust_in: matchingBlouse ? bustIn.trim() || null : null,
          }
        : null;

    try {
      await addItem({
        product_id: product.id,
        variant_id: selectedVariant.id,
        quantity: clampedQuantity,
        productPreview: product,
        custom_options: {
          ready_to_wear:
            supportsSareeTailoring && readyToWear ? readyToWear : null,
          measurements: customMeasurements,
          matching_blouse: supportsBlouse ? matchingBlouse : false,
          blouse_stitching_notes:
            supportsBlouse && matchingBlouse ? blouseNotes.trim() || null : null,
          petticoat: supportsPetticoat ? petticoat : false,
          gift_wrap: supportsGift ? giftWrap : false,
          tote_bag: supportsGift ? toteBag : false,
          gift_box: supportsGift ? giftBox : false,
        },
      });
      if (buyNow) {
        if (isAuthenticated) {
          navigate("/checkout");
        } else {
          openAuthModal("login", "/checkout");
        }
      } else {
        setJustAddedCart(true);
        setActionMsg("Added to your shopping bag with selected add-ons.");
        setTimeout(() => setJustAddedCart(false), 2400);
      }
    } catch (err) {
      setActionErr(err.response?.data?.message || "Unable to add item.");
    }
  };

  const handleAddMatchingItem = async (item) => {
    const variant = item?.variants?.[0];
    if (!variant) {
      if (item?.slug) navigate(`/products/${item.slug}`);
      return;
    }
    setActionErr("");
    try {
      await addItem({
        product_id: item.id,
        variant_id: variant.id,
        quantity: 1,
        productPreview: item,
      });
      setActionMsg(`Added ${item.name} to your bag.`);
    } catch (err) {
      setActionErr(
        err.response?.data?.message || `Unable to add ${item.name} right now.`,
      );
    }
  };

  const handleQuickAddRelated = async (relProduct, chosenVariant = null) => {
    const variant = chosenVariant || relProduct?.variants?.[0];
    if (!variant) return;
    try {
      await addItem({
        product_id: relProduct.id,
        variant_id: variant.id,
        quantity: 1,
        productPreview: relProduct,
      });
    } catch {
      return;
    }
  };

  const handlePincodeCheck = async (e) => {
    e.preventDefault();
    setPincodeErr("");
    const trimmed = pincode.trim();
    if (!/^\d{6}$/.test(trimmed)) {
      setPincodeErr("Enter a valid 6-digit Indian PIN code.");
      setPincodeInfo(null);
      return;
    }
    try {
      const res = await api.get(`/checkout/pincode/${trimmed}`);
      setPincodeInfo(res.data?.data);
    } catch {
      const metro = ["400001", "400050", "400051", "560001", "110001"].includes(
        trimmed,
      );
      setPincodeInfo({
        pincode: trimmed,
        serviceable: true,
        cod_available: true,
        zone_name: metro
          ? "Taantira Express  Zone"
          : "Insured Pan-India Handloom Courier",
        estimated_hours: metro ? 24 : 96,
      });
    }
  };

  return (
    <div className="mx-auto max-w-[1440px] space-y-12 px-4 py-5 sm:px-6">
      <nav
        aria-label="Breadcrumb"
        className="flex flex-wrap items-center gap-1.5 text-xs text-[#641B32]/75"
      >
        <Link
          to="/"
          className="inline-flex items-center gap-1 hover:text-[#641B32] hover:underline"
        >
          <Home className="h-3.5 w-3.5" />
          <span>Home</span>
        </Link>
        <ChevronRight className="h-3.5 w-3.5 text-[#D9A0A9]" />
        <Link
          to={isJewellery ? "/collections/jewellery" : "/collections/sarees"}
          className="hover:text-[#641B32] hover:underline"
        >
          {isJewellery ? "Saree Jewellery" : "Sarees"}
        </Link>
        {!isJewellery && mainCategory?.name && (
          <>
            <ChevronRight className="h-3.5 w-3.5 text-[#D9A0A9]" />
            <Link
              to={`/collections/${mainCategory.slug}`}
              className="hover:text-[#641B32] hover:underline"
            >
              {mainCategory.name}
            </Link>
          </>
        )}
        {!isJewellery &&
          subCategory?.name &&
          subCategory.name !== mainCategory?.name && (
            <>
              <ChevronRight className="h-3.5 w-3.5 text-[#D9A0A9]" />
              <Link
                to={`/collections/${mainCategory.slug}?subcategories=${encodeURIComponent(subCategory.slug)}`}
                className="hover:text-[#641B32] hover:underline"
              >
                {subCategory.name}
              </Link>
            </>
          )}
        <ChevronRight className="h-3.5 w-3.5 text-[#D9A0A9]" />
        <span className="font-semibold text-[#3D1023]">{product.name}</span>
      </nav>

      <div className="grid grid-cols-1 gap-7 lg:grid-cols-12 lg:items-start">
        <div className="lg:col-span-5">
          <SareeImageGallery
            key={`${product.slug}-${selectedVariant?.id || "default"}`}
            product={product}
            selectedVariant={selectedVariant}
            wishlisted={wishlisted}
            onToggleWishlist={handleToggleWishlist}
            onShare={handleShare}
          />
        </div>

        <div className="flex flex-col gap-4 lg:col-span-4">
          {hasRealSales || product.is_best_seller ? (
            <span className="inline-flex w-fit items-center gap-1 rounded-full bg-[#F7E8D0] px-3 py-1 text-xs font-semibold text-[#8A5A12]">
              <Flame className="h-3.5 w-3.5 text-[#C39A52]" /> Bestseller
            </span>
          ) : product.is_new_arrival ? (
            <span className="inline-flex w-fit items-center gap-1 rounded-full bg-[#F7E8D0] px-3 py-1 text-xs font-semibold text-[#8A5A12]">
              <Sparkles className="h-3.5 w-3.5 text-[#C39A52]" /> New Arrival
            </span>
          ) : (
            <span className="inline-flex w-fit items-center gap-1 rounded-full bg-[#F7E8D0] px-3 py-1 text-xs font-semibold text-[#8A5A12]">
              <Sparkles className="h-3.5 w-3.5 text-[#C39A52]" />{" "}
              {isJewellery ? "Artisanal Heritage" : "Handloom Heritage"}
            </span>
          )}

          <div>
            <h1 className="font-serif text-2xl font-bold leading-snug text-[#3D1023] sm:text-[26px]">
              {product.name}
            </h1>
            <p className="mt-1 text-xs text-[#641B32]/80">
              {mainCategory.name} &nbsp;|&nbsp; Fabric:{" "}
              <span className="font-medium text-[#3D1023]">
                {product.fabric}
              </span>
            </p>
            {product.short_description && (
              <p className="mt-1.5 text-xs leading-relaxed text-[#3D1023]/80">
                {product.short_description}
              </p>
            )}
          </div>

          <div className="space-y-1">
            <div className="flex flex-wrap items-center gap-3">
              <span className="text-3xl font-bold text-[#641B32]">
                {formatINR(baseUnit)}
              </span>
              {discount > 0 && (
                <>
                  <span className="text-base text-[#641B32]/45 line-through">
                    {formatINR(product.base_price)}
                  </span>
                  <span className="rounded-md bg-[#F7E8D0] px-2.5 py-0.5 text-xs font-semibold text-[#8A5A12]">
                    {discount}% OFF
                  </span>
                </>
              )}
            </div>
            <p className="text-[11px] text-[#7B616A]">
              MRP inclusive of all taxes
            </p>
          </div>

          {colorOptions.length > 0 && (
            <div className="flex flex-col gap-2">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <p className="text-xs font-semibold text-[#3D1023]">
                  Shade:{" "}
                  <span className="font-bold text-[#641B32]">
                    {selectedVariant?.color_name || colorOptions[0].color_name}
                  </span>
                </p>
                {colorOptions.length > 1 && (
                  <span className="text-[11px] font-medium text-[#A83F5E]">
                    {colorOptions.length} Shades Available
                  </span>
                )}
              </div>

              {colorOptions.length > 1 ? (
                <div className="flex flex-wrap items-center gap-2">
                  {colorOptions.map((cGroup) => {
                    const active = cGroup.key === activeColorKey;
                    return (
                      <button
                        key={cGroup.key}
                        type="button"
                        onClick={() => handleSelectColor(cGroup)}
                        aria-label={`Select shade ${cGroup.color_name}`}
                        aria-pressed={active}
                        className={`inline-flex cursor-pointer items-center gap-2 rounded-full border px-2.5 py-1 text-xs transition ${
                          active
                            ? "border-[#641B32] bg-[#641B32] font-semibold text-[#FFF9F2] shadow-sm"
                            : "border-[#D9A0A9]/75 bg-white font-medium text-[#3D1023] hover:border-[#641B32] hover:bg-[#FDF7F2]"
                        } ${!cGroup.hasStock ? "opacity-60" : ""}`}
                      >
                        <ColorSwatchDot
                          colorHex={cGroup.color_hex}
                          className={`h-4 w-4 border ${
                            active
                              ? "border-[#FFF9F2]"
                              : "border-white ring-1 ring-[#641B32]/25"
                          }`}
                        />
                        <span>{cGroup.color_name}</span>
                        {!cGroup.hasStock && (
                          <span className="text-[10px] opacity-80">
                            (Sold Out)
                          </span>
                        )}
                      </button>
                    );
                  })}
                </div>
              ) : (
                <div className="inline-flex w-fit items-center gap-2 rounded-full border border-[#D9A0A9]/60 bg-white px-3 py-1 text-xs font-medium text-[#3D1023]">
                  <ColorSwatchDot
                    colorHex={
                      selectedVariant?.color_hex || colorOptions[0].color_hex
                    }
                    className="h-4 w-4 border border-white ring-1 ring-[#641B32]/25"
                  />
                  <span>
                    {selectedVariant?.color_name || colorOptions[0].color_name}
                  </span>
                </div>
              )}
            </div>
          )}

          {sizeOptions.length > 0 && (
            <div className="flex flex-col gap-2">
              <p className="text-xs font-semibold text-[#3D1023]">
                Size / Drape:{" "}
                <span className="font-normal text-[#641B32]">
                  {selectedVariant?.size || sizeOptions[0].size}
                </span>
              </p>
              {sizeOptions.length > 1 ? (
                <div className="flex flex-wrap items-center gap-2">
                  {sizeOptions.map((szOpt) => {
                    const active = selectedVariant?.size === szOpt.size;
                    return (
                      <button
                        key={szOpt.size}
                        type="button"
                        onClick={() => handleSelectSize(szOpt)}
                        className={`cursor-pointer rounded-full border px-3.5 py-1 text-xs font-semibold transition ${
                          active
                            ? "border-[#641B32] bg-[#641B32] text-[#FFF9F2]"
                            : "border-[#D9A0A9]/75 bg-white text-[#3D1023] hover:border-[#641B32]"
                        } ${!szOpt.inStock ? "line-through opacity-55" : ""}`}
                      >
                        {szOpt.size}
                      </button>
                    );
                  })}
                </div>
              ) : (
                <span className="w-fit rounded-full border border-[#D9A0A9]/50 bg-[#FDF7F2] px-3 py-1 text-[11px] font-semibold text-[#3D1023]">
                  {sizeOptions[0].size}
                </span>
              )}
            </div>
          )}

          <div className="flex items-center justify-between gap-4 pt-1">
            <div className="flex items-center gap-3">
              <span className="text-xs font-semibold text-[#3D1023]">
                Quantity:
              </span>
              <div className="flex items-center rounded-full border border-[#D9A0A9]/70 bg-white">
                <button
                  type="button"
                  onClick={() => setQuantity((q) => Math.max(1, q - 1))}
                  className="cursor-pointer px-3 py-1 text-sm font-bold text-[#641B32]"
                >
                  -
                </button>
                <span className="min-w-6 text-center text-xs font-semibold text-[#3D1023]">
                  {clampedQuantity}
                </span>
                <button
                  type="button"
                  onClick={() =>
                    setQuantity((q) =>
                      Math.min(Math.max(1, availableStock), q + 1),
                    )
                  }
                  className="cursor-pointer px-3 py-1 text-sm font-bold text-[#641B32]"
                >
                  +
                </button>
              </div>
            </div>
            <span
              className={`inline-flex items-center gap-1.5 text-xs font-semibold ${
                availableStock <= 0
                  ? "text-red-700"
                  : isLowStock
                    ? "text-amber-700"
                    : "text-emerald-700"
              }`}
            >
              <span
                className={`h-2 w-2 rounded-full ${
                  availableStock <= 0
                    ? "bg-red-600"
                    : isLowStock
                      ? "bg-amber-500"
                      : "bg-emerald-600"
                }`}
              />
              {availableStock <= 0
                ? "Out of Stock"
                : isLowStock
                  ? `Only ${availableStock} left`
                  : `In Stock (${availableStock} available)`}
            </span>
          </div>

          {(supportsSareeTailoring || supportsGift) && (
            <div className="space-y-3">
              {supportsSareeTailoring && (
                <>
                  <div className="flex items-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50/75 px-3.5 py-2 text-xs font-medium text-emerald-900">
                    <span className="inline-flex h-4 w-4 shrink-0 items-center justify-center rounded-full bg-emerald-600 text-[10px] font-bold text-white">
                      <Check className="h-3 w-3" />
                    </span>
                    <span>
                      This saree comes with <strong>FREE Fall and Edging</strong>
                    </span>
                  </div>

                  <div className="space-y-3 rounded-2xl border border-[#D9A0A9]/45 bg-[#FAF5F0]/80 p-4">
                    <div className="flex items-center justify-between gap-2">
                      <p className="text-[11px] font-bold uppercase tracking-[0.14em] text-[#641B32]">
                        MAKE THIS SAREE READY TO WEAR
                      </p>
                      {(readyToWear || matchingBlouse || petticoat || hipIn || waistIn || lengthIn || bustIn || blouseNotes) && (
                        <button
                          type="button"
                          onClick={() => {
                            setReadyToWear("");
                            setHipIn("");
                            setWaistIn("");
                            setLengthIn("");
                            setBustIn("");
                            setMatchingBlouse(false);
                            setBlouseNotes("");
                            setPetticoat(false);
                            setShowMeasureGuide(false);
                            setActionErr("");
                          }}
                          className="cursor-pointer text-[11px] font-semibold text-[#641B32] underline underline-offset-2 hover:text-[#3D1023]"
                        >
                          Clear
                        </button>
                      )}
                    </div>

                    <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                      <button
                        type="button"
                        onClick={() =>
                          setReadyToWear((prev) =>
                            prev === "free_size" ? "" : "free_size",
                          )
                        }
                        className={`flex cursor-pointer items-center justify-between rounded-xl border px-3 py-2.5 text-xs transition ${
                          readyToWear === "free_size"
                            ? "border-[#641B32] bg-[#FFF9F2] ring-1 ring-[#641B32]/25"
                            : "border-[#E5D7CB] bg-white hover:border-[#D9A0A9]"
                        }`}
                      >
                        <span className="flex items-center gap-2 font-medium text-[#3D1023]">
                          <span
                            className={`flex h-4 w-4 items-center justify-center rounded-full border ${
                              readyToWear === "free_size"
                                ? "border-[#641B32] bg-[#641B32]"
                                : "border-[#B99FA8]"
                            }`}
                          >
                            {readyToWear === "free_size" && (
                              <span className="h-1.5 w-1.5 rounded-full bg-white" />
                            )}
                          </span>
                          Free Size
                        </span>
                        <span className="font-bold text-[#641B32]">
                          {formatINR(ADDON_FEES.ready_to_wear_free)}
                        </span>
                      </button>

                      <button
                        type="button"
                        onClick={() =>
                          setReadyToWear((prev) =>
                            prev === "customise" ? "" : "customise",
                          )
                        }
                        className={`flex cursor-pointer items-center justify-between rounded-xl border px-3 py-2.5 text-xs transition ${
                          readyToWear === "customise"
                            ? "border-[#641B32] bg-[#FFF9F2] ring-1 ring-[#641B32]/25"
                            : "border-[#E5D7CB] bg-white hover:border-[#D9A0A9]"
                        }`}
                      >
                        <span className="flex items-center gap-2 font-medium text-[#3D1023]">
                          <span
                            className={`flex h-4 w-4 items-center justify-center rounded-full border ${
                              readyToWear === "customise"
                                ? "border-[#641B32] bg-[#641B32]"
                                : "border-[#B99FA8]"
                            }`}
                          >
                            {readyToWear === "customise" && (
                              <span className="h-1.5 w-1.5 rounded-full bg-white" />
                            )}
                          </span>
                          Customise
                        </span>
                        <span className="font-bold text-[#641B32]">
                          {formatINR(ADDON_FEES.ready_to_wear_custom)}
                        </span>
                      </button>
                    </div>

                    {readyToWear === "customise" && (
                      <div className="space-y-2 rounded-xl border border-[#D9A0A9]/50 bg-white p-3">
                        <div className="grid grid-cols-3 gap-2">
                          <div>
                            <label className="mb-1 block text-[10.5px] font-semibold text-[#5B2A3C]">
                              Hip (in) *
                            </label>
                            <input
                              type="number"
                              min="10"
                              max="90"
                              step="0.5"
                              value={hipIn}
                              onChange={(e) => {
                                setHipIn(e.target.value);
                                if (actionErr) setActionErr("");
                              }}
                              placeholder="Hip (in)"
                              className="w-full rounded-lg border border-[#E5D7CB] bg-[#FFFDF9] px-2.5 py-2 text-xs text-[#3D1023] placeholder:text-[#9E848E] focus:border-[#641B32] focus:bg-white focus:outline-none"
                            />
                          </div>
                          <div>
                            <label className="mb-1 block text-[10.5px] font-semibold text-[#5B2A3C]">
                              Waist (in) *
                            </label>
                            <input
                              type="number"
                              min="10"
                              max="80"
                              step="0.5"
                              value={waistIn}
                              onChange={(e) => {
                                setWaistIn(e.target.value);
                                if (actionErr) setActionErr("");
                              }}
                              placeholder="Waist (in)"
                              className="w-full rounded-lg border border-[#E5D7CB] bg-[#FFFDF9] px-2.5 py-2 text-xs text-[#3D1023] placeholder:text-[#9E848E] focus:border-[#641B32] focus:bg-white focus:outline-none"
                            />
                          </div>
                          <div>
                            <label className="mb-1 block text-[10.5px] font-semibold text-[#5B2A3C]">
                              Length (in) *
                            </label>
                            <input
                              type="number"
                              min="20"
                              max="70"
                              step="0.5"
                              value={lengthIn}
                              onChange={(e) => {
                                setLengthIn(e.target.value);
                                if (actionErr) setActionErr("");
                              }}
                              placeholder="Length (in)"
                              className="w-full rounded-lg border border-[#E5D7CB] bg-[#FFFDF9] px-2.5 py-2 text-xs text-[#3D1023] placeholder:text-[#9E848E] focus:border-[#641B32] focus:bg-white focus:outline-none"
                            />
                          </div>
                        </div>

                        <div className="flex flex-wrap items-center justify-between gap-2 text-[10.5px] text-[#7B616A]">
                          <span>*Measurements captured with item in order bill</span>
                          <button
                            type="button"
                            onClick={() => setShowMeasureGuide((v) => !v)}
                            className="cursor-pointer font-semibold text-[#641B32] underline underline-offset-2"
                          >
                            {showMeasureGuide ? "Hide Guide" : "How to measure"}
                          </button>
                        </div>

                        {showMeasureGuide && (
                          <div className="rounded-lg border border-[#E5D7CB] bg-[#FAF5F0] p-2.5 text-[11px] leading-relaxed text-[#5B2A3C]">
                            <p>
                              <strong>Waist (in):</strong> Measure comfortably around where you drape your saree (approx. 1 inch below navel).
                            </p>
                            <p>
                              <strong>Hip (in):</strong> Measure horizontally around the fullest part of your hips.
                            </p>
                            <p>
                              <strong>Length (in):</strong> Measure vertically from your drape waist down to floor/heel height.
                            </p>
                          </div>
                        )}
                      </div>
                    )}

                    <div className="space-y-2 border-t border-[#EADCD0] pt-2.5">
                      {supportsBlouse && (
                        <div className="space-y-2">
                          <label
                            className={`flex cursor-pointer items-center justify-between rounded-xl border px-3 py-2 text-xs transition ${
                              matchingBlouse
                                ? "border-[#641B32] bg-white shadow-xs"
                                : "border-[#E5D7CB] bg-white/80 hover:border-[#D9A0A9]"
                            }`}
                          >
                            <span className="flex items-center gap-2 font-medium text-[#3D1023]">
                              <input
                                type="checkbox"
                                checked={matchingBlouse}
                                onChange={(e) => setMatchingBlouse(e.target.checked)}
                                className="h-4 w-4 rounded accent-[#641B32]"
                              />
                              Custom Tailored Blouse
                            </span>
                            <span className="font-bold text-[#641B32]">
                              +{formatINR(ADDON_FEES.matching_blouse)}
                            </span>
                          </label>
                          {matchingBlouse && (
                            <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
                              <input
                                type="number"
                                min="24"
                                max="60"
                                step="0.5"
                                value={bustIn}
                                onChange={(e) => setBustIn(e.target.value)}
                                placeholder="Bust (in)"
                                className="rounded-xl border border-[#D9A0A9]/60 bg-white px-3 py-2 text-xs text-[#3D1023] placeholder:text-[#9E848E] focus:border-[#641B32] focus:outline-none"
                              />
                              <input
                                type="text"
                                value={blouseNotes}
                                onChange={(e) => setBlouseNotes(e.target.value)}
                                placeholder="Neckline / sleeve stitching notes"
                                className="sm:col-span-2 rounded-xl border border-[#D9A0A9]/60 bg-white px-3 py-2 text-xs text-[#3D1023] placeholder:text-[#9E848E] focus:border-[#641B32] focus:outline-none"
                              />
                            </div>
                          )}
                        </div>
                      )}

                      {supportsPetticoat && (
                        <label
                          className={`flex cursor-pointer items-center justify-between rounded-xl border px-3 py-2 text-xs transition ${
                            petticoat
                              ? "border-[#641B32] bg-white shadow-xs"
                              : "border-[#E5D7CB] bg-white/80 hover:border-[#D9A0A9]"
                          }`}
                        >
                          <span className="flex items-center gap-2 font-medium text-[#3D1023]">
                            <input
                              type="checkbox"
                              checked={petticoat}
                              onChange={(e) => setPetticoat(e.target.checked)}
                              className="h-4 w-4 rounded accent-[#641B32]"
                            />
                            Cotton Satin Petticoat
                          </span>
                          <span className="font-bold text-[#641B32]">
                            +{formatINR(ADDON_FEES.petticoat)}
                          </span>
                        </label>
                      )}
                    </div>
                  </div>
                </>
              )}

              {supportsGift && (
                <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
                  <label
                    className={`flex cursor-pointer items-center justify-between gap-1.5 rounded-xl border px-3 py-2.5 text-xs transition ${
                      giftWrap
                        ? "border-[#C39A52] bg-[#FFF9F2] shadow-xs"
                        : "border-[#E5D7CB] bg-[#FAF5F0]/70 hover:border-[#D9A0A9]"
                    }`}
                  >
                    <span className="flex items-center gap-2 font-medium text-[#3D1023]">
                      <input
                        type="checkbox"
                        checked={giftWrap}
                        onChange={(e) => setGiftWrap(e.target.checked)}
                        className="h-4 w-4 rounded accent-[#C39A52]"
                      />
                      Gift Wrap
                    </span>
                    <span className="font-bold text-[#641B32]">
                      {formatINR(ADDON_FEES.gift_wrap)}
                    </span>
                  </label>

                  <label
                    className={`flex cursor-pointer items-center justify-between gap-1.5 rounded-xl border px-3 py-2.5 text-xs transition ${
                      toteBag
                        ? "border-[#C39A52] bg-[#FFF9F2] shadow-xs"
                        : "border-[#E5D7CB] bg-[#FAF5F0]/70 hover:border-[#D9A0A9]"
                    }`}
                  >
                    <span className="flex items-center gap-2 font-medium text-[#3D1023]">
                      <input
                        type="checkbox"
                        checked={toteBag}
                        onChange={(e) => setToteBag(e.target.checked)}
                        className="h-4 w-4 rounded accent-[#C39A52]"
                      />
                      Tote Bag
                    </span>
                    <span className="font-bold text-[#641B32]">
                      {formatINR(ADDON_FEES.tote_bag)}
                    </span>
                  </label>

                  <label
                    className={`flex cursor-pointer items-center justify-between gap-1.5 rounded-xl border px-3 py-2.5 text-xs transition ${
                      giftBox
                        ? "border-[#C39A52] bg-[#FFF9F2] shadow-xs"
                        : "border-[#E5D7CB] bg-[#FAF5F0]/70 hover:border-[#D9A0A9]"
                    }`}
                  >
                    <span className="flex items-center gap-2 font-medium text-[#3D1023]">
                      <input
                        type="checkbox"
                        checked={giftBox}
                        onChange={(e) => setGiftBox(e.target.checked)}
                        className="h-4 w-4 rounded accent-[#C39A52]"
                      />
                      Gift Box
                    </span>
                    <span className="font-bold text-[#641B32]">
                      {formatINR(ADDON_FEES.gift_box)}
                    </span>
                  </label>
                </div>
              )}

              <p className="text-[11px] text-[#7B616A]">
                Item-wise total (with add-ons &amp; privilege coupons like{" "}
                <span className="font-semibold text-[#641B32]">TAANTIRA10</span>
                ) calculates inside Shopping Bag &amp; Checkout.
              </p>
            </div>
          )}

          <div className="flex flex-col gap-2.5 pt-1">
            <button
              type="button"
              disabled={availableStock <= 0}
              onClick={() => handleBagAction(false)}
              className={`flex w-full cursor-pointer items-center justify-center gap-2 rounded-full px-5 py-3 text-xs font-bold uppercase tracking-[0.08em] shadow-sm transition disabled:cursor-not-allowed disabled:opacity-50 sm:text-sm ${
                justAddedCart
                  ? "bg-emerald-700 text-white"
                  : "bg-[#641B32] text-[#FFF9F2] hover:bg-[#3D1023]"
              }`}
            >
              {justAddedCart ? (
                <Check className="h-4 w-4" />
              ) : (
                <ShoppingCart className="h-4 w-4" />
              )}
              <span>
                {justAddedCart
                  ? "Added to Cart"
                  : hasAnyAddonSelected
                    ? "ADD TO CART WITH SELECTED ADDONS"
                    : "ADD TO CART"}
              </span>
            </button>
            <button
              type="button"
              disabled={availableStock <= 0}
              onClick={() => handleBagAction(true)}
              className="flex w-full cursor-pointer items-center justify-center gap-2 rounded-full border border-[#C39A52] bg-[#FFF9F2] px-4 py-2.5 text-xs font-semibold uppercase tracking-[0.08em] text-[#3D1023] transition hover:bg-[#F5E7E8] disabled:cursor-not-allowed disabled:opacity-50 sm:text-sm"
            >
              <Zap className="h-4 w-4 text-[#C39A52]" />
              <span>Buy Now</span>
            </button>
          </div>

          <button
            type="button"
            onClick={handleToggleWishlist}
            className={`flex w-full cursor-pointer items-center justify-center gap-2 rounded-full border px-4 py-2 text-xs font-semibold transition ${
              wishlisted
                ? "border-[#641B32] bg-[#F5E7E8] text-[#641B32]"
                : "border-[#D9A0A9]/60 bg-white text-[#3D1023] hover:bg-[#F5E7E8]"
            }`}
          >
            <Heart
              className={`h-3.5 w-3.5 ${wishlisted ? "fill-[#641B32] text-[#641B32]" : ""}`}
            />
            <span>{wishlisted ? "Saved in Wishlist" : "Add to Wishlist"}</span>
          </button>

          {actionMsg && (
            <Alert
              severity="success"
              action={
                <Link
                  to={
                    actionMsg.includes("wishlist")
                      ? isAuthenticated
                        ? "/account/wishlist"
                        : "/wishlist"
                      : "/cart"
                  }
                  className="text-xs font-bold text-emerald-900 underline"
                >
                  {actionMsg.includes("wishlist")
                    ? "View Wishlist"
                    : "View Cart"}
                </Link>
              }
            >
              {actionMsg}
            </Alert>
          )}
          {actionErr && <Alert severity="error">{actionErr}</Alert>}

          <form
            onSubmit={handlePincodeCheck}
            className="flex items-center gap-2 rounded-xl border border-[#D9A0A9]/50 bg-[#FDF7F2] px-3 py-2"
          >
            <Truck className="h-4 w-4 shrink-0 text-[#641B32]" />
            <span className="hidden text-xs font-medium text-[#3D1023] sm:inline">
              Check Delivery
            </span>
            <input
              type="text"
              maxLength={6}
              value={pincode}
              onChange={(e) => setPincode(e.target.value)}
              placeholder="Enter your PIN code"
              className="min-w-0 flex-1 rounded-full border border-[#D9A0A9]/60 bg-white px-3 py-1.5 text-xs text-[#3D1023] placeholder-[#641B32]/50 focus:border-[#641B32] focus:outline-none"
            />
            <button
              type="submit"
              className="shrink-0 cursor-pointer rounded-full bg-[#3D1023] px-4 py-1.5 text-xs font-semibold text-[#FFF9F2] transition hover:bg-[#641B32]"
            >
              Check
            </button>
          </form>
          {pincodeErr && (
            <p className="text-xs font-medium text-red-700">{pincodeErr}</p>
          )}
          {pincodeInfo && (
            <p className="rounded-xl bg-[#FDF7F2] px-3 py-2 text-xs text-[#3D1023]">
              <strong className="text-[#641B32]">
                {pincodeInfo.zone_name} ({pincodeInfo.pincode}):
              </strong>{" "}
              Delivery within{" "}
              {pincodeInfo.estimated_hours <= 24 ? "24 hours" : "3–4 days"} ·{" "}
              {pincodeInfo.cod_available ? "COD & UPI Available" : "Prepaid"}
            </p>
          )}

          <div className="grid grid-cols-4 gap-2 border-b border-[#D9A0A9]/30 pb-4 pt-1 text-center text-[10px] leading-tight text-[#3D1023]">
            <div className="flex flex-col items-center gap-1">
              <Gift className="h-4 w-4 text-[#641B32]" />
              <span>Free Shipping Above ₹2,999</span>
            </div>
            <div className="flex flex-col items-center gap-1">
              <RotateCcw className="h-4 w-4 text-[#641B32]" />
              <span>Easy Returns</span>
            </div>
            <div className="flex flex-col items-center gap-1">
              <ShieldCheck className="h-4 w-4 text-[#641B32]" />
              <span>Secure Payments</span>
            </div>
            <div className="flex flex-col items-center gap-1">
              <Award className="h-4 w-4 text-[#641B32]" />
              <span>Authentic Handloom</span>
            </div>
          </div>

          <div>
            <div className="flex flex-wrap gap-5 border-b border-[#D9A0A9]/35 text-xs font-semibold">
              {[
                { key: "details", label: "Product Details" },
                { key: "fabric", label: "Fabric & Care" },
                { key: "delivery", label: "Delivery & Returns" },
              ].map((t) => (
                <button
                  key={t.key}
                  type="button"
                  onClick={() => setActiveTab(t.key)}
                  className={`cursor-pointer pb-2.5 transition ${
                    activeTab === t.key
                      ? "border-b-2 border-[#641B32] text-[#641B32]"
                      : "text-[#3D1023]/65 hover:text-[#641B32]"
                  }`}
                >
                  {t.label}
                </button>
              ))}
              <Link
                to={`/products/${product.slug}/reviews`}
                className="pb-2.5 text-[#A83F5E] transition hover:text-[#641B32] hover:underline"
              >
                Reviews &amp; Q&amp;A
              </Link>
            </div>

            <div className="pt-3 text-xs leading-relaxed text-[#3D1023]/90">
              {activeTab === "details" && (
                <div className="flex flex-col gap-3">
                  <p>{product.description}</p>
                  {product.story && (
                    <p className="italic text-[#641B32]/85">{product.story}</p>
                  )}
                  <div className="grid grid-cols-2 gap-2.5 rounded-xl border border-[#D9A0A9]/30 bg-white p-3">
                    <div>
                      <span className="block text-[10px] uppercase tracking-wider text-[#A83F5E]">
                        Category
                      </span>
                      <span className="font-semibold text-[#3D1023]">
                        {mainCategory.name}
                      </span>
                    </div>
                    {!isJewellery && subCategory?.name && (
                      <div>
                        <span className="block text-[10px] uppercase tracking-wider text-[#A83F5E]">
                          Subcategory
                        </span>
                        <span className="font-semibold text-[#3D1023]">
                          {subCategory.name}
                        </span>
                      </div>
                    )}
                    <div>
                      <span className="block text-[10px] uppercase tracking-wider text-[#A83F5E]">
                        Fabric / Material
                      </span>
                      <span className="font-semibold text-[#3D1023]">
                        {product.fabric}
                      </span>
                    </div>
                    <div>
                      <span className="block text-[10px] uppercase tracking-wider text-[#A83F5E]">
                        Selected Shade
                      </span>
                      <span className="font-semibold text-[#3D1023]">
                        {selectedVariant?.color_name || "Standard"}
                      </span>
                    </div>
                    <div>
                      <span className="block text-[10px] uppercase tracking-wider text-[#A83F5E]">
                        Size / Drape
                      </span>
                      <span className="font-semibold text-[#3D1023]">
                        {selectedVariant?.size || "Free Size"}
                      </span>
                    </div>
                    <div>
                      <span className="block text-[10px] uppercase tracking-wider text-[#A83F5E]">
                        SKU
                      </span>
                      <span className="font-semibold text-[#3D1023]">
                        {selectedVariant?.sku || product.sku}
                      </span>
                    </div>
                    {product.occasion && (
                      <div>
                        <span className="block text-[10px] uppercase tracking-wider text-[#A83F5E]">
                          Occasion
                        </span>
                        <span className="font-semibold text-[#3D1023]">
                          {product.occasion}
                        </span>
                      </div>
                    )}
                    {product.country_of_origin && (
                      <div>
                        <span className="block text-[10px] uppercase tracking-wider text-[#A83F5E]">
                          Origin
                        </span>
                        <span className="font-semibold text-[#3D1023]">
                          {product.country_of_origin}
                        </span>
                      </div>
                    )}
                  </div>
                </div>
              )}

              {activeTab === "fabric" && (
                <div className="flex flex-col gap-2">
                  <p>
                    <strong>Material:</strong> {product.fabric}
                  </p>
                  {product.length_width && (
                    <p>
                      <strong>Dimensions:</strong> {product.length_width}
                    </p>
                  )}
                  {product.manufacturing_info && (
                    <p>
                      <strong>Craftsmanship:</strong>{" "}
                      {product.manufacturing_info}
                    </p>
                  )}
                  <p>
                    <strong>Care Guide:</strong>{" "}
                    {product.wash_care ||
                      "Dry clean recommended. Store folded in soft unbleached muslin."}
                  </p>
                </div>
              )}

              {activeTab === "delivery" && (
                <div className="flex flex-col gap-2">
                  <p>
                    Insured doorstep delivery across India with live OTP handoff
                    verification.
                  </p>
                  <p>
                    {product.return_policy ||
                      "Complimentary shipping on orders above ₹2,999. 7-day easy return on uncustomized items."}
                  </p>
                </div>
              )}
            </div>
          </div>
        </div>

        <aside className="rounded-2xl border border-[#C39A52]/40 bg-[#FDF8F2] p-5 shadow-sm lg:col-span-3">
          <div className="text-center">
            <h2 className="font-serif text-lg font-bold text-[#3D1023]">
              Complete Your Look
            </h2>
            <p className="text-xs text-[#A83F5E]">
              {isJewellery ? "Curated Saree Pairings" : "Matching Jewellery"}
            </p>
          </div>

          <div className="mt-4 flex flex-col gap-3">
            {matchingProductsList.length > 0 ? (
              matchingProductsList.slice(0, 3).map((item) => {
                const jewelImage = item.images?.[0]?.image_url || null;
                const jewelPrice =
                  item.variants?.[0]?.price_override ||
                  item.sale_price ||
                  item.base_price;
                return (
                  <div
                    key={item.id}
                    className="flex items-center gap-3 rounded-xl border border-[#D9A0A9]/45 bg-white p-2.5 shadow-sm transition hover:border-[#641B32]/50"
                  >
                    <Link
                      to={`/products/${item.slug}`}
                      className="flex h-14 w-14 shrink-0 items-center justify-center overflow-hidden rounded-lg border border-[#D9A0A9]/40 bg-[#FFF9F2] text-[#C39A52]"
                    >
                      {jewelImage ? (
                        <img
                          src={jewelImage}
                          alt={item.name}
                          className="h-full w-full object-cover"
                        />
                      ) : (
                        <Gem className="h-5 w-5" />
                      )}
                    </Link>
                    <div className="min-w-0 flex-1">
                      <Link
                        to={`/products/${item.slug}`}
                        className="block truncate text-xs font-bold text-[#3D1023] hover:text-[#641B32]"
                      >
                        {item.name}
                      </Link>
                      <p className="truncate text-[11px] text-[#641B32]/80">
                        {item.fabric}
                      </p>
                      <p className="mt-0.5 text-xs font-bold text-[#641B32]">
                        {formatINR(jewelPrice)}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => handleAddMatchingItem(item)}
                      aria-label={`Add ${item.name} to bag`}
                      className="flex h-8 w-8 shrink-0 cursor-pointer items-center justify-center rounded-lg bg-[#641B32] text-[#FFF9F2] transition hover:bg-[#3D1023]"
                    >
                      <ShoppingBag className="h-4 w-4" />
                    </button>
                  </div>
                );
              })
            ) : (
              <div className="rounded-xl border border-[#D9A0A9]/45 bg-white p-4 text-center text-xs text-[#641B32]/85">
                <p>
                  {isJewellery
                    ? "Explore curated heritage silk sarees to complete your festive ensemble."
                    : "Explore live pieces inside our Heritage Jewellery capsule."}
                </p>
                <Link
                  to={
                    isJewellery
                      ? "/collections/sarees"
                      : "/collections/jewellery"
                  }
                  className="mt-2 inline-block font-semibold text-[#641B32] underline"
                >
                  {isJewellery ? "Browse Sarees" : "Explore Jewellery"}
                </Link>
              </div>
            )}
          </div>
        </aside>
      </div>

      {detail.similar_products?.length > 0 && (
        <section>
          <h2 className="mb-4 font-serif text-2xl font-bold text-[#3D1023]">
            More in {subCategory?.name || mainCategory?.name}
          </h2>
          <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-4">
            {detail.similar_products.map((sp) => (
              <ProductCard
                key={sp.id}
                product={sp}
                onToggleWishlist={toggleWishlist}
                onQuickAddToCart={handleQuickAddRelated}
                isWishlisted={wishlistedIds.has(Number(sp.id))}
              />
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
