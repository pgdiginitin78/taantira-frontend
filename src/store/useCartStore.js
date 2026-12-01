import { create } from "zustand";
import api, { getAuthToken } from "../services/api";
import { useToastStore } from "./useToastStore";
import { getPreferredVariantImage } from "../utils/galleryAngles";
import { calcAddonFeeForItem, getSelectedAddonList } from "../utils/addons";
import { formatINR } from "../utils/formatters";
import { useWishlistStore } from "./useWishlistStore";

const GUEST_CART_KEY = "taantira_guest_cart";

const roundMoney = (val) =>
  Math.round((Number(val || 0) + Number.EPSILON) * 100) / 100;

const canonicalOptionsKey = (opts = {}) => {
  const o = opts && typeof opts === "object" ? opts : {};
  const m = o.measurements && typeof o.measurements === "object" ? o.measurements : {};
  return JSON.stringify({
    ready_to_wear: o.ready_to_wear || "",
    hip_in: m.hip_in || "",
    waist_in: m.waist_in || "",
    length_in: m.length_in || "",
    bust_in: m.bust_in || "",
    matching_blouse: Boolean(o.matching_blouse),
    blouse_stitching_notes: o.blouse_stitching_notes || "",
    petticoat: Boolean(o.petticoat),
    gift_wrap: Boolean(o.gift_wrap),
    gift_box: Boolean(o.gift_box),
    tote_bag: Boolean(o.tote_bag),
    customisation_notes: o.customisation_notes || "",
  });
};

const readGuestCart = () => {
  try {
    const raw = localStorage.getItem(GUEST_CART_KEY);
    const parsed = raw ? JSON.parse(raw) : [];
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
};

const writeGuestCart = (items) => {
  try {
    localStorage.setItem(GUEST_CART_KEY, JSON.stringify(items));
  } catch {
    return;
  }
};

const buildGuestSummary = (items) => {
  let itemsSubtotal = 0;
  let addonsTotal = 0;
  let taxAmount = 0;

  const lineItems = items.map((item) => {
    const qty = Math.max(1, Number(item.quantity || 1));
    const baseUnit = roundMoney(
      item.variant?.price_override ||
        item.product?.sale_price ||
        item.product?.base_price ||
        0,
    );
    const opts = item.custom_options_json || item.custom_options || {};
    const addonFee = calcAddonFeeForItem(
      opts,
      item.product?.primaryCategory || {},
    );
    const unitPrice = roundMoney(baseUnit + addonFee);
    const baseSubtotal = roundMoney(baseUnit * qty);
    const addonSubtotal = roundMoney(addonFee * qty);
    const lineSubtotal = roundMoney(unitPrice * qty);
    const taxRate = Number(item.product?.tax_rate ?? 5);
    const lineTax = roundMoney((lineSubtotal * taxRate) / 100);

    itemsSubtotal = roundMoney(itemsSubtotal + baseSubtotal);
    addonsTotal = roundMoney(addonsTotal + addonSubtotal);
    taxAmount = roundMoney(taxAmount + lineTax);

    return {
      ...item,
      cart_item_id: item.id,
      base_unit_price: baseUnit,
      addon_fee: addonFee,
      unit_price: unitPrice,
      base_subtotal: baseSubtotal,
      addon_subtotal: addonSubtotal,
      line_subtotal: lineSubtotal,
      tax_rate: taxRate,
      tax_amount: lineTax,
      custom_options_json: opts,
    };
  });

  const subtotal = roundMoney(itemsSubtotal + addonsTotal);
  const shippingFee = subtotal === 0 || subtotal >= 2999 ? 0 : 149;
  return {
    lineItems,
    itemsSubtotal,
    addonsTotal,
    subtotal,
    discountAmount: 0,
    coupon: null,
    taxAmount,
    shippingFee,
    totalAmount: roundMoney(subtotal + taxAmount + shippingFee),
    upiVpa: "taantira.@upi",
    upiPayeeName: "Taantira Handloom & Couture ",
    freeShippingThreshold: 2999,
  };
};

const initialGuestItems = getAuthToken() ? [] : readGuestCart();

export const useCartStore = create((set, get) => ({
  items: initialGuestItems,
  summary: buildGuestSummary(initialGuestItems),
  loading: false,

  fetchCart: async (pincode = null) => {
    if (!getAuthToken()) {
      const localItems = readGuestCart();
      const summary = buildGuestSummary(localItems);
      set({ items: localItems, summary, loading: false });
      return { items: localItems, summary };
    }
    set({ loading: true });
    try {
      const res = await api.get("/cart", {
        params: pincode ? { pincode } : {},
      });
      const data = res.data.data;
      set({
        items: data.items || [],
        summary: data.summary || {},
        loading: false,
      });
      return data;
    } catch {
      set({ loading: false });
      return null;
    }
  },

  addItem: async ({
    product_id,
    variant_id,
    quantity = 1,
    custom_options = null,
    productPreview = null,
  }) => {
    const token = getAuthToken();

    if (!token) {
      const existing = readGuestCart();
      const normalizedOpts = custom_options || {};
      const incomingKey = canonicalOptionsKey(normalizedOpts);
      const idx = existing.findIndex(
        (i) =>
          Number(i.product_id) === Number(product_id) &&
          Number(i.variant_id) === Number(variant_id) &&
          canonicalOptionsKey(i.custom_options_json || i.custom_options) ===
            incomingKey,
      );
      let nextItems;
      if (idx >= 0) {
        nextItems = existing.map((item, i) =>
          i === idx
            ? {
                ...item,
                quantity: Number(item.quantity || 1) + Number(quantity || 1),
              }
            : item,
        );
      } else {
        const variant = (productPreview?.variants || []).find(
          (v) => Number(v.id) === Number(variant_id),
        ) ||
          productPreview?.variants?.[0] || {
            id: variant_id,
            size: "Free Size",
            color_name: "Signature Hue",
          };
        nextItems = [
          ...existing,
          {
            id: `guest-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
            product_id,
            variant_id,
            quantity,
            custom_options: normalizedOpts,
            custom_options_json: normalizedOpts,
            product: productPreview || {
              id: product_id,
              name: "Taantira Garment",
            },
            variant,
          },
        ];
      }
      writeGuestCart(nextItems);
      const summary = buildGuestSummary(nextItems);
      set({ items: nextItems, summary });

      const bagCount = nextItems.reduce(
        (sum, i) => sum + Number(i.quantity || 1),
        0,
      );
      const selectedVariantObj = (productPreview?.variants || []).find(
        (v) => Number(v.id) === Number(variant_id),
      );
      const selectedAddons = getSelectedAddonList(normalizedOpts);
      const baseNum = roundMoney(
        selectedVariantObj?.price_override ||
          productPreview?.sale_price ||
          productPreview?.base_price ||
          0,
      );
      const addonSum = calcAddonFeeForItem(
        normalizedOpts,
        productPreview?.primaryCategory || {},
      );
      const unitWithAddons = baseNum + addonSum;
      useToastStore.getState().showToast({
        type: "cart",
        title: "Added to Shopping Bag",
        subtitle: `${productPreview?.name || "Taantira Creation"}${selectedAddons.length > 0 ? ` (+ ${selectedAddons.map((a) => a.shortLabel).join(", ")})` : ""}${unitWithAddons > 0 ? ` · ${formatINR(unitWithAddons)}` : ""}`,
        imageUrl: getPreferredVariantImage(productPreview, selectedVariantObj),
        badgeText: `Cart: ${bagCount}`,
        actionLabel: "View Cart",
        actionTo: "/cart",
      });
      return { items: nextItems, summary };
    }

    try {
      const res = await api.post("/cart/items", {
        product_id,
        variant_id,
        quantity,
        custom_options,
      });
      const data = res.data.data;
      const nextItems = data.items || [];
      set({ items: nextItems, summary: data.summary || {} });

      const incomingKey = canonicalOptionsKey(custom_options || {});
      const addedRecord =
        nextItems.find(
          (i) =>
            Number(i.product_id) === Number(product_id) &&
            Number(i.variant_id) === Number(variant_id) &&
            canonicalOptionsKey(i.custom_options_json || i.custom_options) ===
              incomingKey,
        ) ||
        nextItems.find(
          (i) =>
            Number(i.product_id) === Number(product_id) &&
            Number(i.variant_id) === Number(variant_id),
        ) ||
        nextItems.find((i) => Number(i.product_id) === Number(product_id));
      const resolvedProduct = productPreview || addedRecord?.product;
      const resolvedVariant =
        addedRecord?.variant ||
        (resolvedProduct?.variants || []).find(
          (v) => Number(v.id) === Number(variant_id),
        );
      const bagCount = nextItems.reduce(
        (sum, i) => sum + Number(i.quantity || 1),
        0,
      );
      const matchedLine = (data.summary?.lineItems || []).find(
        (l) => l.cart_item_id === addedRecord?.id,
      );
      const selectedAddons = getSelectedAddonList(custom_options || {});
      useToastStore.getState().showToast({
        type: "cart",
        title: "Added to Shopping Bag",
        subtitle: `${productPreview?.name || addedRecord?.product?.name || "Taantira Creation"}${selectedAddons.length > 0 ? ` (+ ${selectedAddons.map((a) => a.shortLabel).join(", ")})` : ""}${matchedLine?.unit_price ? ` · ${formatINR(matchedLine.unit_price)}` : ""}`,
        imageUrl: getPreferredVariantImage(resolvedProduct, resolvedVariant),
        badgeText: `Cart: ${bagCount}`,
        actionLabel: "View Cart",
        actionTo: "/cart",
      });

      return data;
    } catch (err) {
      useToastStore.getState().showToast({
        type: "error",
        title: "Could Not Add to Bag",
        subtitle:
          err.response?.data?.message ||
          "Unable to save item to your database bag.",
      });
      throw err;
    }
  },

  updateQty: async (itemId, quantity) => {
    if (!getAuthToken()) {
      const nextItems = readGuestCart().map((i) =>
        i.id === itemId ? { ...i, quantity: Math.max(1, Number(quantity)) } : i,
      );
      writeGuestCart(nextItems);
      const summary = buildGuestSummary(nextItems);
      set({ items: nextItems, summary });
      return { items: nextItems, summary };
    }
    const res = await api.put(`/cart/items/${itemId}`, { quantity });
    const data = res.data.data;
    set({ items: data.items || [], summary: data.summary || {} });
    return data;
  },

  updateItemOptions: async (itemId, customOptions) => {
    if (!getAuthToken()) {
      const nextItems = readGuestCart().map((i) =>
        i.id === itemId
          ? {
              ...i,
              custom_options: customOptions,
              custom_options_json: customOptions,
            }
          : i,
      );
      writeGuestCart(nextItems);
      const summary = buildGuestSummary(nextItems);
      set({ items: nextItems, summary });
      return { items: nextItems, summary };
    }
    const res = await api.put(`/cart/items/${itemId}`, {
      custom_options: customOptions,
    });
    const data = res.data.data;
    set({ items: data.items || [], summary: data.summary || {} });
    return data;
  },

  removeItem: async (itemId) => {
    if (!getAuthToken()) {
      const nextItems = readGuestCart().filter((i) => i.id !== itemId);
      writeGuestCart(nextItems);
      const summary = buildGuestSummary(nextItems);
      set({ items: nextItems, summary });
      return { items: nextItems, summary };
    }
    const res = await api.delete(`/cart/items/${itemId}`);
    const data = res.data.data;
    set({ items: data.items || [], summary: data.summary || {} });
    return data;
  },

  moveToWishlist: async (itemId) => {
    if (!getAuthToken()) {
      const current = readGuestCart();
      const targetItem = current.find((i) => i.id === itemId);
      const nextItems = current.filter((i) => i.id !== itemId);
      writeGuestCart(nextItems);
      const summary = buildGuestSummary(nextItems);
      set({ items: nextItems, summary });
      if (targetItem?.product) {
        const wishlistStore = useWishlistStore.getState();
        if (!wishlistStore.isWishlisted(targetItem.product.id)) {
          await wishlistStore.toggleWishlist(targetItem.product);
        }
      }
      return { items: nextItems, summary };
    }
    const res = await api.post(`/cart/items/${itemId}/move-to-wishlist`);
    const data = res.data.data;
    set({ items: data.items || [], summary: data.summary || {} });
    await useWishlistStore.getState().fetchWishlist();
    return data;
  },

  applyCoupon: async (code) => {
    const res = await api.post("/cart/coupon", { code });
    const data = res.data.data;
    set({ items: data.items || [], summary: data.summary || {} });
    return data;
  },

  removeCoupon: async () => {
    const res = await api.delete("/cart/coupon");
    const data = res.data.data;
    set({ items: data.items || [], summary: data.summary || {} });
    return data;
  },

  syncGuestCartToServer: async () => {
    if (!getAuthToken()) return;
    const guestItems = readGuestCart();
    if (guestItems.length > 0) {
      const remaining = [];
      for (const item of guestItems) {
        try {
          await api.post("/cart/items", {
            product_id: item.product_id,
            variant_id: item.variant_id,
            quantity: item.quantity || 1,
            custom_options:
              item.custom_options_json || item.custom_options || null,
          });
        } catch {
          remaining.push(item);
        }
      }
      writeGuestCart(remaining);
    }
    await get().fetchCart();
  },

  clearLocalCart: () => {
    writeGuestCart([]);
    set({
      items: [],
      summary: buildGuestSummary([]),
    });
  },
}));
