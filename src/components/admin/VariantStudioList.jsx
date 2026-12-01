import { useState } from 'react';
import { TextField } from '@mui/material';
import { Camera, ChevronDown, ChevronUp, Palette, Plus, Trash2, Upload, X } from 'lucide-react';
import api, { API_ORIGIN } from '../../services/api';
import { createVariantDraft, HERITAGE_SHADE_PRESETS } from '../../utils/galleryAngles';
import ColorSwatchDot from '../ColorSwatchDot';

export default function VariantStudioList({
  variants,
  onChange,
  productSku = '',
  productName = '',
  onMediaStatus,
  onError,
}) {
  const [expandedPhotos, setExpandedPhotos] = useState({});
  const [uploadingKey, setUploadingKey] = useState('');

  const updateVariantAt = (idx, updater) => {
    onChange((prev) =>
      prev.map((item, i) => (i === idx ? (typeof updater === 'function' ? updater(item) : { ...item, ...updater }) : item))
    );
  };

  const handleAddVariant = () => {
    const nextIdx = variants.length;
    const draft = createVariantDraft(productSku, nextIdx);
    onChange((prev) => [...prev, draft]);
    setExpandedPhotos((prev) => ({ ...prev, [draft.localKey]: true }));
  };

  const handleRemoveVariant = (idx) => {
    const activeCount = variants.filter((v) => v.is_active !== false).length;
    const target = variants[idx];
    if (variants.length <= 1 || (target?.is_active !== false && activeCount <= 1)) {
      onError?.('At least one active variant (color/size) is required on every product.');
      return;
    }
    onChange((prev) => prev.filter((_, i) => i !== idx));
  };

  const handleUploadVariantAngle = async (variantIdx, slotIdx, event) => {
    const file = event.target.files?.[0];
    if (!file) return;
    const key = `${variantIdx}-${slotIdx}`;
    setUploadingKey(key);
    onError?.('');
    try {
      const formData = new FormData();
      formData.append('file', file);
      const res = await api.post('/media/upload', formData, {
        headers: { 'Content-Type': 'multipart/form-data' },
      });
      const uploadedUrl = `${API_ORIGIN}${res.data.data.url}`;
      updateVariantAt(variantIdx, (v) => ({
        ...v,
        angleSlots: v.angleSlots.map((slot, sIdx) =>
          sIdx === slotIdx ? { ...slot, image_url: uploadedUrl } : slot
        ),
      }));
      const targetColor = variants[variantIdx]?.color_name || `Variant ${variantIdx + 1}`;
      const angleLabel = variants[variantIdx]?.angleSlots?.[slotIdx]?.label || `Angle ${slotIdx + 1}`;
      onMediaStatus?.(`Uploaded ${angleLabel} for shade "${targetColor}".`);
    } catch (uploadErr) {
      onError?.(uploadErr.response?.data?.message || 'Variant angle photo upload failed.');
    } finally {
      setUploadingKey('');
      event.target.value = '';
    }
  };

  return (
    <div className="flex flex-col gap-3 rounded-xl border border-[#D9A0A9]/50 bg-[#FDF8F2] p-4 sm:col-span-3">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <p className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-[#641B32]">
            <Palette className="h-4 w-4" />
            Color &amp; Size Variants ({variants.length})
          </p>
          <p className="text-[11px] text-[#3D1023]/75">
            Add each available shade, size/drape, SKU, stock, optional variant price, and optional color-specific 5-angle gallery.
          </p>
        </div>
        <button
          type="button"
          onClick={handleAddVariant}
          className="inline-flex cursor-pointer items-center gap-1.5 rounded-full bg-[#641B32] px-4 py-1.5 text-xs font-semibold text-[#FFF9F2] shadow-sm transition hover:bg-[#3D1023]"
        >
          <Plus className="h-3.5 w-3.5" /> Add Color / Size Variant
        </button>
      </div>

      <div className="flex flex-col gap-3">
        {variants.map((variant, vIdx) => {
          const vKey = variant.localKey || variant.id || vIdx;
          const uploadedCount = (variant.angleSlots || []).filter((s) => Boolean(String(s.image_url || '').trim())).length;
          const isOpen = expandedPhotos[vKey] ?? uploadedCount > 0;

          return (
            <div
              key={vKey}
              className="rounded-xl border border-[#D9A0A9]/55 bg-white p-4 shadow-xs"
            >
              <div className="mb-3 flex flex-wrap items-center justify-between gap-2 border-b border-[#F5E7E8] pb-2.5">
                <div className="flex items-center gap-2.5">
                  <ColorSwatchDot
                    colorHex={variant.color_hex}
                    className="h-6 w-6 border border-white ring-1 ring-[#641B32]/30 shadow-xs"
                  />
                  <div>
                    <p className="text-xs font-bold text-[#3D1023]">
                      Variant #{vIdx + 1}: {variant.color_name || 'Unnamed Shade'} &bull; {variant.size || 'Free Size'}
                    </p>
                    <p className="text-[11px] text-[#A83F5E]">
                      {uploadedCount > 0
                        ? `${uploadedCount}/5 colour-specific angle photos attached`
                        : 'Uses main product gallery unless colour photos are uploaded below'}
                    </p>
                  </div>
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={() =>
                      setExpandedPhotos((prev) => ({
                        ...prev,
                        [vKey]: !isOpen,
                      }))
                    }
                    className="inline-flex cursor-pointer items-center gap-1 rounded-full border border-[#641B32]/35 bg-[#FFF9F2] px-3 py-1 text-[11px] font-semibold text-[#641B32] transition hover:bg-[#F5E7E8]"
                  >
                    <Camera className="h-3.5 w-3.5" />
                    <span>
                      {isOpen ? 'Hide Angle Photos' : `Upload Color Angles (${uploadedCount}/5)`}
                    </span>
                    {isOpen ? <ChevronUp className="h-3.5 w-3.5" /> : <ChevronDown className="h-3.5 w-3.5" />}
                  </button>
                  {variants.length > 1 && (
                    <button
                      type="button"
                      onClick={() => handleRemoveVariant(vIdx)}
                      className="inline-flex cursor-pointer items-center gap-1 rounded-full border border-red-200 px-2.5 py-1 text-[11px] font-semibold text-red-700 transition hover:bg-red-50"
                    >
                      <Trash2 className="h-3 w-3" /> Remove
                    </button>
                  )}
                </div>
              </div>

              <div className="mb-3 flex flex-wrap items-center gap-1.5">
                <span className="mr-1 text-[10px] font-semibold uppercase tracking-wider text-[#641B32]/75">
                  Quick Shade:
                </span>
                {HERITAGE_SHADE_PRESETS.map((preset) => {
                  const selected =
                    variant.color_hex?.toLowerCase() === preset.hex.toLowerCase() &&
                    variant.color_name === preset.name;
                  return (
                    <button
                      key={preset.name}
                      type="button"
                      title={`${preset.name} (${preset.hex})`}
                      onClick={() =>
                        updateVariantAt(vIdx, (prev) => ({
                          ...prev,
                          color_name: preset.name,
                          color_hex: preset.hex,
                        }))
                      }
                      className={`inline-flex cursor-pointer items-center gap-1 rounded-full border px-2 py-0.5 text-[10px] font-medium transition ${
                        selected
                          ? 'border-[#641B32] bg-[#641B32] text-[#FFF9F2]'
                          : 'border-[#D9A0A9]/60 bg-[#FFF9F2] text-[#3D1023] hover:border-[#641B32]'
                      }`}
                    >
                      <ColorSwatchDot colorHex={preset.hex} className="h-3 w-3" />
                      <span>{preset.name}</span>
                    </button>
                  );
                })}
              </div>

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-6">
                <TextField
                  size="small"
                  label="Color / Shade Name"
                  value={variant.color_name}
                  onChange={(e) => updateVariantAt(vIdx, { color_name: e.target.value })}
                  required
                />
                <div className="flex items-center gap-2">
                  <label className="flex h-10 w-10 shrink-0 cursor-pointer items-center justify-center overflow-hidden rounded-lg border border-[#D9A0A9] bg-white p-0.5">
                    <input
                      type="color"
                      aria-label="Pick shade hex color"
                      value={/^#[0-9A-Fa-f]{6}$/.test(variant.color_hex || '') ? variant.color_hex : '#641B32'}
                      onChange={(e) => updateVariantAt(vIdx, { color_hex: e.target.value.toUpperCase() })}
                      className="h-8 w-8 cursor-pointer border-0 bg-transparent p-0"
                    />
                  </label>
                  <TextField
                    size="small"
                    fullWidth
                    label="Color Hex"
                    value={variant.color_hex}
                    onChange={(e) => updateVariantAt(vIdx, { color_hex: e.target.value.toUpperCase() })}
                    required
                  />
                </div>
                <TextField
                  size="small"
                  label="Size / Drape Length"
                  value={variant.size}
                  onChange={(e) => updateVariantAt(vIdx, { size: e.target.value })}
                  required
                />
                <TextField
                  size="small"
                  label="Variant SKU"
                  value={variant.sku}
                  onChange={(e) => updateVariantAt(vIdx, { sku: e.target.value })}
                  required
                />
                <TextField
                  size="small"
                  type="number"
                  label="Stock Qty"
                  value={variant.stock_qty}
                  onChange={(e) => updateVariantAt(vIdx, { stock_qty: e.target.value })}
                  inputProps={{ min: 0 }}
                  required
                />
                <TextField
                  size="small"
                  type="number"
                  label="Price Override (₹ Opt.)"
                  placeholder="Base/Sale price"
                  value={variant.price_override ?? ''}
                  onChange={(e) => updateVariantAt(vIdx, { price_override: e.target.value })}
                  inputProps={{ min: 1 }}
                />
              </div>

              {isOpen && (
                <div className="mt-4 rounded-xl border border-[#D9A0A9]/45 bg-[#FFF9F2] p-3">
                  <p className="mb-2 text-[11px] font-bold uppercase tracking-wider text-[#641B32]">
                    {variant.color_name || `Variant #${vIdx + 1}`} — 5-Angle Photos ({productName || 'Product'})
                  </p>
                  <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2 lg:grid-cols-5">
                    {(variant.angleSlots || []).map((slot, sIdx) => {
                      const isUploading = uploadingKey === `${vIdx}-${sIdx}`;
                      return (
                        <div
                          key={slot.angle_key}
                          className="flex flex-col justify-between gap-2 rounded-lg border border-[#D9A0A9]/45 bg-white p-2.5"
                        >
                          <div>
                            <div className="flex items-center justify-between gap-1">
                              <p className="truncate text-[10px] font-bold text-[#3D1023]">
                                {sIdx + 1}. {slot.label}
                              </p>
                              {slot.image_url && (
                                <button
                                  type="button"
                                  aria-label={`Clear ${slot.label}`}
                                  onClick={() =>
                                    updateVariantAt(vIdx, (v) => ({
                                      ...v,
                                      angleSlots: v.angleSlots.map((s, idx2) =>
                                        idx2 === sIdx ? { ...s, image_url: '' } : s
                                      ),
                                    }))
                                  }
                                  className="cursor-pointer rounded-full p-0.5 text-[#A83F5E] hover:bg-[#F5E7E8]"
                                >
                                  <X className="h-3 w-3" />
                                </button>
                              )}
                            </div>
                            <div className="mt-1.5 aspect-[3/4] overflow-hidden rounded-md bg-[#F5E7E8]">
                              {slot.image_url ? (
                                <img
                                  src={slot.image_url}
                                  alt={`${variant.color_name} ${slot.label}`}
                                  className="h-full w-full object-cover object-top"
                                />
                              ) : (
                                <div className="flex h-full w-full flex-col items-center justify-center p-2 text-center text-[#A83F5E]">
                                  <Camera className="h-4 w-4" />
                                  <span className="mt-1 text-[9px] font-medium">Angle {sIdx + 1} Optional</span>
                                </div>
                              )}
                            </div>
                          </div>
                          <div className="flex flex-col gap-1">
                            <TextField
                              size="small"
                              placeholder="Image URL"
                              value={slot.image_url}
                              onChange={(e) =>
                                updateVariantAt(vIdx, (v) => ({
                                  ...v,
                                  angleSlots: v.angleSlots.map((s, idx2) =>
                                    idx2 === sIdx ? { ...s, image_url: e.target.value } : s
                                  ),
                                }))
                              }
                            />
                            <label className="inline-flex cursor-pointer items-center justify-center gap-1 rounded-md border border-[#641B32] px-2 py-1 text-[10px] font-semibold text-[#641B32] hover:bg-[#F5E7E8]">
                              <Upload className="h-3 w-3" />
                              {isUploading ? 'Uploading...' : 'Upload'}
                              <input
                                type="file"
                                accept="image/jpeg,image/png,image/webp"
                                onChange={(e) => handleUploadVariantAngle(vIdx, sIdx, e)}
                                className="hidden"
                                disabled={Boolean(uploadingKey)}
                              />
                            </label>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}
