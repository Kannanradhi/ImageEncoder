import {
  Columns2,
  Columns3,
  Download,
  Expand,
  Maximize2,
  SlidersHorizontal,
  X,
  ZoomIn,
  ZoomOut,
} from 'lucide-react';
import { useRef, useState } from 'react';
import type { ImageAsset } from '../types/studio';
import { downloadDataUrl } from '../utils/imageUtils';

interface ComparisonWorkspaceProps {
  originalImage: ImageAsset | null;
  degradedImage: ImageAsset | null;
  restoredImage: ImageAsset | null;
  onGoToRestore: () => void;
  onNotify: (type: 'success' | 'error' | 'info', title: string, description?: string) => void;
}

type CompareMode = 'slider' | 'side-by-side' | 'three-way';
type SliderPair = 'degraded-restored' | 'original-degraded' | 'original-restored';

export function ComparisonWorkspace({
  originalImage,
  degradedImage,
  restoredImage,
  onGoToRestore,
  onNotify,
}: ComparisonWorkspaceProps) {
  const [mode, setMode] = useState<CompareMode>('slider');
  const [pair, setPair] = useState<SliderPair>('degraded-restored');
  const [sliderPos, setSliderPos] = useState(50);
  const [zoom, setZoom] = useState(1);
  const [fullscreenOpen, setFullscreenOpen] = useState(false);
  const sliderContainerRef = useRef<HTMLDivElement | null>(null);
  const draggingSliderRef = useRef(false);

  const handleDownload = (asset: ImageAsset | null, suffix: string) => {
    if (!asset) return;
    const baseName = (originalImage?.name || 'image').replace(/\.[^.]+$/, '');
    downloadDataUrl(asset.dataUrl, `${baseName}_${suffix}.png`);
    onNotify('success', 'Image downloaded successfully', `${baseName}_${suffix}.png`);
  };

  if (!originalImage) {
    return (
      <div className="flex h-full flex-col items-center justify-center p-8 text-center">
        <div className="max-w-md rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0d1322] p-8 shadow-xl">
          <Columns2 className="mx-auto h-10 w-10 text-blue-500" />
          <h2 className="mt-4 text-lg font-semibold text-slate-900 dark:text-slate-100">
            No Images to Compare Yet
          </h2>
          <p className="mt-2 text-xs text-slate-500 dark:text-slate-400 leading-relaxed">
            Upload an image, apply blur or noise degradation, and run AI restoration in
            the Image Restoration workspace to compare results side-by-side.
          </p>
          <button
            type="button"
            onClick={onGoToRestore}
            className="mt-5 rounded-xl bg-blue-600 px-4 py-2 text-xs font-semibold text-white hover:bg-blue-500 transition-colors"
          >
            Go to Image Restoration
          </button>
        </div>
      </div>
    );
  }

  const getPairAssets = (): {
    left: ImageAsset;
    leftLabel: string;
    right: ImageAsset;
    rightLabel: string;
  } => {
    if (pair === 'original-degraded') {
      return {
        left: originalImage,
        leftLabel: 'Original',
        right: degradedImage || originalImage,
        rightLabel: degradedImage ? 'Degraded' : 'Original (No Degradation)',
      };
    }
    if (pair === 'original-restored') {
      return {
        left: originalImage,
        leftLabel: 'Original',
        right: restoredImage || degradedImage || originalImage,
        rightLabel: restoredImage ? 'AI Restored' : 'Pending Restoration',
      };
    }
    return {
      left: degradedImage || originalImage,
      leftLabel: degradedImage ? 'Degraded' : 'Original',
      right: restoredImage || originalImage,
      rightLabel: restoredImage ? 'AI Restored' : 'Original',
    };
  };

  const { left, leftLabel, right, rightLabel } = getPairAssets();

  const updateSliderFromClientX = (clientX: number) => {
    const el = sliderContainerRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const pct = ((clientX - rect.left) / rect.width) * 100;
    setSliderPos(Math.min(100, Math.max(0, pct)));
  };

  const renderSliderView = (isModal = false) => (
    <div
      ref={isModal ? undefined : sliderContainerRef}
      onMouseDown={(e) => {
        draggingSliderRef.current = true;
        if (!isModal) updateSliderFromClientX(e.clientX);
      }}
      onMouseMove={(e) => {
        if (draggingSliderRef.current && !isModal) {
          updateSliderFromClientX(e.clientX);
        }
      }}
      onMouseUp={() => {
        draggingSliderRef.current = false;
      }}
      onMouseLeave={() => {
        draggingSliderRef.current = false;
      }}
      onTouchStart={(e) => {
        if (!isModal && e.touches[0]) updateSliderFromClientX(e.touches[0].clientX);
      }}
      onTouchMove={(e) => {
        if (!isModal && e.touches[0]) updateSliderFromClientX(e.touches[0].clientX);
      }}
      className="relative select-none overflow-hidden rounded-2xl border border-slate-300 dark:border-slate-700/80 shadow-2xl cursor-ew-resize"
      style={{
        transform: isModal ? undefined : `scale(${zoom})`,
        transformOrigin: 'center center',
      }}
    >
      {/* Base (Right) Image */}
      <img
        src={right.dataUrl}
        alt={rightLabel}
        draggable={false}
        className={`block ${isModal ? 'max-h-[82vh]' : 'max-h-[64vh]'} max-w-full object-contain`}
      />

      {/* Clipped (Left) Image */}
      <div
        className="absolute inset-0 overflow-hidden"
        style={{ clipPath: `inset(0 ${100 - sliderPos}% 0 0)` }}
      >
        <img
          src={left.dataUrl}
          alt={leftLabel}
          draggable={false}
          className="h-full w-full object-contain"
        />
      </div>

      {/* Divider Line & Handle */}
      <div
        className="absolute top-0 bottom-0 w-0.5 bg-white shadow-[0_0_8px_rgba(0,0,0,0.6)]"
        style={{ left: `${sliderPos}%` }}
      >
        <div className="absolute top-1/2 -translate-x-1/2 -translate-y-1/2 flex h-8 w-8 items-center justify-center rounded-full border-2 border-white bg-blue-600 text-white shadow-lg">
          <SlidersHorizontal className="h-3.5 w-3.5" />
        </div>
      </div>

      {/* Corner Badges */}
      <span className="absolute top-3 left-3 rounded-lg bg-slate-950/75 px-2.5 py-1 text-[11px] font-semibold text-white backdrop-blur-xs">
        {leftLabel}
      </span>
      <span className="absolute top-3 right-3 rounded-lg bg-blue-600/85 px-2.5 py-1 text-[11px] font-semibold text-white backdrop-blur-xs">
        {rightLabel}
      </span>
    </div>
  );

  return (
    <div className="flex h-full flex-col overflow-hidden bg-slate-50 dark:bg-[#070b14]">
      {/* Top Toolbar */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 dark:border-slate-800/80 bg-white/85 dark:bg-[#0a0f1d]/90 px-4 py-2.5">
        <div className="flex flex-wrap items-center gap-2">
          {/* Mode Switcher */}
          <div className="flex items-center gap-1 rounded-xl bg-slate-100 dark:bg-[#131b2e] p-1">
            <button
              type="button"
              onClick={() => setMode('slider')}
              className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-medium transition-colors ${
                mode === 'slider'
                  ? 'bg-blue-600 text-white'
                  : 'text-slate-600 dark:text-slate-300 hover:bg-white/60 dark:hover:bg-slate-800'
              }`}
            >
              <SlidersHorizontal className="h-3.5 w-3.5" />
              Slider
            </button>
            <button
              type="button"
              onClick={() => setMode('side-by-side')}
              className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-medium transition-colors ${
                mode === 'side-by-side'
                  ? 'bg-blue-600 text-white'
                  : 'text-slate-600 dark:text-slate-300 hover:bg-white/60 dark:hover:bg-slate-800'
              }`}
            >
              <Columns2 className="h-3.5 w-3.5" />
              Side-by-Side
            </button>
            <button
              type="button"
              onClick={() => setMode('three-way')}
              className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-medium transition-colors ${
                mode === 'three-way'
                  ? 'bg-blue-600 text-white'
                  : 'text-slate-600 dark:text-slate-300 hover:bg-white/60 dark:hover:bg-slate-800'
              }`}
            >
              <Columns3 className="h-3.5 w-3.5" />
              3-Image
            </button>
          </div>

          {mode !== 'three-way' && (
            <select
              value={pair}
              onChange={(e) => setPair(e.target.value as SliderPair)}
              className="rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#111829] px-3 py-1.5 text-xs font-medium text-slate-700 dark:text-slate-200 focus:outline-none"
            >
              <option value="degraded-restored">Degraded vs AI Restored</option>
              <option value="original-degraded">Original vs Degraded</option>
              <option value="original-restored">Original vs AI Restored</option>
            </select>
          )}
        </div>

        {/* Zoom & Fullscreen */}
        <div className="flex items-center gap-1.5">
          <div className="flex items-center rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111829] p-0.5">
            <button
              type="button"
              onClick={() => setZoom((z) => Math.max(0.5, +(z - 0.25).toFixed(2)))}
              title="Zoom Out"
              className="rounded-lg p-1.5 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800"
            >
              <ZoomOut className="h-3.5 w-3.5" />
            </button>
            <span className="px-2 text-xs font-mono text-slate-600 dark:text-slate-300">
              {Math.round(zoom * 100)}%
            </span>
            <button
              type="button"
              onClick={() => setZoom((z) => Math.min(3, +(z + 0.25).toFixed(2)))}
              title="Zoom In"
              className="rounded-lg p-1.5 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800"
            >
              <ZoomIn className="h-3.5 w-3.5" />
            </button>
            <button
              type="button"
              onClick={() => setZoom(1)}
              title="Reset Zoom"
              className="rounded-lg p-1.5 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800"
            >
              <Maximize2 className="h-3.5 w-3.5" />
            </button>
          </div>

          {mode === 'slider' && (
            <button
              type="button"
              onClick={() => setFullscreenOpen(true)}
              className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#111829] px-3 py-1.5 text-xs font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800"
            >
              <Expand className="h-3.5 w-3.5" />
              Full Screen
            </button>
          )}
        </div>
      </div>

      {/* Main Comparison Canvas */}
      <div className="flex-1 overflow-auto flex items-center justify-center p-4 sm:p-8 studio-checkerboard">
        {mode === 'slider' && renderSliderView(false)}

        {mode === 'side-by-side' && (
          <div
            className="grid grid-cols-1 md:grid-cols-2 gap-6 w-full max-w-5xl"
            style={{ transform: `scale(${zoom})`, transformOrigin: 'top center' }}
          >
            {[
              { asset: left, label: leftLabel, suffix: leftLabel.toLowerCase().replace(/\s+/g, '_') },
              { asset: right, label: rightLabel, suffix: rightLabel.toLowerCase().replace(/\s+/g, '_') },
            ].map((item, idx) => (
              <div
                key={idx}
                className="flex flex-col rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0d1322] p-3 shadow-xl"
              >
                <div className="mb-2 flex items-center justify-between px-1">
                  <span className="text-xs font-semibold text-slate-800 dark:text-slate-200">
                    {item.label}
                  </span>
                  <span className="text-[11px] font-mono text-slate-400">
                    {item.asset.width}×{item.asset.height}
                  </span>
                </div>
                <img
                  src={item.asset.dataUrl}
                  alt={item.label}
                  className="max-h-[56vh] w-full rounded-xl object-contain bg-slate-950/30"
                />
                <button
                  type="button"
                  onClick={() => handleDownload(item.asset, item.suffix)}
                  className="mt-3 inline-flex items-center justify-center gap-1.5 rounded-xl border border-slate-200 dark:border-slate-700 py-1.5 text-xs font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800"
                >
                  <Download className="h-3.5 w-3.5" />
                  Download {item.label}
                </button>
              </div>
            ))}
          </div>
        )}

        {mode === 'three-way' && (
          <div
            className="grid grid-cols-1 md:grid-cols-3 gap-4 w-full max-w-6xl"
            style={{ transform: `scale(${zoom})`, transformOrigin: 'top center' }}
          >
            {(
              [
                { asset: originalImage, label: 'Original Image', suffix: 'original' },
                { asset: degradedImage, label: 'Blurred / Noisy', suffix: 'degraded' },
                { asset: restoredImage, label: 'AI Restored', suffix: 'restored' },
              ] as const
            ).map((col) => (
              <div
                key={col.label}
                className="flex flex-col rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0d1322] p-3 shadow-xl"
              >
                <div className="mb-2 flex items-center justify-between px-1">
                  <span className="text-xs font-semibold text-slate-800 dark:text-slate-200">
                    {col.label}
                  </span>
                  {col.asset && (
                    <span className="text-[11px] font-mono text-slate-400">
                      {col.asset.width}×{col.asset.height}
                    </span>
                  )}
                </div>
                {col.asset ? (
                  <>
                    <img
                      src={col.asset.dataUrl}
                      alt={col.label}
                      className="h-64 w-full rounded-xl object-contain bg-slate-950/30"
                    />
                    <button
                      type="button"
                      onClick={() => handleDownload(col.asset, col.suffix)}
                      className="mt-3 inline-flex items-center justify-center gap-1.5 rounded-xl border border-slate-200 dark:border-slate-700 py-1.5 text-xs font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800"
                    >
                      <Download className="h-3.5 w-3.5" />
                      Download
                    </button>
                  </>
                ) : (
                  <div className="flex h-64 items-center justify-center rounded-xl border border-dashed border-slate-300 dark:border-slate-700 text-xs text-slate-400">
                    Not generated yet
                  </div>
                )}
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Fullscreen Modal */}
      {fullscreenOpen && (
        <div className="fixed inset-0 z-50 flex flex-col items-center justify-center bg-black/90 p-6">
          <button
            type="button"
            onClick={() => setFullscreenOpen(false)}
            className="absolute top-4 right-4 rounded-xl bg-slate-800 p-2 text-white hover:bg-slate-700"
            aria-label="Exit full screen"
          >
            <X className="h-5 w-5" />
          </button>
          {renderSliderView(true)}
        </div>
      )}
    </div>
  );
}
