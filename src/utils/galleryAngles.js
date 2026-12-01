export const REQUIRED_IMAGE_ANGLES = [
  { key: 'front', label: 'Main Front View', desc: 'Full-length model wearing the saree with blouse and draping visible' },
  { key: 'back', label: 'Back View', desc: 'Back draping showing complete pallu fall and consistent motifs' },
  { key: 'side', label: 'Side / Three-Quarter View', desc: 'Three-quarter silhouette showing natural pleats and fall' },
  { key: 'border', label: 'Zari / Border Close-Up', desc: 'Close-up of actual border embroidery, motifs, and zari work' },
  { key: 'weave', label: 'Fabric & Weave Close-Up', desc: 'Material texture, weave structure, and blouse piece detail' },
];

export const HERITAGE_SHADE_PRESETS = [
  { name: 'Wine Burgundy', hex: '#641B32' },
  { name: 'Dark Maroon', hex: '#8A2343' },
  { name: 'Royal Crimson', hex: '#B31B34' },
  { name: 'Sindoori Red', hex: '#C63626' },
  { name: 'Rani Magenta', hex: '#B51D63' },
  { name: 'Berry Rose', hex: '#C96B84' },
  { name: 'Dusty Blush', hex: '#EEB9BE' },
  { name: 'Warm Ivory', hex: '#EFE0C8' },
  { name: 'Antique Gold', hex: '#C39A52' },
  { name: 'Kesar Mustard', hex: '#D49B27' },
  { name: 'Emerald Green', hex: '#125236' },
  { name: 'Peacock Teal', hex: '#0F5C6E' },
  { name: 'Midnight Indigo', hex: '#1F2D4D' },
  { name: 'Jamuni Plum', hex: '#4B1D52' },
];

export const createEmptyAngleSlots = () =>
  REQUIRED_IMAGE_ANGLES.map((angle, idx) => ({
    angle_key: angle.key,
    label: angle.label,
    desc: angle.desc,
    sort_order: idx + 1,
    image_url: '',
  }));

export const populateAngleSlotsFromImages = (images = []) => {
  const list = Array.isArray(images) ? images : [];
  return REQUIRED_IMAGE_ANGLES.map((angle, idx) => {
    const match =
      list.find((img) => Number(img.sort_order) === idx + 1 || img.angle_key === angle.key) ||
      (idx === 0 ? list[0] : null);
    return {
      angle_key: angle.key,
      label: angle.label,
      desc: angle.desc,
      sort_order: idx + 1,
      image_url: match?.image_url || '',
    };
  });
};

const buildColorCode = (colorName) =>
  String(colorName || 'SHD')
    .trim()
    .split(/\s+/)
    .map((w) => w[0] || '')
    .join('')
    .toUpperCase()
    .replace(/[^A-Z0-9]/g, '')
    .slice(0, 4) || 'VAR';

export const createVariantDraft = (productSku = '', index = 0, overrides = {}) => {
  const preset = HERITAGE_SHADE_PRESETS[index % HERITAGE_SHADE_PRESETS.length];
  const colorName = overrides.color_name ?? preset.name;
  const colorHex = overrides.color_hex ?? preset.hex;
  const skuPrefix = String(productSku || 'TAN-SKU').trim().toUpperCase();
  const suffix = index === 0 ? 'FS' : `${buildColorCode(colorName)}-${index + 1}`;
  return {
    localKey: `var-${Date.now()}-${index}-${Math.random().toString(36).slice(2, 6)}`,
    id: null,
    sku: overrides.sku ?? `${skuPrefix}-${suffix}`,
    size: overrides.size ?? 'Free Size',
    color_name: colorName,
    color_hex: colorHex,
    price_override: overrides.price_override ?? '',
    stock_qty: overrides.stock_qty ?? 12,
    is_active: overrides.is_active ?? true,
    angleSlots: overrides.angleSlots || createEmptyAngleSlots(),
  };
};

export const getPreferredVariantImage = (product, variant = null) => {
  const allImages = Array.isArray(product?.images) ? product.images : [];
  if (variant?.id) {
    const variantSpecific = (Array.isArray(variant.images) && variant.images.length > 0
      ? variant.images
      : allImages.filter((img) => Number(img.variant_id) === Number(variant.id))
    ).filter((img) => Boolean(img?.image_url));
    if (variantSpecific.length > 0) {
      return (variantSpecific.find((i) => i.is_primary) || variantSpecific[0]).image_url;
    }
  }
  const baseImages = allImages.filter((img) => !img.variant_id && Boolean(img?.image_url));
  if (baseImages.length > 0) {
    return (baseImages.find((i) => i.is_primary) || baseImages[0]).image_url;
  }
  return (allImages.find((i) => i.is_primary && i.image_url) || allImages.find((i) => i.image_url))?.image_url || null;
};

export const buildGalleryAngles = (product, variantId = null) => {
  const allImages = Array.isArray(product?.images) ? product.images : [];
  const baseImages = allImages.filter((img) => !img.variant_id);
  const variantImages =
    variantId !== null && variantId !== undefined
      ? allImages.filter((img) => Number(img.variant_id) === Number(variantId))
      : [];

  const images =
    variantImages.length > 0
      ? variantImages
      : baseImages.length > 0
        ? baseImages
        : allImages;

  const mainSlug = product?.primaryCategory?.parent?.slug || product?.primaryCategory?.slug || '';

  if (mainSlug === 'jewellery') {
    if (images.length === 0) {
      return [
        {
          angleNumber: 1,
          key: 'front',
          label: 'Primary View',
          desc: 'Product studio photography',
          status: 'image-needed',
          image_url: null,
        },
      ];
    }
    return images.map((img, index) => ({
      angleNumber: index + 1,
      key: `view-${index + 1}`,
      label: index === 0 ? 'Primary View' : `View ${index + 1}`,
      desc: img.alt_text || product.name,
      status: 'available',
      image_url: img.image_url,
      alt_text: img.alt_text || product.name,
    }));
  }

  return REQUIRED_IMAGE_ANGLES.map((angle, index) => {
    const matched =
      images.find((img) => img.angle_key === angle.key || Number(img.sort_order) === index + 1) ||
      (index === 0 && images[0]?.image_url ? images[0] : null);

    return {
      angleNumber: index + 1,
      key: angle.key,
      label: angle.label,
      desc: angle.desc,
      status: matched?.image_url ? 'available' : 'image-needed',
      image_url: matched?.image_url || null,
      alt_text: matched?.alt_text || `${product?.name || 'Saree'} — ${angle.label}`,
    };
  });
};
