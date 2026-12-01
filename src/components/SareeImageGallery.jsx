import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import {
  Camera,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  Heart,
  Minus,
  Plus,
  RotateCcw,
  Share2,
  X,
} from 'lucide-react';
import { buildGalleryAngles } from '../utils/galleryAngles';

const ZOOM_STAGES = [
  { scale: 1, label: '1×', widthClass: 'w-[125%] max-w-none sm:w-full' },
  { scale: 2, label: '2×', widthClass: 'w-[200%] max-w-none sm:w-[180%]' },
  { scale: 3, label: '3×', widthClass: 'w-[300%] max-w-none sm:w-[270%]' },
  { scale: 4, label: '4×', widthClass: 'w-[400%] max-w-none sm:w-[370%]' },
];

export default function SareeImageGallery({
  product,
  selectedVariant = null,
  wishlisted = false,
  onToggleWishlist,
  onShare,
}) {
  const angles = useMemo(
    () => buildGalleryAngles(product, selectedVariant?.id || null),
    [product, selectedVariant?.id]
  );
  const availableIndices = useMemo(
    () =>
      angles.reduce((acc, a, idx) => {
        if (a.status === 'available' && a.image_url) acc.push(idx);
        return acc;
      }, []),
    [angles]
  );
  const availableCount = availableIndices.length;
  const firstAvailableIdx = availableIndices[0] ?? 0;

  const [activeIndex, setActiveIndex] = useState(firstAvailableIdx);
  const [fullscreenOpen, setFullscreenOpen] = useState(false);
  const [zoomIdx, setZoomIdx] = useState(0);
  const [isDragging, setIsDragging] = useState(false);
  const [failedUrls, setFailedUrls] = useState({});

  const zoomScrollRef = useRef(null);
  const dragStateRef = useRef(null);
  const focalAnchorRef = useRef(null);
  const touchStartXRef = useRef(null);

  const activeAngle = angles[activeIndex] || angles[0];
  const hasImage = Boolean(activeAngle?.image_url) && !failedUrls[activeAngle?.image_url];
  const currentZoom = ZOOM_STAGES[zoomIdx] || ZOOM_STAGES[0];

  const selectAngle = useCallback(
    (nextIndex) => {
      const clamped = ((nextIndex % angles.length) + angles.length) % angles.length;
      setActiveIndex(clamped);
      setZoomIdx(0);
    },
    [angles.length]
  );

  const stepFullscreenAvailable = useCallback(
    (direction) => {
      if (availableIndices.length <= 1) return;
      const pos = availableIndices.indexOf(activeIndex);
      const base = pos === -1 ? 0 : pos;
      const nextPos = (base + direction + availableIndices.length) % availableIndices.length;
      setActiveIndex(availableIndices[nextPos]);
      setZoomIdx(0);
    },
    [availableIndices, activeIndex]
  );

  const applyZoomWithAnchor = useCallback((nextIdx, clientX = null, clientY = null) => {
    const clampedIdx = Math.max(0, Math.min(ZOOM_STAGES.length - 1, nextIdx));
    const el = zoomScrollRef.current;
    if (el && el.scrollWidth > 0 && el.scrollHeight > 0) {
      const rect = el.getBoundingClientRect();
      const viewX = clientX !== null ? clientX - rect.left : rect.width / 2;
      const viewY = clientY !== null ? clientY - rect.top : rect.height / 2;
      focalAnchorRef.current = {
        rx: (el.scrollLeft + viewX) / el.scrollWidth,
        ry: (el.scrollTop + viewY) / el.scrollHeight,
        viewX,
        viewY,
      };
    }
    setZoomIdx(clampedIdx);
  }, []);

  useLayoutEffect(() => {
    const el = zoomScrollRef.current;
    const anchor = focalAnchorRef.current;
    if (!fullscreenOpen || !el || !anchor) return;
    const targetLeft = anchor.rx * el.scrollWidth - anchor.viewX;
    const targetTop = anchor.ry * el.scrollHeight - anchor.viewY;
    el.scrollLeft = Math.max(0, Math.min(el.scrollWidth - el.clientWidth, targetLeft));
    el.scrollTop = Math.max(0, Math.min(el.scrollHeight - el.clientHeight, targetTop));
    focalAnchorRef.current = null;
  }, [zoomIdx, fullscreenOpen]);

  useEffect(() => {
    if (!fullscreenOpen) return undefined;
    document.body.classList.add('overflow-hidden');

    const onKeyDown = (e) => {
      if (e.key === 'Escape') {
        setFullscreenOpen(false);
        setZoomIdx(0);
      } else if (e.key === 'ArrowRight') {
        stepFullscreenAvailable(1);
      } else if (e.key === 'ArrowLeft') {
        stepFullscreenAvailable(-1);
      } else if (e.key === '+' || e.key === '=') {
        applyZoomWithAnchor(zoomIdx + 1);
      } else if (e.key === '-') {
        applyZoomWithAnchor(zoomIdx - 1);
      } else if (e.key === '0') {
        applyZoomWithAnchor(0);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => {
      document.body.classList.remove('overflow-hidden');
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [fullscreenOpen, zoomIdx, stepFullscreenAvailable, applyZoomWithAnchor]);

  useEffect(() => {
    if (fullscreenOpen && zoomScrollRef.current) {
      zoomScrollRef.current.scrollTop = 0;
      zoomScrollRef.current.scrollLeft = 0;
    }
  }, [fullscreenOpen, activeIndex]);

  const handleOpenFullscreen = () => {
    if (!hasImage) return;
    setZoomIdx(0);
    setFullscreenOpen(true);
  };

  const handleCloseFullscreen = () => {
    setFullscreenOpen(false);
    setZoomIdx(0);
  };

  const handleDragStart = (e) => {
    const el = zoomScrollRef.current;
    if (!el || !hasImage) return;
    e.preventDefault();
    el.setPointerCapture?.(e.pointerId);
    setIsDragging(true);
    dragStateRef.current = {
      startX: e.clientX,
      startY: e.clientY,
      scrollLeft: el.scrollLeft,
      scrollTop: el.scrollTop,
      moved: false,
    };
  };

  const handleDragMove = (e) => {
    const el = zoomScrollRef.current;
    const drag = dragStateRef.current;
    if (!isDragging || !el || !drag) return;
    const dx = e.clientX - drag.startX;
    const dy = e.clientY - drag.startY;
    if (Math.hypot(dx, dy) > 5) {
      drag.moved = true;
    }
    el.scrollLeft = drag.scrollLeft - dx;
    el.scrollTop = drag.scrollTop - dy;
  };

  const handleDragEnd = (e) => {
    const el = zoomScrollRef.current;
    const drag = dragStateRef.current;
    if (el && e?.pointerId !== undefined) {
      try {
        el.releasePointerCapture?.(e.pointerId);
      } catch {
        void 0;
      }
    }
    setIsDragging(false);
    if (drag && !drag.moved && e.button === 0) {
      const nextIdx = zoomIdx < ZOOM_STAGES.length - 1 ? zoomIdx + 1 : 0;
      applyZoomWithAnchor(nextIdx, e.clientX, e.clientY);
    }
    dragStateRef.current = null;
  };

  const handleZoomWheel = (e) => {
    if (!e.ctrlKey && !e.metaKey) return;
    e.preventDefault();
    if (e.deltaY < 0) {
      applyZoomWithAnchor(zoomIdx + 1, e.clientX, e.clientY);
    } else if (e.deltaY > 0) {
      applyZoomWithAnchor(zoomIdx - 1, e.clientX, e.clientY);
    }
  };

  const handleTouchStart = (e) => {
    if (e.touches.length === 1) {
      touchStartXRef.current = e.touches[0].clientX;
    }
  };

  const handleTouchEnd = (e) => {
    if (touchStartXRef.current !== null && e.changedTouches.length === 1) {
      const deltaX = e.changedTouches[0].clientX - touchStartXRef.current;
      if (Math.abs(deltaX) > 48) {
        selectAngle(deltaX < 0 ? activeIndex + 1 : activeIndex - 1);
      }
    }
    touchStartXRef.current = null;
  };

  return (
    <div className="flex flex-col gap-3">
      <div className="flex flex-col-reverse gap-3 sm:flex-row">
        <div className="flex flex-row items-center gap-2 overflow-x-auto pb-1 sm:w-16 sm:flex-col sm:overflow-visible sm:pb-0 lg:w-20">
          {angles.map((angle, idx) => {
            const isSelected = idx === activeIndex;
            const thumbAvailable =
              angle.status === 'available' && angle.image_url && !failedUrls[angle.image_url];
            return (
              <button
                key={angle.key || idx}
                type="button"
                onClick={() => selectAngle(idx)}
                data-angle-thumb={angle.key}
                aria-label={`${angle.label} (${thumbAvailable ? 'Available' : 'Image needed'})`}
                className={`relative aspect-[3/4] w-16 shrink-0 cursor-pointer overflow-hidden rounded-xl border text-left transition sm:w-full ${
                  isSelected
                    ? 'border-[#641B32] ring-2 ring-[#641B32]/40'
                    : 'border-[#D9A0A9]/60 bg-[#FFF9F2] opacity-85 hover:opacity-100'
                }`}
              >
                {thumbAvailable ? (
                  <img
                    src={angle.image_url}
                    alt={angle.alt_text || angle.label}
                    className="h-full w-full object-cover object-top"
                  />
                ) : (
                  <div className="flex h-full w-full flex-col items-center justify-center bg-[#F5E7E8]/60 p-1 text-center">
                    <Camera className="h-3.5 w-3.5 text-[#A83F5E]" />
                    <span className="mt-1 text-[9px] font-semibold leading-tight text-[#641B32]">
                      {angle.label.split(' ')[0]}
                    </span>
                    <span className="text-[8px] text-[#A83F5E]">Pending</span>
                  </div>
                )}
              </button>
            );
          })}
          <button
            type="button"
            onClick={() => selectAngle(activeIndex + 1)}
            aria-label="Next saree angle thumbnail"
            className="hidden h-7 w-7 shrink-0 cursor-pointer items-center justify-center rounded-full border border-[#D9A0A9]/60 bg-white text-[#641B32] shadow-sm hover:bg-[#F5E7E8] sm:inline-flex"
          >
            <ChevronDown className="h-4 w-4" />
          </button>
        </div>

        <div className="relative flex-1">
          <div
            data-testid="gallery-main-stage"
            onTouchStart={handleTouchStart}
            onTouchEnd={handleTouchEnd}
            onClick={handleOpenFullscreen}
            className={`relative aspect-[3/4] w-full select-none overflow-hidden rounded-2xl border border-[#D9A0A9]/45 bg-[#FFF9F2] shadow-sm transition hover:shadow-md ${
              hasImage ? 'cursor-zoom-in' : ''
            }`}
          >
            {hasImage ? (
              <img
                src={activeAngle.image_url}
                alt={activeAngle.alt_text || product?.name}
                onError={() =>
                  setFailedUrls((prev) => ({
                    ...prev,
                    [activeAngle.image_url]: true,
                  }))
                }
                className="h-full w-full object-cover object-top transition duration-500 hover:scale-[1.015]"
              />
            ) : (
              <div className="flex h-full w-full flex-col items-center justify-center bg-gradient-to-b from-[#FFF9F2] via-[#F5E7E8]/50 to-[#F5E7E8] p-8 text-center">
                <div className="flex h-16 w-16 items-center justify-center rounded-full border border-[#D9A0A9] bg-white text-[#641B32] shadow-sm">
                  <Camera className="h-7 w-7" />
                </div>
                <span className="mt-4 rounded-full border border-[#C39A52] bg-white px-3 py-1 text-xs font-semibold uppercase tracking-wider text-[#641B32]">
                  Angle {activeAngle?.angleNumber} of 5 · Image Needed
                </span>
                <h3 className="mt-3 font-serif text-xl font-semibold text-[#3D1023]">
                  {activeAngle?.label}
                </h3>
                <p className="mt-2 max-w-sm text-sm text-[#641B32]/80">
                  {activeAngle?.desc}
                </p>
                <p className="mt-4 text-xs text-[#A83F5E]">
                  {availableCount} of 5 photography angles captured for {product?.name}.
                </p>
                {availableCount > 0 && activeIndex !== firstAvailableIdx && (
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      selectAngle(firstAvailableIdx);
                    }}
                    className="mt-4 cursor-pointer rounded-full bg-[#641B32] px-4 py-2 text-xs font-semibold text-[#FFF9F2] transition hover:bg-[#3D1023]"
                  >
                    Return to Available View ({angles[firstAvailableIdx]?.label})
                  </button>
                )}
              </div>
            )}

            <div className="pointer-events-none absolute left-3 top-3 flex items-center gap-1.5 rounded-full bg-[#220713]/75 px-3 py-1 text-[11px] font-medium text-[#FFF9F2] backdrop-blur-md">
              {selectedVariant?.color_name && (
                <>
                  <span className="max-w-28 truncate text-[#F7E8D0]">{selectedVariant.color_name}</span>
                  <span className="text-[#C39A52]">&middot;</span>
                </>
              )}
              <span>
                {activeIndex + 1} / {angles.length}
              </span>
              <span className="text-[#C39A52]">&middot;</span>
              <span className="max-w-36 truncate">{activeAngle?.label}</span>
            </div>

            <div
              onClick={(e) => e.stopPropagation()}
              className="absolute right-3 top-3 flex flex-col gap-2"
            >
              {onToggleWishlist && (
                <button
                  type="button"
                  onClick={onToggleWishlist}
                  aria-label={wishlisted ? 'Remove from wishlist' : 'Save to wishlist'}
                  className={`flex h-9 w-9 cursor-pointer items-center justify-center rounded-full border shadow-md backdrop-blur-md transition ${
                    wishlisted
                      ? 'border-[#641B32] bg-[#641B32] text-[#FFF9F2] ring-2 ring-[#C39A52]/60'
                      : 'border-[#D9A0A9]/50 bg-white/90 text-[#3D1023] hover:bg-[#F5E7E8]'
                  }`}
                >
                  <Heart className={`h-4 w-4 ${wishlisted ? 'fill-current' : ''}`} />
                </button>
              )}
              {onShare && (
                <button
                  type="button"
                  onClick={onShare}
                  aria-label="Share saree link"
                  className="flex h-9 w-9 cursor-pointer items-center justify-center rounded-full border border-[#D9A0A9]/50 bg-white/90 text-[#3D1023] shadow-md backdrop-blur-md transition hover:bg-[#F5E7E8]"
                >
                  <Share2 className="h-4 w-4" />
                </button>
              )}
            </div>

            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                selectAngle(activeIndex - 1);
              }}
              aria-label="Previous angle"
              className="absolute left-3 top-1/2 flex h-9 w-9 -translate-y-1/2 cursor-pointer items-center justify-center rounded-full bg-white/90 text-[#3D1023] shadow-md backdrop-blur-md transition hover:bg-[#641B32] hover:text-[#FFF9F2]"
            >
              <ChevronLeft className="h-4 w-4" />
            </button>
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                selectAngle(activeIndex + 1);
              }}
              aria-label="Next angle"
              className="absolute right-3 top-1/2 flex h-9 w-9 -translate-y-1/2 cursor-pointer items-center justify-center rounded-full bg-white/90 text-[#3D1023] shadow-md backdrop-blur-md transition hover:bg-[#641B32] hover:text-[#FFF9F2]"
            >
              <ChevronRight className="h-4 w-4" />
            </button>
          </div>
        </div>
      </div>

      <AnimatePresence>
        {fullscreenOpen && hasImage && (
          <motion.div
            key="fullscreen-zoom-viewer"
            role="dialog"
            aria-modal="true"
            aria-label={`${product?.name} detailed edge-to-edge zoom viewer`}
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.2 }}
            className="fixed inset-0 z-50 bg-[#1B1215]"
          >
            <div className="pointer-events-none fixed left-1/2 top-4 z-50 hidden -translate-x-1/2 items-center gap-2 rounded-full border border-[#D9CBBF]/70 bg-[#FAF6F0]/90 px-4 py-1 text-[11px] font-medium text-[#3D1023] shadow-sm backdrop-blur-md sm:inline-flex">
              <span>
                Click on any weave detail to zoom ({currentZoom.label}) &middot; Drag anywhere to inspect edge to edge
              </span>
            </div>

            <div
              ref={zoomScrollRef}
              onPointerDown={handleDragStart}
              onPointerMove={handleDragMove}
              onPointerUp={handleDragEnd}
              onPointerCancel={handleDragEnd}
              onWheel={handleZoomWheel}
              className={`h-full w-full touch-none select-none overflow-auto ${
                isDragging
                  ? 'cursor-grabbing'
                  : zoomIdx < ZOOM_STAGES.length - 1
                    ? 'cursor-zoom-in'
                    : 'cursor-grab'
              }`}
            >
              <motion.img
                key={activeAngle.image_url}
                src={activeAngle.image_url}
                alt={activeAngle.alt_text || product?.name}
                draggable={false}
                initial={{ opacity: 0.85 }}
                animate={{ opacity: 1 }}
                transition={{ duration: 0.2, ease: 'easeOut' }}
                className={`block h-auto ${currentZoom.widthClass}`}
              />
            </div>

            <div className="pointer-events-none fixed bottom-5 left-1/2 z-50 flex max-w-[95vw] -translate-x-1/2 flex-wrap items-center justify-center gap-2.5 sm:bottom-6 sm:gap-3">
              <button
                type="button"
                onClick={() => stepFullscreenAvailable(-1)}
                disabled={availableCount <= 1}
                aria-label="Previous saree image"
                className="pointer-events-auto flex h-10 w-10 cursor-pointer items-center justify-center rounded-full border border-[#D9CBBF]/85 bg-[#FAF6F0]/95 text-[#3D1023] shadow-lg backdrop-blur-md transition hover:scale-105 hover:bg-white disabled:cursor-not-allowed disabled:opacity-45 sm:h-11 sm:w-11"
              >
                <ChevronLeft className="h-4 w-4" strokeWidth={1.9} />
              </button>

              <div className="pointer-events-auto flex items-center gap-1 rounded-full border border-[#D9CBBF]/85 bg-[#FAF6F0]/95 px-2 py-1 shadow-xl backdrop-blur-md">
                <button
                  type="button"
                  onClick={() => applyZoomWithAnchor(zoomIdx - 1)}
                  disabled={zoomIdx <= 0}
                  aria-label="Zoom out"
                  className="flex h-8 w-8 cursor-pointer items-center justify-center rounded-full text-[#3D1023] transition hover:bg-[#EFE5DC] disabled:cursor-not-allowed disabled:opacity-35"
                >
                  <Minus className="h-3.5 w-3.5" />
                </button>

                {ZOOM_STAGES.map((stage, idx) => (
                  <button
                    key={stage.label}
                    type="button"
                    onClick={() => applyZoomWithAnchor(idx)}
                    aria-label={`Set zoom to ${stage.label}`}
                    className={`cursor-pointer rounded-full px-2.5 py-1 text-[11.5px] font-semibold transition ${
                      idx === zoomIdx
                        ? 'bg-[#641B32] text-[#FFF9F2] shadow-xs'
                        : 'text-[#3D1023]/80 hover:bg-[#EFE5DC] hover:text-[#3D1023]'
                    }`}
                  >
                    {stage.label}
                  </button>
                ))}

                <button
                  type="button"
                  onClick={() => applyZoomWithAnchor(zoomIdx + 1)}
                  disabled={zoomIdx >= ZOOM_STAGES.length - 1}
                  aria-label="Zoom in deeper"
                  className="flex h-8 w-8 cursor-pointer items-center justify-center rounded-full text-[#3D1023] transition hover:bg-[#EFE5DC] disabled:cursor-not-allowed disabled:opacity-35"
                >
                  <Plus className="h-3.5 w-3.5" />
                </button>

                {zoomIdx > 0 && (
                  <button
                    type="button"
                    onClick={() => applyZoomWithAnchor(0)}
                    aria-label="Reset zoom to 1x"
                    className="flex h-8 w-8 cursor-pointer items-center justify-center rounded-full text-[#641B32] transition hover:bg-[#F5E7E8]"
                  >
                    <RotateCcw className="h-3.5 w-3.5" />
                  </button>
                )}
              </div>

              <button
                type="button"
                onClick={handleCloseFullscreen}
                aria-label="Close zoom view"
                className="pointer-events-auto flex h-11 w-11 cursor-pointer items-center justify-center rounded-full border border-[#D9CBBF]/85 bg-[#FAF6F0]/95 text-[#3D1023] shadow-xl backdrop-blur-md transition hover:scale-105 hover:bg-white sm:h-12 sm:w-12"
              >
                <X className="h-5 w-5" strokeWidth={2} />
              </button>

              <button
                type="button"
                onClick={() => stepFullscreenAvailable(1)}
                disabled={availableCount <= 1}
                aria-label="Next saree image"
                className="pointer-events-auto flex h-10 w-10 cursor-pointer items-center justify-center rounded-full border border-[#D9CBBF]/85 bg-[#FAF6F0]/95 text-[#3D1023] shadow-lg backdrop-blur-md transition hover:scale-105 hover:bg-white disabled:cursor-not-allowed disabled:opacity-45 sm:h-11 sm:w-11"
              >
                <ChevronRight className="h-4 w-4" strokeWidth={1.9} />
              </button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
