export const ADDON_FEES = {
  ready_to_wear_free: 1499,
  ready_to_wear_custom: 1899,
  matching_blouse: 1200,
  petticoat: 650,
  gift_wrap: 150,
  tote_bag: 290,
  gift_box: 350,
};

export const calcAddonFeeForItem = (customOptions = {}, category = {}) => {
  if (!customOptions || typeof customOptions !== 'object') return 0;
  let extra = 0;
  const supportsBlouse = Boolean(
    category.supports_blouse_option || category.parent?.supports_blouse_option,
  );
  const supportsPetticoat = Boolean(
    category.supports_petticoat_option || category.parent?.supports_petticoat_option,
  );
  const supportsSareeTailoring =
    supportsBlouse || supportsPetticoat || Object.keys(category || {}).length === 0;
  const supportsGift =
    category.supports_gift_options !== false && category.parent?.supports_gift_options !== false;

  if (supportsSareeTailoring) {
    if (customOptions.ready_to_wear === 'free_size') {
      extra += ADDON_FEES.ready_to_wear_free;
    } else if (customOptions.ready_to_wear === 'customise') {
      extra += ADDON_FEES.ready_to_wear_custom;
    }
  }

  if (customOptions.matching_blouse && (supportsBlouse || Object.keys(category || {}).length === 0)) {
    extra += ADDON_FEES.matching_blouse;
  }
  if (customOptions.petticoat && (supportsPetticoat || Object.keys(category || {}).length === 0)) {
    extra += ADDON_FEES.petticoat;
  }
  if (supportsGift) {
    if (customOptions.gift_wrap) extra += ADDON_FEES.gift_wrap;
    if (customOptions.tote_bag) extra += ADDON_FEES.tote_bag;
    if (customOptions.gift_box) extra += ADDON_FEES.gift_box;
  }
  return Math.round((extra + Number.EPSILON) * 100) / 100;
};

export const getSelectedAddonList = (customOptions = {}) => {
  if (!customOptions || typeof customOptions !== 'object') return [];
  const items = [];
  if (customOptions.ready_to_wear === 'free_size') {
    items.push({
      key: 'ready_to_wear_free',
      label: 'Ready-to-Wear (Free Size)',
      shortLabel: 'RTW Free Size',
      price: ADDON_FEES.ready_to_wear_free,
    });
  } else if (customOptions.ready_to_wear === 'customise') {
    items.push({
      key: 'ready_to_wear_custom',
      label: 'Ready-to-Wear (Customise)',
      shortLabel: 'RTW Customise',
      price: ADDON_FEES.ready_to_wear_custom,
    });
  }
  if (customOptions.matching_blouse) {
    items.push({
      key: 'matching_blouse',
      label: 'Custom Tailored Blouse',
      shortLabel: 'Matching Blouse',
      price: ADDON_FEES.matching_blouse,
    });
  }
  if (customOptions.petticoat) {
    items.push({
      key: 'petticoat',
      label: 'Cotton Satin Petticoat',
      shortLabel: 'Petticoat',
      price: ADDON_FEES.petticoat,
    });
  }
  if (customOptions.gift_wrap) {
    items.push({
      key: 'gift_wrap',
      label: 'Gift Wrap',
      shortLabel: 'Gift Wrap',
      price: ADDON_FEES.gift_wrap,
    });
  }
  if (customOptions.tote_bag) {
    items.push({
      key: 'tote_bag',
      label: 'Handloom Tote Bag',
      shortLabel: 'Tote Bag',
      price: ADDON_FEES.tote_bag,
    });
  }
  if (customOptions.gift_box) {
    items.push({
      key: 'gift_box',
      label: 'Keepsake Box',
      shortLabel: 'Keepsake Box',
      price: ADDON_FEES.gift_box,
    });
  }
  return items;
};

export const getMeasurementEntries = (customOptions = {}) => {
  const m = customOptions?.measurements;
  if (!m || typeof m !== 'object') return [];
  const entries = [];
  if (m.hip_in) entries.push({ key: 'hip_in', label: 'Hip', value: `${m.hip_in} in` });
  if (m.waist_in) entries.push({ key: 'waist_in', label: 'Waist', value: `${m.waist_in} in` });
  if (m.length_in) entries.push({ key: 'length_in', label: 'Length', value: `${m.length_in} in` });
  if (m.bust_in) entries.push({ key: 'bust_in', label: 'Bust', value: `${m.bust_in} in` });
  return entries;
};
