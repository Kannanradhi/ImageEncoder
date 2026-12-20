import {
  Download,
  Loader2,
  Maximize2,
  Minus,
  Plus,
  RotateCcw,
  Sliders,
  Sparkles,
  Trash2,
  Wand2,
  ZoomIn,
  ZoomOut,
} from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import type {
  ActiveCanvasTab,
  AdjustmentSettings,
  DegradationSettings,
  ImageAsset,
} from '../types/studio';
import {
  downloadDataUrl,
  formatBytes,
  hasActiveAdjustments,
  renderAdjustedImage,
} from '../utils/imageUtils';
import { UploadDropzone } from './UploadDropzone';

interface RestorationWorkspaceProps {
  originalImage: ImageAsset | null;
  degradedImage: ImageAsset | null;
  restoredImage: ImageAsset | null;
  activeTab: ActiveCanvasTab;
  onChangeTab: (tab: ActiveCanvasTab) => void;
  degradation: DegradationSettings;
  onChangeDegradation: (next: DegradationSettings) => void;
  adjustments: AdjustmentSettings;
  onChangeAdjustments: (next: AdjustmentSettings) => void;
  onResetAdjustments: () => void;
  liveDegradePreview: boolean;
  onToggleLiveDegrade: (val: boolean) => void;
  onFileSelected: (file: File) => void;
  onValidationError: (msg: string) => void;
  onRemoveImage: () => void;
  onApplyDegradation: (settings?: DegradationSettings) => Promise<void>;
  onResetDegradation: () => void;
  onRunRestoration: () => Promise<void>;
  isDegrading: boolean;
  isRestoring: boolean;
  lastInferenceMs: number | null;
  onNotify: (type: 'success' | 'error' | 'info', title: string, description?: string) => void;
}

export function RestorationWorkspace({
  originalImage,
  degradedImage,
  restoredImage,
  activeTab,
  onChangeTab,
  degradation,
  onChangeDegradation,
  adjustments,
  onChangeAdjustments,
  onResetAdjustments,
  liveDegradePreview,
  onToggleLiveDegrade,
  onFileSelected,
  onValidationError,
  onRemoveImage,
  onApplyDegradation,
  onResetDegradation,
  onRunRestoration,
  isDegrading,
  isRestoring,
  lastInferenceMs,
  onNotify,
}: RestorationWorkspaceProps) {
  const [zoom, setZoom] = useState(1);
  const [pan, setPan] = useState({ x: 0, y: 0 });
  const [isPanning, setIsPanning] = useState(false);
  const panStartRef = useRef({ x: 0, y: 0 });

  useEffect(() => {
    setZoom(1);
    setPan({ x: 0, y: 0 });
  }, [originalImage?.dataUrl]);

  const displayedAsset =
    activeTab === 'restored' && restoredImage
      ? restoredImage
      : activeTab === 'degraded' && degradedImage
        ? degradedImage
        : originalImage;

  const isAdjusted = hasActiveAdjustments(adjustments);

  const stepDegradation = (key: 'blur' | 'noise', delta: number) => {
    const nextVal = Math.min(100, Math.max(0, degradation[key] + delta));
    onChangeDegradation({ ...degradation, [key]: nextVal });
  };

  const handleDownload = async (asset: ImageAsset | null, suffix: string, withAdjustments = false) => {
    if (!asset) return;
    try {
      const baseName = (originalImage?.name || 'image').replace(/\.[^.]+$/, '');
      const url = withAdjustments
        ? await renderAdjustedImage(asset.dataUrl, adjustments)
        : asset.dataUrl;
      downloadDataUrl(url, `${baseName}_${suffix}.png`);
      onNotify('success', 'Image downloaded successfully', `${baseName}_${suffix}.png`);
    } catch (err) {
      onNotify(
        'error',
        'Download failed',
        err instanceof Error ? err.message : 'Unable to export image'
      );
    }
  };

  return (
    <div className="flex h-full flex-col lg:flex-row overflow-hidden">
      {/* Center Canvas Workspace */}
      <div className="flex flex-1 flex-col min-w-0 overflow-hidden bg-slate-50 dark:bg-[#070b14]">
        {/* Canvas Top Bar */}
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-200 dark:border-slate-800/80 bg-white/80 dark:bg-[#0a0f1d]/90 px-4 py-2.5 backdrop-blur-md">
          {/* View Tabs */}
          <div className="flex items-center gap-1 rounded-xl bg-slate-100 dark:bg-[#131b2e] p-1">
            {(
              [
                { id: 'original', label: 'Original', enabled: !!originalImage },
                { id: 'degraded', label: 'Degraded', enabled: !!degradedImage },
                { id: 'restored', label: 'AI Restored', enabled: !!restoredImage },
              ] as const
            ).map((tab) => (
              <button
                key={tab.id}
                type="button"
                disabled={!tab.enabled}
                onClick={() => onChangeTab(tab.id)}
                className={`rounded-lg px-3 py-1.5 text-xs font-medium transition-all ${
                  activeTab === tab.id
                    ? 'bg-blue-600 text-white shadow-sm'
                    : tab.enabled
                      ? 'text-slate-600 dark:text-slate-300 hover:bg-white/60 dark:hover:bg-slate-800'
                      : 'text-slate-400 dark:text-slate-600 cursor-not-allowed'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>

          {/* Zoom & Pan Controls */}
          <div className="flex items-center gap-1.5">
            {originalImage && (
              <span className="hidden sm:inline-flex items-center gap-1.5 rounded-lg bg-slate-100 dark:bg-[#131b2e] px-2.5 py-1 text-[11px] font-mono text-slate-600 dark:text-slate-300">
                {originalImage.width}×{originalImage.height}px · {formatBytes(originalImage.sizeBytes)}
              </span>
            )}
            <div className="flex items-center rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111829] p-0.5">
              <button
                type="button"
                onClick={() => setZoom((z) => Math.max(0.25, +(z - 0.25).toFixed(2)))}
                disabled={!displayedAsset}
                title="Zoom Out"
                className="rounded-lg p-1.5 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 disabled:opacity-40"
              >
                <ZoomOut className="h-3.5 w-3.5" />
              </button>
              <span className="px-2 text-xs font-mono text-slate-600 dark:text-slate-300 min-w-[3.2rem] text-center">
                {Math.round(zoom * 100)}%
              </span>
              <button
                type="button"
                onClick={() => setZoom((z) => Math.min(4, +(z + 0.25).toFixed(2)))}
                disabled={!displayedAsset}
                title="Zoom In"
                className="rounded-lg p-1.5 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 disabled:opacity-40"
              >
                <ZoomIn className="h-3.5 w-3.5" />
              </button>
              <button
                type="button"
                onClick={() => {
                  setZoom(1);
                  setPan({ x: 0, y: 0 });
                }}
                disabled={!displayedAsset}
                title="Reset View"
                className="rounded-lg p-1.5 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 disabled:opacity-40"
              >
                <Maximize2 className="h-3.5 w-3.5" />
              </button>
            </div>

            {originalImage && (
              <button
                type="button"
                onClick={onRemoveImage}
                title="Remove Image"
                className="inline-flex items-center gap-1 rounded-xl border border-rose-500/30 bg-rose-500/10 px-2.5 py-1.5 text-xs font-medium text-rose-500 hover:bg-rose-500/20 transition-colors"
              >
                <Trash2 className="h-3.5 w-3.5" />
                <span className="hidden sm:inline">Clear</span>
              </button>
            )}
          </div>
        </div>

        {/* Main Canvas Area */}
        <div
          className={`relative flex-1 overflow-hidden flex items-center justify-center p-4 sm:p-8 studio-checkerboard ${
            displayedAsset ? (isPanning ? 'cursor-grabbing' : 'cursor-grab') : ''
          }`}
          onMouseDown={(e) => {
            if (!displayedAsset) return;
            setIsPanning(true);
            panStartRef.current = { x: e.clientX - pan.x, y: e.clientY - pan.y };
          }}
          onMouseMove={(e) => {
            if (!isPanning) return;
            setPan({
              x: e.clientX - panStartRef.current.x,
              y: e.clientY - panStartRef.current.y,
            });
          }}
          onMouseUp={() => setIsPanning(false)}
          onMouseLeave={() => setIsPanning(false)}
        >
          {!displayedAsset ? (
            <div className="w-full max-w-xl">
              <UploadDropzone
                onFileSelected={onFileSelected}
                onValidationError={onValidationError}
              />
            </div>
          ) : (
            <div
              className="relative select-none transition-transform duration-75"
              style={{
                transform: `translate(${pan.x}px, ${pan.y}px) scale(${zoom})`,
              }}
            >
              <img
                src={displayedAsset.dataUrl}
                alt={`${activeTab} preview`}
                draggable={false}
                className="max-h-[70vh] max-w-full rounded-xl object-contain shadow-2xl ring-1 ring-white/10"
                style={{
                  filter: `brightness(${adjustments.brightness}%) contrast(${adjustments.contrast}%) saturate(${adjustments.saturation}%)`,
                }}
              />
              {isAdjusted && (
                <span className="absolute top-3 left-3 rounded-full bg-violet-600/90 px-2.5 py-0.5 text-[10px] font-semibold text-white shadow">
                  Adjustments Active
                </span>
              )}
            </div>
          )}

          {/* Loading Overlay */}
          {(isDegrading || isRestoring) && (
            <div className="absolute inset-0 z-20 flex flex-col items-center justify-center bg-slate-950/60 backdrop-blur-xs">
              <div className="flex flex-col items-center rounded-2xl border border-slate-700/70 bg-[#0d1322]/95 px-6 py-5 shadow-2xl">
                <Loader2 className="h-7 w-7 animate-spin text-blue-400" />
                <p className="mt-3 text-sm font-semibold text-white">
                  {isRestoring ? 'Running Neural Autoencoder...' : 'Applying Image Degradation...'}
                </p>
                <p className="mt-1 text-xs text-slate-400">
                  {isRestoring
                    ? 'Preprocessing to 32×32 RGB & running denoise.h5 inference'
                    : 'Computing Gaussian blur & noise on backend'}
                </p>
              </div>
            </div>
          )}
        </div>

        {/* Bottom Status Strip */}
        {originalImage && (
          <div className="flex flex-wrap items-center justify-between gap-2 border-t border-slate-200 dark:border-slate-800/80 bg-white/80 dark:bg-[#0a0f1d]/90 px-4 py-2 text-xs text-slate-500 dark:text-slate-400">
            <div className="flex items-center gap-3">
              <span className="font-medium text-slate-700 dark:text-slate-300 truncate max-w-[200px]">
                {originalImage.name}
              </span>
              <span>
                Blur: <strong className="font-mono text-blue-500">{degradation.blur}%</strong>
              </span>
              <span>
                Noise: <strong className="font-mono text-violet-400">{degradation.noise}%</strong>
              </span>
            </div>
            {lastInferenceMs !== null && (
              <span className="font-mono text-[11px] text-emerald-500">
                Inference: {lastInferenceMs} ms
              </span>
            )}
          </div>
        )}
      </div>

      {/* Right Control Panel */}
      <aside className="w-full lg:w-80 xl:w-88 shrink-0 border-t lg:border-t-0 lg:border-l border-slate-200 dark:border-slate-800/80 bg-white dark:bg-[#0a0f1d] overflow-y-auto p-4 space-y-5">
        {/* Degradation Section */}
        <section className="rounded-2xl border border-slate-200 dark:border-slate-800/90 bg-slate-50/70 dark:bg-[#0f1628] p-4 space-y-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Sliders className="h-4 w-4 text-blue-500" />
              <h2 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                Degradation Controls
              </h2>
            </div>
            <label className="flex items-center gap-1.5 text-[11px] text-slate-500 dark:text-slate-400 cursor-pointer">
              <input
                type="checkbox"
                checked={liveDegradePreview}
                onChange={(e) => onToggleLiveDegrade(e.target.checked)}
                className="rounded border-slate-600 accent-blue-600"
              />
              Live
            </label>
          </div>

          {/* Blur Control */}
          <div className="space-y-2">
            <div className="flex items-center justify-between text-xs">
              <span className="font-medium text-slate-700 dark:text-slate-300">
                Blur Intensity
              </span>
              <div className="flex items-center gap-1.5">
                <span className="font-mono text-blue-500 font-semibold">
                  {degradation.blur}%
                </span>
                <button
                  type="button"
                  onClick={() => onChangeDegradation({ ...degradation, blur: 0 })}
                  disabled={!originalImage || degradation.blur === 0}
                  className="rounded px-1.5 py-0.5 text-[10px] text-slate-400 hover:bg-slate-200 dark:hover:bg-slate-800 disabled:opacity-40"
                >
                  Reset
                </button>
              </div>
            </div>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => stepDegradation('blur', -5)}
                disabled={!originalImage || degradation.blur <= 0}
                className="rounded-lg border border-slate-200 dark:border-slate-700 p-1 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 disabled:opacity-40"
                aria-label="Decrease blur"
              >
                <Minus className="h-3.5 w-3.5" />
              </button>
              <input
                type="range"
                min={0}
                max={100}
                step={1}
                value={degradation.blur}
                disabled={!originalImage}
                onChange={(e) =>
                  onChangeDegradation({ ...degradation, blur: Number(e.target.value) })
                }
                className="studio-slider flex-1 bg-slate-200 dark:bg-slate-700"
              />
              <button
                type="button"
                onClick={() => stepDegradation('blur', 5)}
                disabled={!originalImage || degradation.blur >= 100}
                className="rounded-lg border border-slate-200 dark:border-slate-700 p-1 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 disabled:opacity-40"
                aria-label="Increase blur"
              >
                <Plus className="h-3.5 w-3.5" />
              </button>
            </div>
          </div>

          {/* Noise Control */}
          <div className="space-y-2">
            <div className="flex items-center justify-between text-xs">
              <span className="font-medium text-slate-700 dark:text-slate-300">
                Noise Intensity
              </span>
              <div className="flex items-center gap-1.5">
                <span className="font-mono text-violet-400 font-semibold">
                  {degradation.noise}%
                </span>
                <button
                  type="button"
                  onClick={() => onChangeDegradation({ ...degradation, noise: 0 })}
                  disabled={!originalImage || degradation.noise === 0}
                  className="rounded px-1.5 py-0.5 text-[10px] text-slate-400 hover:bg-slate-200 dark:hover:bg-slate-800 disabled:opacity-40"
                >
                  Reset
                </button>
              </div>
            </div>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => stepDegradation('noise', -5)}
                disabled={!originalImage || degradation.noise <= 0}
                className="rounded-lg border border-slate-200 dark:border-slate-700 p-1 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 disabled:opacity-40"
                aria-label="Decrease noise"
              >
                <Minus className="h-3.5 w-3.5" />
              </button>
              <input
                type="range"
                min={0}
                max={100}
                step={1}
                value={degradation.noise}
                disabled={!originalImage}
                onChange={(e) =>
                  onChangeDegradation({ ...degradation, noise: Number(e.target.value) })
                }
                className="studio-slider flex-1 bg-slate-200 dark:bg-slate-700"
              />
              <button
                type="button"
                onClick={() => stepDegradation('noise', 5)}
                disabled={!originalImage || degradation.noise >= 100}
                className="rounded-lg border border-slate-200 dark:border-slate-700 p-1 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 disabled:opacity-40"
                aria-label="Increase noise"
              >
                <Plus className="h-3.5 w-3.5" />
              </button>
            </div>
          </div>

          <div className="flex gap-2 pt-1">
            <button
              type="button"
              disabled={!originalImage || isDegrading || isRestoring}
              onClick={() => onApplyDegradation()}
              className="flex-1 inline-flex items-center justify-center gap-1.5 rounded-xl bg-slate-800 dark:bg-slate-700 px-3 py-2 text-xs font-semibold text-white hover:bg-slate-700 dark:hover:bg-slate-600 disabled:opacity-40 transition-colors"
            >
              {isDegrading ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : null}
              Apply Degradation
            </button>
            <button
              type="button"
              disabled={!originalImage || isDegrading}
              onClick={onResetDegradation}
              title="Reset all degradation settings"
              className="inline-flex items-center justify-center rounded-xl border border-slate-200 dark:border-slate-700 px-2.5 py-2 text-xs font-medium text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 disabled:opacity-40"
            >
              <RotateCcw className="h-3.5 w-3.5" />
            </button>
          </div>
        </section>

        {/* AI Restoration Section */}
        <section className="rounded-2xl border border-blue-500/25 bg-gradient-to-b from-blue-600/10 to-violet-600/5 p-4 space-y-3">
          <div className="flex items-center gap-2">
            <Sparkles className="h-4 w-4 text-blue-400" />
            <h2 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
              AI Restoration
            </h2>
          </div>
          <p className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed">
            Runs your trained RGB Convolutional Autoencoder (<code className="text-blue-400">denoise.h5</code>) on the degraded image.
          </p>
          <button
            type="button"
            disabled={!originalImage || isRestoring || isDegrading}
            onClick={onRunRestoration}
            className="w-full inline-flex items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-blue-600 to-violet-600 px-4 py-2.5 text-xs font-semibold text-white shadow-lg shadow-blue-600/25 hover:from-blue-500 hover:to-violet-500 disabled:opacity-40 transition-all"
          >
            {isRestoring ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              <Wand2 className="h-4 w-4" />
            )}
            {isRestoring ? 'Restoring Image...' : 'Restore with AI'}
          </button>
        </section>

        {/* Image Adjustments Section */}
        <section className="rounded-2xl border border-slate-200 dark:border-slate-800/90 bg-slate-50/70 dark:bg-[#0f1628] p-4 space-y-3.5">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
              Image Adjustments
            </h2>
            <button
              type="button"
              disabled={!isAdjusted}
              onClick={onResetAdjustments}
              className="text-[11px] font-medium text-blue-500 hover:text-blue-400 disabled:opacity-40"
            >
              Reset
            </button>
          </div>

          {(
            [
              { key: 'brightness', label: 'Brightness', min: 50, max: 150, unit: '%' },
              { key: 'contrast', label: 'Contrast', min: 50, max: 150, unit: '%' },
              { key: 'saturation', label: 'Saturation', min: 0, max: 200, unit: '%' },
              { key: 'sharpness', label: 'Sharpness', min: 0, max: 100, unit: '%' },
            ] as const
          ).map((ctrl) => (
            <div key={ctrl.key} className="space-y-1">
              <div className="flex justify-between text-xs">
                <span className="text-slate-600 dark:text-slate-300">{ctrl.label}</span>
                <span className="font-mono text-slate-500 dark:text-slate-400">
                  {adjustments[ctrl.key]}
                  {ctrl.unit}
                </span>
              </div>
              <input
                type="range"
                min={ctrl.min}
                max={ctrl.max}
                value={adjustments[ctrl.key]}
                disabled={!originalImage}
                onChange={(e) =>
                  onChangeAdjustments({
                    ...adjustments,
                    [ctrl.key]: Number(e.target.value),
                  })
                }
                className="studio-slider w-full bg-slate-200 dark:bg-slate-700"
              />
            </div>
          ))}
        </section>

        {/* Export & Download */}
        <section className="rounded-2xl border border-slate-200 dark:border-slate-800/90 bg-slate-50/70 dark:bg-[#0f1628] p-4 space-y-2.5">
          <h2 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
            Export & Download
          </h2>
          <div className="grid grid-cols-2 gap-2">
            <button
              type="button"
              disabled={!degradedImage}
              onClick={() => handleDownload(degradedImage, 'degraded')}
              className="inline-flex items-center justify-center gap-1.5 rounded-xl border border-slate-200 dark:border-slate-700 px-3 py-2 text-xs font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 disabled:opacity-40"
            >
              <Download className="h-3.5 w-3.5" />
              Degraded
            </button>
            <button
              type="button"
              disabled={!restoredImage}
              onClick={() => handleDownload(restoredImage, 'restored')}
              className="inline-flex items-center justify-center gap-1.5 rounded-xl border border-slate-200 dark:border-slate-700 px-3 py-2 text-xs font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 disabled:opacity-40"
            >
              <Download className="h-3.5 w-3.5" />
              Restored
            </button>
          </div>
          {displayedAsset && isAdjusted && (
            <button
              type="button"
              onClick={() => handleDownload(displayedAsset, `${activeTab}_adjusted`, true)}
              className="w-full inline-flex items-center justify-center gap-1.5 rounded-xl bg-violet-600/20 border border-violet-500/30 px-3 py-2 text-xs font-semibold text-violet-400 hover:bg-violet-600/30 transition-colors"
            >
              <Download className="h-3.5 w-3.5" />
              Download Adjusted ({activeTab})
            </button>
          )}
        </section>
      </aside>
    </div>
  );
}
