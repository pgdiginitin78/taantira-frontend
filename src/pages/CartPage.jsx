import { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useForm, Controller } from "react-hook-form";
import { yupResolver } from "@hookform/resolvers/yup";
import { Button, TextField, Alert, Checkbox, FormControlLabel } from "@mui/material";
import { Trash2, Heart, Tag, ArrowRight, ShoppingBag, Sparkles } from "lucide-react";
import api from "../services/api";
import { useCartStore } from "../store/useCartStore";
import { useAuthStore } from "../store/useAuthStore";
import { useAuthModalStore } from "../store/useAuthModalStore";
import { couponApplyValidationSchema } from "../validations/schemas";
import { formatINR } from "../utils/formatters";
import { getPreferredVariantImage } from "../utils/galleryAngles";
import { ADDON_FEES, getMeasurementEntries, getSelectedAddonList } from "../utils/addons";

export default function CartPage() {
  const navigate = useNavigate();
  const isAuthenticated = useAuthStore((s) => s.isAuthenticated);
  const openAuthModal = useAuthModalStore((s) => s.openAuthModal);
  const {
    items,
    summary,
    fetchCart,
    updateQty,
    updateItemOptions,
    removeItem,
    moveToWishlist,
    applyCoupon,
    removeCoupon,
  } = useCartStore();
  const [couponMsg, setCouponMsg] = useState("");
  const [couponErr, setCouponErr] = useState("");
  const [availableCoupons, setAvailableCoupons] = useState([]);
  const [togglingItemKey, setTogglingItemKey] = useState("");

  const {
    control,
    handleSubmit,
    setValue,
    reset,
    formState: { errors, isSubmitting },
  } = useForm({
    resolver: yupResolver(couponApplyValidationSchema),
    defaultValues: { code: "" },
  });

  useEffect(() => {
    fetchCart();
    api
      .get("/coupons/active")
      .then((res) => setAvailableCoupons(res.data?.data || []))
      .catch(() => {});
  }, [isAuthenticated, fetchCart]);

  const applyCodeDirectly = async (codeValue) => {
    const cleanCode = String(codeValue || "").trim().toUpperCase();
    if (!cleanCode) return;
    if (!isAuthenticated) {
      setCouponErr("Please sign in to apply privilege coupon codes.");
      return;
    }
    setCouponErr("");
    setCouponMsg("");
    try {
      await applyCoupon(cleanCode);
      setCouponMsg(`Privilege code ${cleanCode} applied.`);
      reset();
    } catch (err) {
      setCouponErr(err.response?.data?.message || "Unable to apply coupon.");
    }
  };

  const onApplyCoupon = async (values) => applyCodeDirectly(values.code);

  const handleToggleAddon = async (item, optionKey, checked) => {
    const existing = item.custom_options_json || item.custom_options || {};
    const nextOptions = {
      ...existing,
      [optionKey]: checked,
    };
    setTogglingItemKey(`${item.id}-${optionKey}`);
    try {
      await updateItemOptions(item.id, nextOptions);
    } catch {
      void 0;
    } finally {
      setTogglingItemKey("");
    }
  };

  const handleRemoveCoupon = async () => {
    if (!isAuthenticated) return;
    await removeCoupon();
    setCouponMsg("");
    setCouponErr("");
  };

  return (
    <div className="mx-auto max-w-[1440px] px-4 py-10 sm:px-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <h1 className="font-serif text-3xl font-bold text-[#3D1023]">
          Shopping Bag (
          {items.reduce((sum, i) => sum + Number(i.quantity || 1), 0)})
        </h1>
        {!isAuthenticated && (
          <button
            type="button"
            onClick={() => openAuthModal("login", "/cart")}
            className="inline-flex cursor-pointer items-center gap-2 rounded-full border border-[#641B32]/40 bg-white px-4 py-2 text-xs font-semibold text-[#641B32] hover:bg-[#F5E7E8]"
          >
            Sign In to Sync Bag &amp; Apply Offers
          </button>
        )}
      </div>

      {items.length === 0 ? (
        <div className="mt-8 rounded-3xl border border-[#D9A0A9]/40 bg-white p-12 text-center shadow-sm">
          <ShoppingBag className="mx-auto h-10 w-10 text-[#D9A0A9]" />
          <p className="mt-3 text-base font-medium text-[#3D1023]">
            Your shopping bag is currently empty.
          </p>
          <div className="mt-5 flex flex-wrap items-center justify-center gap-3">
            <Link
              to="/collections/all"
              className="inline-flex items-center gap-2 rounded-full bg-[#641B32] px-6 py-2.5 text-xs font-semibold text-[#FFF9F2]"
            >
              Explore Collections <ArrowRight className="h-4 w-4" />
            </Link>
            {!isAuthenticated && (
              <button
                type="button"
                onClick={() => openAuthModal("login", "/cart")}
                className="inline-flex cursor-pointer items-center gap-2 rounded-full border border-[#641B32] px-6 py-2.5 text-xs font-semibold text-[#641B32]"
              >
                Sign In
              </button>
            )}
          </div>
        </div>
      ) : (
        <div className="mt-8 grid grid-cols-1 gap-8 lg:grid-cols-12">
          <div className="space-y-4 lg:col-span-8">
            {items.map((item) => {
              const product = item.product || {};
              const variant = item.variant || {};
              const line = (summary.lineItems || []).find(
                (l) => l.cart_item_id === item.id,
              );
              const imgUrl =
                line?.image_url ||
                getPreferredVariantImage(product, variant) ||
                "/assets/products/saree-burgundy.jpg";
              const custom = item.custom_options_json || item.custom_options || {};
              const cat = product.primaryCategory || {};
              const supportsBlouse = Boolean(
                cat.supports_blouse_option || cat.parent?.supports_blouse_option,
              );
              const supportsPetticoat = Boolean(
                cat.supports_petticoat_option ||
                  cat.parent?.supports_petticoat_option,
              );
              const supportsGift =
                cat.supports_gift_options !== false &&
                cat.parent?.supports_gift_options !== false;
              const selectedAddons = getSelectedAddonList(custom);
              const capturedMeasurements = getMeasurementEntries(custom);
              const qty = Number(item.quantity || 1);

              return (
                <div
                  key={item.id}
                  className="flex flex-col gap-4 rounded-2xl border border-[#D9A0A9]/40 bg-white p-4 shadow-sm sm:flex-row"
                >
                  <Link
                    to={`/products/${product.slug}`}
                    className="h-36 w-28 shrink-0 overflow-hidden rounded-xl bg-[#F5E7E8]"
                  >
                    <img
                      src={imgUrl}
                      alt={product.name}
                      className="h-full w-full object-cover object-top"
                    />
                  </Link>
                  <div className="flex flex-1 flex-col justify-between">
                    <div className="flex flex-wrap items-start justify-between gap-3">
                      <div className="min-w-0 flex-1">
                        <Link
                          to={`/products/${product.slug}`}
                          className="text-base font-semibold text-[#3D1023] hover:text-[#641B32]"
                        >
                          {product.name}
                        </Link>
                        <p className="mt-0.5 text-xs text-[#641B32]/75">
                          Size: {variant.size} &bull; Shade:{" "}
                          {variant.color_name} &bull; SKU: {variant.sku}
                        </p>

                        {selectedAddons.length > 0 && (
                          <div className="mt-2 flex flex-wrap gap-1.5 text-[11px] font-medium text-[#641B32]">
                            {selectedAddons.map((addon) => (
                              <span
                                key={addon.key}
                                className="inline-flex items-center gap-1 rounded-full border border-[#C39A52]/40 bg-[#FDF7F2] px-2.5 py-0.5"
                              >
                                <Sparkles className="h-3 w-3 text-[#C39A52]" />
                                {addon.label} (+{formatINR(addon.price)})
                              </span>
                            ))}
                          </div>
                        )}

                        {capturedMeasurements.length > 0 && (
                          <div className="mt-2 rounded-lg border border-[#EADCD0] bg-[#FAF5F0] px-2.5 py-1.5 text-[11px] text-[#3D1023]">
                            <span className="font-bold text-[#641B32]">
                              Captured Measurements:
                            </span>{" "}
                            {capturedMeasurements
                              .map((m) => `${m.label}: ${m.value}`)
                              .join(" · ")}
                          </div>
                        )}

                        {custom.blouse_stitching_notes && (
                          <p className="mt-1.5 text-[11px] text-[#6F545E]">
                            Tailoring Notes: {custom.blouse_stitching_notes}
                          </p>
                        )}

                        {(supportsBlouse || supportsPetticoat || supportsGift) && (
                          <div className="mt-2.5 rounded-xl border border-[#F0E2DE] bg-[#FFFDF9] px-3 py-2">
                            <p className="text-[10px] font-bold uppercase tracking-wider text-[#8E6528]">
                              Tailoring &amp; Gifting Add-ons (Per Piece)
                            </p>
                            {(supportsBlouse || supportsPetticoat) && (
                              <div className="mt-1.5 flex flex-wrap items-center gap-1.5 text-[11px]">
                                <span className="font-semibold text-[#5B2A3C]">
                                  Ready-to-Wear:
                                </span>
                                {[
                                  { value: null, label: "None" },
                                  {
                                    value: "free_size",
                                    label: `Free Size (+${formatINR(ADDON_FEES.ready_to_wear_free)})`,
                                  },
                                  {
                                    value: "customise",
                                    label: `Customise (+${formatINR(ADDON_FEES.ready_to_wear_custom)})`,
                                  },
                                ].map((opt) => {
                                  const active =
                                    (custom.ready_to_wear || null) === opt.value;
                                  return (
                                    <button
                                      key={opt.label}
                                      type="button"
                                      disabled={Boolean(togglingItemKey)}
                                      onClick={() =>
                                        handleToggleAddon(
                                          item,
                                          "ready_to_wear",
                                          opt.value,
                                        )
                                      }
                                      className={`cursor-pointer rounded-full border px-2.5 py-0.5 font-medium transition ${
                                        active
                                          ? "border-[#641B32] bg-[#641B32] text-white"
                                          : "border-[#E5D7CB] bg-white text-[#3D1023] hover:border-[#641B32]"
                                      }`}
                                    >
                                      {opt.label}
                                    </button>
                                  );
                                })}
                              </div>
                            )}
                            {(supportsBlouse || supportsPetticoat) &&
                              custom.ready_to_wear === "customise" && (
                                <div className="mt-2 grid grid-cols-3 gap-2">
                                  {[
                                    { key: "hip_in", label: "Hip (in)" },
                                    { key: "waist_in", label: "Waist (in)" },
                                    { key: "length_in", label: "Length (in)" },
                                  ].map((fld) => (
                                    <input
                                      key={`${item.id}-${fld.key}-${custom.measurements?.[fld.key] || ""}`}
                                      type="number"
                                      min="10"
                                      max="90"
                                      step="0.5"
                                      defaultValue={
                                        custom.measurements?.[fld.key] || ""
                                      }
                                      placeholder={fld.label}
                                      onKeyDown={(e) => {
                                        if (e.key === "Enter") {
                                          e.preventDefault();
                                          e.currentTarget.blur();
                                        }
                                      }}
                                      onBlur={(e) => {
                                        const nextVal = e.target.value.trim();
                                        const prevVal =
                                          custom.measurements?.[fld.key] || "";
                                        if (nextVal !== prevVal) {
                                          handleToggleAddon(item, "measurements", {
                                            ...(custom.measurements || {}),
                                            [fld.key]: nextVal || null,
                                          });
                                        }
                                      }}
                                      className="w-full rounded-lg border border-[#D9A0A9]/60 bg-white px-2.5 py-1 text-[11px] text-[#3D1023] placeholder:text-[#9E848E] focus:border-[#641B32] focus:outline-none"
                                    />
                                  ))}
                                </div>
                              )}
                            <div className="mt-1 flex flex-wrap gap-x-3 gap-y-0.5">
                              {supportsBlouse && (
                                <FormControlLabel
                                  control={
                                    <Checkbox
                                      size="small"
                                      checked={Boolean(custom.matching_blouse)}
                                      disabled={Boolean(togglingItemKey)}
                                      onChange={(e) =>
                                        handleToggleAddon(
                                          item,
                                          "matching_blouse",
                                          e.target.checked,
                                        )
                                      }
                                    />
                                  }
                                  label={
                                    <span className="text-[11px]">
                                      Custom Blouse (+{formatINR(ADDON_FEES.matching_blouse)})
                                    </span>
                                  }
                                />
                              )}
                              {supportsPetticoat && (
                                <FormControlLabel
                                  control={
                                    <Checkbox
                                      size="small"
                                      checked={Boolean(custom.petticoat)}
                                      disabled={Boolean(togglingItemKey)}
                                      onChange={(e) =>
                                        handleToggleAddon(
                                          item,
                                          "petticoat",
                                          e.target.checked,
                                        )
                                      }
                                    />
                                  }
                                  label={
                                    <span className="text-[11px]">
                                      Cotton Petticoat (+{formatINR(ADDON_FEES.petticoat)})
                                    </span>
                                  }
                                />
                              )}
                              {supportsGift && (
                                <>
                                  <FormControlLabel
                                    control={
                                      <Checkbox
                                        size="small"
                                        checked={Boolean(custom.gift_wrap)}
                                        disabled={Boolean(togglingItemKey)}
                                        onChange={(e) =>
                                          handleToggleAddon(
                                            item,
                                            "gift_wrap",
                                            e.target.checked,
                                          )
                                        }
                                      />
                                    }
                                    label={
                                      <span className="text-[11px]">
                                        Gift Wrap (+{formatINR(ADDON_FEES.gift_wrap)})
                                      </span>
                                    }
                                  />
                                  <FormControlLabel
                                    control={
                                      <Checkbox
                                        size="small"
                                        checked={Boolean(custom.tote_bag)}
                                        disabled={Boolean(togglingItemKey)}
                                        onChange={(e) =>
                                          handleToggleAddon(
                                            item,
                                            "tote_bag",
                                            e.target.checked,
                                          )
                                        }
                                      />
                                    }
                                    label={
                                      <span className="text-[11px]">
                                        Tote Bag (+{formatINR(ADDON_FEES.tote_bag)})
                                      </span>
                                    }
                                  />
                                  <FormControlLabel
                                    control={
                                      <Checkbox
                                        size="small"
                                        checked={Boolean(custom.gift_box)}
                                        disabled={Boolean(togglingItemKey)}
                                        onChange={(e) =>
                                          handleToggleAddon(
                                            item,
                                            "gift_box",
                                            e.target.checked,
                                          )
                                        }
                                      />
                                    }
                                    label={
                                      <span className="text-[11px]">
                                        Keepsake Box (+{formatINR(ADDON_FEES.gift_box)})
                                      </span>
                                    }
                                  />
                                </>
                              )}
                            </div>
                          </div>
                        )}
                      </div>
                      <div className="shrink-0 text-right">
                        <p className="text-base font-bold text-[#641B32]">
                          {formatINR(line?.line_subtotal || 0)}
                        </p>
                        {line?.addon_fee > 0 && (
                          <p className="mt-0.5 text-[11px] text-[#6F545E]">
                            Base {formatINR(line.base_unit_price)} + Extras{" "}
                            {formatINR(line.addon_fee)}
                            {qty > 1 ? ` × ${qty}` : ""}
                          </p>
                        )}
                      </div>
                    </div>

                    <div className="mt-4 flex flex-wrap items-center justify-between gap-3 border-t border-[#F5E7E8] pt-3">
                      <div className="flex items-center rounded-lg border border-[#D9A0A9]/60">
                        <button
                          type="button"
                          onClick={() =>
                            item.quantity > 1 &&
                            updateQty(item.id, item.quantity - 1)
                          }
                          className="cursor-pointer px-3 py-1 text-sm font-bold text-[#641B32]"
                        >
                          -
                        </button>
                        <span className="px-2.5 text-xs font-semibold">
                          {item.quantity}
                        </span>
                        <button
                          type="button"
                          onClick={() => updateQty(item.id, item.quantity + 1)}
                          className="cursor-pointer px-3 py-1 text-sm font-bold text-[#641B32]"
                        >
                          +
                        </button>
                      </div>

                      <div className="flex items-center gap-4 text-xs">
                        <button
                          type="button"
                          onClick={() => moveToWishlist(item.id)}
                          className="inline-flex cursor-pointer items-center gap-1 font-medium text-[#641B32] hover:text-[#A83F5E]"
                        >
                          <Heart className="h-3.5 w-3.5" /> Save to Wishlist
                        </button>
                        <button
                          type="button"
                          onClick={() => removeItem(item.id)}
                          className="inline-flex cursor-pointer items-center gap-1 font-medium text-red-700 hover:underline"
                        >
                          <Trash2 className="h-3.5 w-3.5" /> Remove
                        </button>
                      </div>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>

          <div className="space-y-5 lg:col-span-4">
            <div className="rounded-2xl border border-[#D9A0A9]/40 bg-white p-6 shadow-sm">
              <h2 className="flex items-center gap-2 text-base font-bold text-[#3D1023]">
                <Tag className="h-4 w-4 text-[#C39A52]" /> Apply Privilege Code
              </h2>
              <form
                onSubmit={handleSubmit(onApplyCoupon)}
                className="mt-3 flex gap-2"
              >
                <Controller
                  name="code"
                  control={control}
                  render={({ field }) => (
                    <TextField
                      {...field}
                      size="small"
                      fullWidth
                      placeholder="e.g. TAANTIRA10"
                      error={Boolean(errors.code)}
                      helperText={errors.code?.message}
                    />
                  )}
                />
                <Button
                  type="submit"
                  variant="outlined"
                  color="primary"
                  disabled={isSubmitting}
                >
                  Apply
                </Button>
              </form>
              {availableCoupons.length > 0 && (
                <div className="mt-2.5 space-y-1.5">
                  <p className="text-[11px] font-semibold uppercase tracking-wider text-[#641B32]/70">
                    Available Privilege Codes
                  </p>
                  <div className="flex flex-wrap gap-1.5">
                    {availableCoupons.map((cp) => (
                      <button
                        key={cp.id || cp.code}
                        type="button"
                        onClick={() => {
                          setValue("code", cp.code);
                          applyCodeDirectly(cp.code);
                        }}
                        className="cursor-pointer rounded-full border border-[#C39A52]/55 bg-[#FFF9F2] px-2.5 py-1 text-[11px] font-semibold text-[#641B32] transition hover:border-[#641B32] hover:bg-[#F5E7E8]"
                      >
                        {cp.code} &middot;{" "}
                        {cp.discount_type === "percentage"
                          ? `${Number(cp.discount_value)}% OFF`
                          : `${formatINR(cp.discount_value)} OFF`}
                        {Number(cp.min_purchase_amount) > 0
                          ? ` (Min ${formatINR(cp.min_purchase_amount)})`
                          : ""}
                      </button>
                    ))}
                  </div>
                </div>
              )}
              {summary.coupon && (
                <div className="mt-2 flex items-center justify-between rounded-lg bg-[#F5E7E8] px-3 py-2 text-xs text-[#641B32]">
                  <span>
                    Applied: <strong>{summary.coupon.code}</strong>
                  </span>
                  <button
                    type="button"
                    onClick={handleRemoveCoupon}
                    className="cursor-pointer font-semibold underline"
                  >
                    Remove
                  </button>
                </div>
              )}
              {couponMsg && (
                <Alert severity="success" className="mt-2">
                  {couponMsg}
                </Alert>
              )}
              {couponErr && (
                <Alert severity="error" className="mt-2">
                  {couponErr}
                </Alert>
              )}

              <div className="mt-6 space-y-2.5 border-t border-[#F5E7E8] py-4 text-sm">
                <div className="flex justify-between">
                  <span className="text-[#641B32]/80">Items Base Total</span>
                  <span className="font-medium">
                    {formatINR(summary.itemsSubtotal ?? summary.subtotal)}
                  </span>
                </div>
                {Number(summary.addonsTotal || 0) > 0 && (
                  <div className="flex justify-between text-[#641B32]">
                    <span>Tailoring &amp; Gifting Add-ons</span>
                    <span className="font-semibold">
                      +{formatINR(summary.addonsTotal)}
                    </span>
                  </div>
                )}
                <div className="flex justify-between">
                  <span className="text-[#641B32]/80">Subtotal</span>
                  <span className="font-semibold text-[#3D1023]">
                    {formatINR(summary.subtotal)}
                  </span>
                </div>
                {Number(summary.discountAmount) > 0 && (
                  <div className="flex justify-between text-emerald-700">
                    <span>
                      Discount
                      {summary.coupon?.code ? ` (${summary.coupon.code})` : ""}
                    </span>
                    <span className="font-semibold">
                      -{formatINR(summary.discountAmount)}
                    </span>
                  </div>
                )}
                <div className="flex justify-between">
                  <span className="text-[#641B32]/80">Estimated Tax (GST)</span>
                  <span className="font-medium">
                    {formatINR(summary.taxAmount)}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-[#641B32]/80">Delivery Fee</span>
                  <span className="font-medium">
                    {Number(summary.shippingFee) === 0
                      ? "Complimentary"
                      : formatINR(summary.shippingFee)}
                  </span>
                </div>
                <div className="flex justify-between border-t border-[#D9A0A9]/40 pt-3 text-base font-bold text-[#641B32]">
                  <span>Final Total</span>
                  <span>{formatINR(summary.totalAmount)}</span>
                </div>
              </div>

              <Button
                variant="contained"
                color="primary"
                fullWidth
                size="large"
                onClick={() =>
                  isAuthenticated
                    ? navigate("/checkout")
                    : openAuthModal("login", "/checkout")
                }
                className="mt-6 py-3"
              >
                {isAuthenticated
                  ? "Proceed to Checkout"
                  : "Sign In to Checkout"}
              </Button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
