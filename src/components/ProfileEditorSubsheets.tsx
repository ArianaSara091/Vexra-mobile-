import React, { useEffect, useRef, useState } from 'react';
import { Ban, Check, ChevronRight, ImagePlus, Link2, Trash2, X } from 'lucide-react';
import type {
  AvatarDecorationId,
  DisplayNameEffect,
  DisplayNameFont,
  DisplayNameStyle,
  NameplateId,
  ProfileEffectId,
  ProfileFrameId,
  ServerTagOption,
} from '../types';
import {
  AVATAR_DECORATIONS,
  COLOR_PICKER_PRESETS,
  DISPLAY_NAME_EFFECTS,
  DISPLAY_NAME_FONTS,
  NAMEPLATES,
  PROFILE_EFFECTS,
  PROFILE_FRAMES,
  getDisplayNameInlineStyle,
  hexToHsv,
  hsvToHex,
  isValidHex,
  normalizeHex,
} from '../lib/profileStyles';
import { ServerTagChip } from './BadgeStrip';

/**
 * Interactive 2D SV + Hue Color Picker Sheet ("Pick a Color")
 * Matches the Discord mobile bottom sheet layout with hex input, preset swatch row,
 * touch-draggable gradient area, rainbow hue slider, and Select confirmation.
 */
export function ColorPickerSheet({
  open,
  title = 'Pick a Color',
  value,
  allowDefault = false,
  onResetDefault,
  onSelect,
  onClose,
}: {
  open: boolean;
  title?: string;
  value: string;
  allowDefault?: boolean;
  onResetDefault?: () => void;
  onSelect: (hex: string) => void;
  onClose: () => void;
}) {
  const initialHex = isValidHex(value) ? value.toUpperCase() : '#000000';
  const [hsv, setHsv] = useState(() => hexToHsv(initialHex));
  const [hexInput, setHexInput] = useState(initialHex);
  const svBoxRef = useRef<HTMLDivElement>(null);
  const draggingRef = useRef(false);

  useEffect(() => {
    if (!open) return;
    const safe = isValidHex(value) ? value.toUpperCase() : '#000000';
    setHsv(hexToHsv(safe));
    setHexInput(safe);
  }, [open, value]);

  if (!open) return null;

  const currentHex = hsvToHex(hsv.h, hsv.s, hsv.v);
  const hueColor = hsvToHex(hsv.h, 1, 1);

  const updateFromPointer = (clientX: number, clientY: number) => {
    const rect = svBoxRef.current?.getBoundingClientRect();
    if (!rect || rect.width === 0 || rect.height === 0) return;
    const s = Math.max(0, Math.min(1, (clientX - rect.left) / rect.width));
    const v = Math.max(0, Math.min(1, 1 - (clientY - rect.top) / rect.height));
    const nextHsv = { h: hsv.h, s, v };
    setHsv(nextHsv);
    setHexInput(hsvToHex(nextHsv.h, nextHsv.s, nextHsv.v));
  };

  const handleHexChange = (raw: string) => {
    const cleaned = raw.startsWith('#') ? raw : `#${raw}`;
    setHexInput(cleaned.slice(0, 7).toUpperCase());
    if (isValidHex(cleaned)) {
      setHsv(hexToHsv(cleaned));
    }
  };

  const applyPreset = (hex: string) => {
    const upper = hex.toUpperCase();
    setHexInput(upper);
    setHsv(hexToHsv(upper));
  };

  return (
    <div
      className="fixed inset-0 z-[70] flex items-end sm:items-center justify-center bg-black/75 backdrop-blur-[2px]"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-label={title}
    >
      <div
        className="w-full sm:max-w-[400px] rounded-t-[26px] sm:rounded-[26px] bg-[#14141a] border border-white/10 shadow-2xl overflow-hidden animate-sheet-up text-white"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="pt-2.5 flex justify-center">
          <div className="h-1 w-10 rounded-full bg-white/30" />
        </div>

        {/* Header */}
        <div className="flex items-center justify-between px-4 py-3 border-b border-white/[0.06]">
          <button
            type="button"
            onClick={onClose}
            aria-label="Cancel color picker"
            className="h-9 w-9 rounded-full flex items-center justify-center text-white/70 hover:bg-white/10 cursor-pointer"
          >
            <X className="h-5 w-5" />
          </button>
          <h3 className="font-display font-semibold text-base text-white">{title}</h3>
          <button
            type="button"
            onClick={() => {
              const finalHex = isValidHex(hexInput) ? hexInput.toUpperCase() : currentHex;
              onSelect(normalizeHex(finalHex));
              onClose();
            }}
            className="min-h-[36px] px-3 rounded-full text-sm font-semibold text-[#818cf8] hover:text-[#a5b4fc] hover:bg-white/[0.06] cursor-pointer"
          >
            Select
          </button>
        </div>

        <div className="p-4 pb-6 pb-safe space-y-4">
          {/* Hex input + live preview swatch */}
          <div className="flex items-center gap-2.5 rounded-2xl bg-[#0b0b0f] border border-white/10 px-3 py-2">
            <span
              className="h-7 w-7 rounded-lg border border-white/15 shrink-0"
              style={{ backgroundColor: currentHex }}
            />
            <input
              type="text"
              value={hexInput}
              onChange={(e) => handleHexChange(e.target.value)}
              spellCheck={false}
              aria-label="Hex color code"
              className="flex-1 bg-transparent text-sm font-mono text-white focus:outline-none uppercase tracking-wider"
              placeholder="#000000"
            />
            {allowDefault && onResetDefault && (
              <button
                type="button"
                onClick={() => {
                  onResetDefault();
                  onClose();
                }}
                className="text-xs font-medium text-white/60 hover:text-white px-2 py-1 rounded-lg bg-white/[0.06] cursor-pointer"
              >
                Default
              </button>
            )}
          </div>

          {/* Preset swatches row */}
          <div className="flex items-center gap-2 overflow-x-auto pb-1 no-scrollbar">
            {COLOR_PICKER_PRESETS.map((preset) => {
              const active = currentHex.toUpperCase() === preset.toUpperCase();
              const isWhite = preset.toUpperCase() === '#FFFFFF';
              return (
                <button
                  key={preset}
                  type="button"
                  onClick={() => applyPreset(preset)}
                  aria-label={`Select color ${preset}`}
                  className={`h-9 w-9 shrink-0 rounded-full border flex items-center justify-center transition-transform cursor-pointer ${
                    active ? 'border-white scale-105' : 'border-white/15'
                  }`}
                  style={{ backgroundColor: preset }}
                >
                  {active && (
                    <Check
                      className={`h-4 w-4 ${isWhite ? 'text-black' : 'text-white'}`}
                      strokeWidth={3}
                    />
                  )}
                </button>
              );
            })}
          </div>

          {/* Interactive 2D Saturation / Value square */}
          <div
            ref={svBoxRef}
            onPointerDown={(e) => {
              draggingRef.current = true;
              (e.currentTarget as HTMLDivElement).setPointerCapture(e.pointerId);
              updateFromPointer(e.clientX, e.clientY);
            }}
            onPointerMove={(e) => {
              if (!draggingRef.current) return;
              updateFromPointer(e.clientX, e.clientY);
            }}
            onPointerUp={(e) => {
              draggingRef.current = false;
              try {
                (e.currentTarget as HTMLDivElement).releasePointerCapture(e.pointerId);
              } catch {
                // ignore
              }
            }}
            className="relative h-48 w-full rounded-2xl overflow-hidden touch-none select-none cursor-crosshair border border-white/10"
            style={{
              backgroundColor: hueColor,
              backgroundImage:
                'linear-gradient(to top, #000000, transparent), linear-gradient(to right, #ffffff, transparent)',
            }}
          >
            <div
              className="absolute h-5 w-5 -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-white shadow-[0_0_0_1.5px_rgba(0,0,0,0.65)] pointer-events-none"
              style={{
                left: `${hsv.s * 100}%`,
                top: `${(1 - hsv.v) * 100}%`,
                backgroundColor: currentHex,
              }}
            />
          </div>

          {/* Rainbow Hue slider */}
          <div className="space-y-1.5">
            <div className="relative h-5 flex items-center">
              <div
                className="absolute inset-x-0 h-3 rounded-full border border-white/10"
                style={{
                  background:
                    'linear-gradient(to right, #FF0000 0%, #FFFF00 17%, #00FF00 33%, #00FFFF 50%, #0000FF 67%, #FF00FF 83%, #FF0000 100%)',
                }}
              />
              <input
                type="range"
                min={0}
                max={359}
                value={Math.round(hsv.h)}
                aria-label="Hue"
                onChange={(e) => {
                  const nextHsv = { ...hsv, h: Number(e.target.value) };
                  setHsv(nextHsv);
                  setHexInput(hsvToHex(nextHsv.h, nextHsv.s, nextHsv.v));
                }}
                className="relative w-full h-5 appearance-none bg-transparent cursor-pointer [&::-webkit-slider-thumb]:appearance-none [&::-webkit-slider-thumb]:h-5 [&::-webkit-slider-thumb]:w-5 [&::-webkit-slider-thumb]:rounded-full [&::-webkit-slider-thumb]:bg-white [&::-webkit-slider-thumb]:border-2 [&::-webkit-slider-thumb]:border-black/40 [&::-webkit-slider-thumb]:shadow-md"
              />
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

/**
 * Helper to read and optionally resize uploaded raster images cleanly into a safe data URL
 * so the backend JSON store stays lightweight while preserving animated GIFs under 1.8MB.
 */
async function readImageFileAsDataUrl(file: File, maxDimension: number): Promise<string> {
  const allowed = ['image/png', 'image/jpeg', 'image/jpg', 'image/gif', 'image/webp'];
  if (!allowed.includes(file.type)) {
    throw new Error('Please select a PNG, JPG, GIF, or WebP image.');
  }
  if (file.size > 10 * 1024 * 1024) {
    throw new Error('Image must be under 10MB.');
  }

  const rawDataUrl = await new Promise<string>((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result || ''));
    reader.onerror = () => reject(new Error('Could not read image file.'));
    reader.readAsDataURL(file);
  });

  if (file.type === 'image/gif') {
    if (rawDataUrl.length > 2_600_000) {
      throw new Error('Animated GIF is too large after encoding. Please use a GIF under 1.8MB or paste a URL.');
    }
    return rawDataUrl;
  }

  return await new Promise<string>((resolve, reject) => {
    const img = new Image();
    img.onload = () => {
      const isAvatar = maxDimension === 512;
      const sourceWidth = img.naturalWidth || img.width || 1;
      const sourceHeight = img.naturalHeight || img.height || 1;
      const canvas = document.createElement('canvas');

      if (isAvatar) {
        // Keep the entire gallery photo visible in the avatar. A blurred,
        // cover-sized copy fills the square behind it, while the original
        // image is fitted and centered without cutting off its edges.
        const size = 512;
        canvas.width = size;
        canvas.height = size;
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          resolve(rawDataUrl);
          return;
        }

        ctx.fillStyle = '#14141a';
        ctx.fillRect(0, 0, size, size);

        const coverScale = Math.max(size / sourceWidth, size / sourceHeight);
        const coverWidth = sourceWidth * coverScale;
        const coverHeight = sourceHeight * coverScale;
        ctx.save();
        ctx.filter = 'blur(22px) brightness(0.62)';
        ctx.drawImage(
          img,
          (size - coverWidth) / 2,
          (size - coverHeight) / 2,
          coverWidth,
          coverHeight
        );
        ctx.restore();

        const fitScale = Math.min((size - 28) / sourceWidth, (size - 28) / sourceHeight);
        const fitWidth = sourceWidth * fitScale;
        const fitHeight = sourceHeight * fitScale;
        ctx.drawImage(
          img,
          (size - fitWidth) / 2,
          (size - fitHeight) / 2,
          fitWidth,
          fitHeight
        );
        resolve(canvas.toDataURL('image/jpeg', 0.9));
        return;
      }

      // Banners keep their original aspect ratio and are only resized.
      const scale = Math.min(1, maxDimension / Math.max(sourceWidth, sourceHeight));
      const w = Math.max(1, Math.round(sourceWidth * scale));
      const h = Math.max(1, Math.round(sourceHeight * scale));
      canvas.width = w;
      canvas.height = h;
      const ctx = canvas.getContext('2d');
      if (!ctx) {
        resolve(rawDataUrl);
        return;
      }
      ctx.drawImage(img, 0, 0, sourceWidth, sourceHeight, 0, 0, w, h);
      resolve(canvas.toDataURL('image/jpeg', 0.86));
    };
    img.onerror = () => reject(new Error('Could not process selected image.'));
    img.src = rawDataUrl;
  });
}

/**
 * Profile Banner / Avatar Action Sheet
 * Matches the screenshot: "Profile Banner" -> "Change Banner" (with size note) + red "Remove Banner"
 */
export function ImageActionSheet({
  open,
  kind,
  currentUrl,
  isServerOverride = false,
  onChangeUrl,
  onRemove,
  onClose,
  onError,
}: {
  open: boolean;
  kind: 'banner' | 'avatar';
  currentUrl: string;
  isServerOverride?: boolean;
  onChangeUrl: (nextUrl: string) => void;
  onRemove: () => void;
  onClose: () => void;
  onError: (msg: string) => void;
}) {
  const fileRef = useRef<HTMLInputElement>(null);
  const [urlDraft, setUrlDraft] = useState(currentUrl.startsWith('data:') ? '' : currentUrl);
  const [showUrlInput, setShowUrlInput] = useState(false);
  const [processing, setProcessing] = useState(false);

  useEffect(() => {
    if (!open) return;
    setUrlDraft(currentUrl.startsWith('data:') ? '' : currentUrl);
    setShowUrlInput(false);
  }, [open, currentUrl]);

  if (!open) return null;

  const isBanner = kind === 'banner';
  const title = isBanner ? 'Profile Banner' : 'Profile Avatar';
  const changeLabel = isBanner ? 'Change Banner' : 'Change Avatar';
  const removeLabel = isBanner
    ? isServerOverride
      ? 'Reset Server Banner'
      : 'Remove Banner'
    : isServerOverride
      ? 'Reset Server Avatar'
      : 'Remove Avatar';
  const hint = isBanner
    ? 'Upload a PNG, JPG, or GIF under 10MB. Images should be at least 680x240.'
    : 'Upload a PNG, JPG, or GIF under 10MB. Square images work best.';

  const handleFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    setProcessing(true);
    try {
      const dataUrl = await readImageFileAsDataUrl(file, isBanner ? 1200 : 512);
      onChangeUrl(dataUrl);
      onClose();
    } catch (err: any) {
      onError(err.message || 'Could not upload image');
    } finally {
      setProcessing(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-[70] flex items-end sm:items-center justify-center bg-black/75 backdrop-blur-[2px]"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-label={title}
    >
      <div
        className="w-full sm:max-w-[400px] rounded-t-[26px] sm:rounded-[26px] bg-[#14141a] border border-white/10 shadow-2xl overflow-hidden animate-sheet-up text-white"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="pt-2.5 flex justify-center">
          <div className="h-1 w-10 rounded-full bg-white/30" />
        </div>
        <div className="px-5 pt-3 pb-5 pb-safe space-y-3">
          <div className="flex items-center justify-between">
            <h3 className="font-display font-bold text-lg text-white">{title}</h3>
            <button
              type="button"
              onClick={onClose}
              aria-label="Close"
              className="h-8 w-8 rounded-full flex items-center justify-center text-white/60 hover:bg-white/10 cursor-pointer"
            >
              <X className="h-4 w-4" />
            </button>
          </div>

          <input
            ref={fileRef}
            type="file"
            accept="image/png,image/jpeg,image/jpg,image/gif,image/webp"
            onChange={handleFile}
            className="hidden"
          />

          {/* Main rounded action group */}
          <div className="rounded-2xl bg-[#0b0b0f] border border-white/[0.08] overflow-hidden divide-y divide-white/[0.06]">
            <button
              type="button"
              disabled={processing}
              onClick={() => fileRef.current?.click()}
              className="w-full px-4 py-3.5 text-left hover:bg-white/[0.04] transition-colors flex items-start gap-3 cursor-pointer disabled:opacity-50"
            >
              <ImagePlus className="h-5 w-5 text-[#a78bfa] shrink-0 mt-0.5" />
              <div>
                <div className="text-sm font-semibold text-white">
                  {processing ? 'Processing image…' : changeLabel}
                </div>
                <div className="text-xs text-white/55 mt-0.5 leading-snug">{hint}</div>
              </div>
            </button>

            <button
              type="button"
              onClick={() => setShowUrlInput((prev) => !prev)}
              className="w-full px-4 py-3 text-left hover:bg-white/[0.04] transition-colors flex items-center justify-between cursor-pointer"
            >
              <span className="flex items-center gap-3 text-sm font-medium text-white/90">
                <Link2 className="h-4 w-4 text-white/60" />
                <span>Paste image URL</span>
              </span>
              <ChevronRight
                className={`h-4 w-4 text-white/40 transition-transform ${showUrlInput ? 'rotate-90' : ''}`}
              />
            </button>

            {showUrlInput && (
              <div className="p-3 flex gap-2 bg-[#09090d]">
                <input
                  type="url"
                  value={urlDraft}
                  onChange={(e) => setUrlDraft(e.target.value)}
                  placeholder="https://example.com/image.png"
                  className="flex-1 min-w-0 rounded-xl bg-[#15151d] border border-white/10 px-3 py-2 text-xs text-white focus:outline-none focus:border-[#7C5CFF]"
                />
                <button
                  type="button"
                  onClick={() => {
                    onChangeUrl(urlDraft.trim());
                    onClose();
                  }}
                  className="px-3.5 py-2 rounded-xl bg-[#7C5CFF] hover:bg-[#6d4aff] text-xs font-semibold text-white cursor-pointer"
                >
                  Apply
                </button>
              </div>
            )}
          </div>

          {/* Destructive remove button */}
          <button
            type="button"
            onClick={() => {
              onRemove();
              onClose();
            }}
            className="w-full min-h-[46px] rounded-2xl bg-[#0b0b0f] border border-white/[0.08] hover:bg-rose-500/10 text-rose-400 text-sm font-semibold flex items-center justify-center gap-2 transition-colors cursor-pointer"
          >
            <Trash2 className="h-4 w-4" />
            <span>{removeLabel}</span>
          </button>
        </div>
      </div>
    </div>
  );
}

/**
 * Display Name Styles Picker Sheet (Font + Effect + Color)
 */
export function DisplayNameStyleSheet({
  open,
  sampleName,
  value,
  allowDefault = false,
  onResetDefault,
  onChange,
  onOpenColorPicker,
  onClose,
}: {
  open: boolean;
  sampleName: string;
  value: DisplayNameStyle;
  allowDefault?: boolean;
  onResetDefault?: () => void;
  onChange: (next: DisplayNameStyle) => void;
  onOpenColorPicker: () => void;
  onClose: () => void;
}) {
  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-[65] flex items-end sm:items-center justify-center bg-black/75 backdrop-blur-[2px]"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-label="Display Name Styles"
    >
      <div
        className="w-full sm:max-w-[420px] max-h-[88dvh] flex flex-col rounded-t-[26px] sm:rounded-[26px] bg-[#14141a] border border-white/10 shadow-2xl overflow-hidden animate-sheet-up text-white"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="pt-2.5 flex justify-center shrink-0">
          <div className="h-1 w-10 rounded-full bg-white/30" />
        </div>
        <div className="flex items-center justify-between px-4 py-3 border-b border-white/[0.06] shrink-0">
          <button
            type="button"
            onClick={onClose}
            aria-label="Close"
            className="h-9 w-9 rounded-full flex items-center justify-center text-white/70 hover:bg-white/10 cursor-pointer"
          >
            <X className="h-5 w-5" />
          </button>
          <h3 className="font-display font-semibold text-base text-white">Display Name Styles</h3>
          <button
            type="button"
            onClick={onClose}
            className="min-h-[36px] px-3 rounded-full text-sm font-semibold text-[#818cf8] hover:bg-white/[0.06] cursor-pointer"
          >
            Done
          </button>
        </div>

        <div className="flex-1 overflow-y-auto vexra-scroll p-4 pb-6 pb-safe space-y-5">
          {/* Live name preview */}
          <div className="rounded-2xl bg-[#09090d] border border-white/[0.08] p-5 text-center">
            <div className="text-[11px] uppercase tracking-wider text-white/45 mb-2">Preview</div>
            <div
              className="text-2xl sm:text-3xl truncate"
              style={getDisplayNameInlineStyle(value)}
            >
              {sampleName || 'Lucidy'}
            </div>
          </div>

          {/* Font options */}
          <div>
            <div className="text-xs font-semibold text-white/60 mb-2">Font</div>
            <div className="grid grid-cols-1 gap-2">
              {DISPLAY_NAME_FONTS.map((font) => {
                const active = value.font === font.id;
                return (
                  <button
                    key={font.id}
                    type="button"
                    onClick={() => onChange({ ...value, font: font.id as DisplayNameFont })}
                    className={`w-full rounded-2xl border px-3.5 py-2.5 flex items-center gap-3 text-left transition-colors cursor-pointer ${
                      active
                        ? 'bg-[#7C5CFF]/15 border-[#7C5CFF] text-white'
                        : 'bg-[#0b0b0f] border-white/[0.08] text-white/85 hover:bg-white/[0.03]'
                    }`}
                  >
                    <div
                      className="h-10 w-10 rounded-xl bg-white/[0.06] flex items-center justify-center text-lg shrink-0"
                      style={{
                        fontFamily: font.fontFamily,
                        fontWeight: font.fontWeight,
                        fontStyle: font.fontStyle || 'normal',
                      }}
                    >
                      Gg
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="text-sm font-semibold">{font.label}</div>
                      <div className="text-xs text-white/50">{font.description}</div>
                    </div>
                    {active && <Check className="h-4 w-4 text-[#a78bfa] shrink-0" />}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Effect selector */}
          <div>
            <div className="text-xs font-semibold text-white/60 mb-2">Effect</div>
            <div className="grid grid-cols-3 gap-2">
              {DISPLAY_NAME_EFFECTS.map((ef) => {
                const active = value.effect === ef.id;
                return (
                  <button
                    key={ef.id}
                    type="button"
                    onClick={() => onChange({ ...value, effect: ef.id as DisplayNameEffect })}
                    className={`min-h-[42px] rounded-xl border text-xs font-semibold transition-colors cursor-pointer ${
                      active
                        ? 'bg-[#7C5CFF]/20 border-[#7C5CFF] text-white'
                        : 'bg-[#0b0b0f] border-white/[0.08] text-white/70 hover:bg-white/[0.04]'
                    }`}
                  >
                    {ef.label}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Color row */}
          <div>
            <div className="text-xs font-semibold text-white/60 mb-2">Color</div>
            <button
              type="button"
              onClick={onOpenColorPicker}
              className="w-full rounded-2xl bg-[#0b0b0f] border border-white/[0.08] px-4 py-3 flex items-center justify-between hover:bg-white/[0.04] cursor-pointer"
            >
              <span className="flex items-center gap-3 text-sm font-medium text-white">
                <span
                  className="h-6 w-6 rounded-lg border border-white/20"
                  style={{ backgroundColor: value.color }}
                />
                <span className="font-mono text-xs uppercase">{value.color}</span>
              </span>
              <ChevronRight className="h-4 w-4 text-white/40" />
            </button>
          </div>

          {allowDefault && onResetDefault && (
            <button
              type="button"
              onClick={() => {
                onResetDefault();
                onClose();
              }}
              className="w-full min-h-[44px] rounded-2xl bg-white/[0.05] hover:bg-white/[0.09] text-xs font-semibold text-white/75 cursor-pointer"
            >
              Reset to Main Profile Default
            </button>
          )}
        </div>
      </div>
    </div>
  );
}

/**
 * Reusable Option Picker Sheet for:
 * Avatar Decoration, Profile Effect, Profile Frame, Nameplate, and Server Tag
 */
export function CustomizationPickerSheet({
  open,
  mode,
  selectedId,
  serverTagOptions = [],
  selectedServerTag,
  allowDefault = false,
  onSelectDecoration,
  onSelectEffect,
  onSelectFrame,
  onSelectNameplate,
  onSelectServerTag,
  onClose,
}: {
  open: boolean;
  mode: 'decoration' | 'effect' | 'frame' | 'nameplate' | 'server-tag' | null;
  selectedId?: string | null;
  serverTagOptions?: ServerTagOption[];
  selectedServerTag?: ServerTagOption | null;
  allowDefault?: boolean;
  onSelectDecoration?: (id: AvatarDecorationId | null) => void;
  onSelectEffect?: (id: ProfileEffectId | null) => void;
  onSelectFrame?: (id: ProfileFrameId | null) => void;
  onSelectNameplate?: (id: NameplateId | null) => void;
  onSelectServerTag?: (tag: ServerTagOption | null) => void;
  onClose: () => void;
}) {
  if (!open || !mode) return null;

  const titles: Record<NonNullable<typeof mode>, string> = {
    decoration: 'Avatar Decoration',
    effect: 'Profile Effect',
    frame: 'Profile Frame',
    nameplate: 'Nameplate',
    'server-tag': 'Server Tag',
  };

  const renderDefaultButton = (isActive: boolean, onClick: () => void) =>
    allowDefault ? (
      <button
        type="button"
        onClick={() => {
          onClick();
          onClose();
        }}
        className={`w-full rounded-2xl border px-3.5 py-3 flex items-center justify-between text-left cursor-pointer ${
          isActive
            ? 'bg-[#7C5CFF]/15 border-[#7C5CFF] text-white'
            : 'bg-[#0b0b0f] border-white/[0.08] text-white/80 hover:bg-white/[0.03]'
        }`}
      >
        <div>
          <div className="text-sm font-semibold">Use Default (Main Profile)</div>
          <div className="text-xs text-white/50">Inherits your Main Profile choice.</div>
        </div>
        {isActive && <Check className="h-4 w-4 text-[#a78bfa]" />}
      </button>
    ) : null;

  return (
    <div
      className="fixed inset-0 z-[65] flex items-end sm:items-center justify-center bg-black/75 backdrop-blur-[2px]"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-label={titles[mode]}
    >
      <div
        className="w-full sm:max-w-[420px] max-h-[84dvh] flex flex-col rounded-t-[26px] sm:rounded-[26px] bg-[#14141a] border border-white/10 shadow-2xl overflow-hidden animate-sheet-up text-white"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="pt-2.5 flex justify-center shrink-0">
          <div className="h-1 w-10 rounded-full bg-white/30" />
        </div>
        <div className="flex items-center justify-between px-4 py-3 border-b border-white/[0.06] shrink-0">
          <button
            type="button"
            onClick={onClose}
            aria-label="Close"
            className="h-9 w-9 rounded-full flex items-center justify-center text-white/70 hover:bg-white/10 cursor-pointer"
          >
            <X className="h-5 w-5" />
          </button>
          <h3 className="font-display font-semibold text-base text-white">{titles[mode]}</h3>
          <span className="w-9" />
        </div>

        <div className="flex-1 overflow-y-auto vexra-scroll p-4 pb-6 pb-safe space-y-2.5">
          {mode === 'decoration' && (
            <>
              {renderDefaultButton(selectedId === null, () => onSelectDecoration?.(null))}
              {AVATAR_DECORATIONS.map((opt) => {
                const active = selectedId === opt.id;
                return (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => {
                      onSelectDecoration?.(opt.id);
                      onClose();
                    }}
                    className={`w-full rounded-2xl border px-3.5 py-3 flex items-center gap-3 text-left cursor-pointer ${
                      active
                        ? 'bg-[#7C5CFF]/15 border-[#7C5CFF]'
                        : 'bg-[#0b0b0f] border-white/[0.08] hover:bg-white/[0.03]'
                    }`}
                  >
                    <div
                      className="h-10 w-10 rounded-full flex items-center justify-center shrink-0"
                      style={
                        opt.id === 'none'
                          ? { border: '1px solid rgba(255,255,255,0.12)' }
                          : { background: opt.ringCss, padding: 2.5, boxShadow: opt.glowCss }
                      }
                    >
                      <div className="h-full w-full rounded-full bg-[#181820] flex items-center justify-center">
                        {opt.id === 'none' && <Ban className="h-4 w-4 text-white/45" />}
                      </div>
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="text-sm font-semibold text-white">{opt.label}</div>
                      <div className="text-xs text-white/50">{opt.description}</div>
                    </div>
                    {active && <Check className="h-4 w-4 text-[#a78bfa] shrink-0" />}
                  </button>
                );
              })}
            </>
          )}

          {mode === 'effect' && (
            <>
              {renderDefaultButton(selectedId === null, () => onSelectEffect?.(null))}
              {PROFILE_EFFECTS.map((opt) => {
                const active = selectedId === opt.id;
                return (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => {
                      onSelectEffect?.(opt.id);
                      onClose();
                    }}
                    className={`w-full rounded-2xl border px-3.5 py-3 flex items-center gap-3 text-left cursor-pointer ${
                      active
                        ? 'bg-[#7C5CFF]/15 border-[#7C5CFF]'
                        : 'bg-[#0b0b0f] border-white/[0.08] hover:bg-white/[0.03]'
                    }`}
                  >
                    <div
                      className="h-10 w-10 rounded-xl border border-white/10 shrink-0 flex items-center justify-center overflow-hidden relative bg-[#08080c]"
                    >
                      {opt.id === 'none' && <Ban className="h-4 w-4 text-white/45" />}
                      {opt.id === 'subtle-shimmer' && (
                        <div className="absolute inset-0 bg-[linear-gradient(125deg,transparent_25%,rgba(196,181,253,0.45)_50%,transparent_75%)]" />
                      )}
                      {opt.id === 'noir-stardust' && (
                        <div className="absolute inset-0 bg-[radial-gradient(white_1px,transparent_1.5px)] [background-size:10px_10px] opacity-65" />
                      )}
                      {opt.id === 'violet-mist' && (
                        <div className="absolute inset-0 bg-[radial-gradient(circle_at_30%_30%,rgba(124,92,255,0.6),transparent_70%)]" />
                      )}
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="text-sm font-semibold text-white">{opt.label}</div>
                      <div className="text-xs text-white/50">{opt.description}</div>
                    </div>
                    {active && <Check className="h-4 w-4 text-[#a78bfa] shrink-0" />}
                  </button>
                );
              })}
            </>
          )}

          {mode === 'frame' && (
            <>
              {renderDefaultButton(selectedId === null, () => onSelectFrame?.(null))}
              {PROFILE_FRAMES.map((opt) => {
                const active = selectedId === opt.id;
                return (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => {
                      onSelectFrame?.(opt.id);
                      onClose();
                    }}
                    className={`w-full rounded-2xl border px-3.5 py-3 flex items-center gap-3 text-left cursor-pointer ${
                      active
                        ? 'bg-[#7C5CFF]/15 border-[#7C5CFF]'
                        : 'bg-[#0b0b0f] border-white/[0.08] hover:bg-white/[0.03]'
                    }`}
                  >
                    <div
                      className={`h-10 w-10 rounded-xl shrink-0 flex items-center justify-center bg-[#09090d] ${
                        opt.id === 'hairline-violet'
                          ? 'border-2 border-[#7C5CFF]'
                          : opt.id === 'double-obsidian'
                            ? 'border-2 border-zinc-400/50 ring-1 ring-inset ring-white/20'
                            : opt.id === 'frosted-glass'
                              ? 'border-2 border-white/40'
                              : 'border border-white/12'
                      }`}
                    >
                      {opt.id === 'none' && <Ban className="h-4 w-4 text-white/45" />}
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="text-sm font-semibold text-white">{opt.label}</div>
                      <div className="text-xs text-white/50">{opt.description}</div>
                    </div>
                    {active && <Check className="h-4 w-4 text-[#a78bfa] shrink-0" />}
                  </button>
                );
              })}
            </>
          )}

          {mode === 'nameplate' && (
            <>
              {renderDefaultButton(selectedId === null, () => onSelectNameplate?.(null))}
              {NAMEPLATES.map((opt) => {
                const active = selectedId === opt.id;
                return (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => {
                      onSelectNameplate?.(opt.id);
                      onClose();
                    }}
                    className={`w-full rounded-2xl border px-3.5 py-3 flex items-center gap-3 text-left cursor-pointer ${
                      active
                        ? 'bg-[#7C5CFF]/15 border-[#7C5CFF]'
                        : 'bg-[#0b0b0f] border-white/[0.08] hover:bg-white/[0.03]'
                    }`}
                  >
                    <div
                      className="h-11 w-14 rounded-xl border border-white/12 shrink-0 flex items-center justify-center overflow-hidden bg-[#0a0a0f]"
                      style={opt.id !== 'none' ? { background: opt.background } : undefined}
                    >
                      {opt.id === 'none' && <Ban className="h-4 w-4 text-white/45" />}
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="text-sm font-semibold text-white">{opt.label}</div>
                      <div className="text-xs text-white/50">{opt.description}</div>
                    </div>
                    {active && <Check className="h-4 w-4 text-[#a78bfa] shrink-0" />}
                  </button>
                );
              })}
            </>
          )}

          {mode === 'server-tag' && (
            <>
              <button
                type="button"
                onClick={() => {
                  onSelectServerTag?.(null);
                  onClose();
                }}
                className={`w-full rounded-2xl border px-3.5 py-3 flex items-center gap-3 text-left cursor-pointer ${
                  !selectedServerTag
                    ? 'bg-[#7C5CFF]/15 border-[#7C5CFF]'
                    : 'bg-[#0b0b0f] border-white/[0.08] hover:bg-white/[0.03]'
                }`}
              >
                <div className="h-10 w-10 rounded-xl border border-white/12 flex items-center justify-center shrink-0">
                  <Ban className="h-4 w-4 text-white/45" />
                </div>
                <div className="flex-1">
                  <div className="text-sm font-semibold text-white">None</div>
                  <div className="text-xs text-white/50">Hide server tag on your profile</div>
                </div>
                {!selectedServerTag && <Check className="h-4 w-4 text-[#a78bfa]" />}
              </button>

              {serverTagOptions.map((tag) => {
                const active = selectedServerTag?.serverId === tag.serverId;
                return (
                  <button
                    key={tag.serverId}
                    type="button"
                    onClick={() => {
                      onSelectServerTag?.(tag);
                      onClose();
                    }}
                    className={`w-full rounded-2xl border px-3.5 py-3 flex items-center gap-3 text-left cursor-pointer ${
                      active
                        ? 'bg-[#7C5CFF]/15 border-[#7C5CFF]'
                        : 'bg-[#0b0b0f] border-white/[0.08] hover:bg-white/[0.03]'
                    }`}
                  >
                    <div
                      className="h-10 w-10 rounded-xl flex items-center justify-center text-white font-bold text-xs shrink-0"
                      style={{ backgroundColor: tag.color }}
                    >
                      /{tag.slug.slice(0, 1)}
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="text-sm font-semibold text-white truncate">/{tag.slug}</div>
                    </div>
                    <ServerTagChip tag={tag} />
                    {active && <Check className="h-4 w-4 text-[#a78bfa] shrink-0" />}
                  </button>
                );
              })}
            </>
          )}
        </div>
      </div>
    </div>
  );
}
