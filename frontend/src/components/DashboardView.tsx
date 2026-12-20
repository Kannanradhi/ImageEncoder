import {
  ArrowRight,
  Columns2,
  Cpu,
  PenTool,
  Sparkles,
  Wand2,
} from 'lucide-react';
import type { ImageAsset, ModelInfo, NavSection } from '../types/studio';
import { formatBytes } from '../utils/imageUtils';
import { UploadDropzone } from './UploadDropzone';

interface DashboardViewProps {
  originalImage: ImageAsset | null;
  degradedImage: ImageAsset | null;
  restoredImage: ImageAsset | null;
  modelInfo: ModelInfo | null;
  backendOnline: boolean | null;
  onNavigate: (section: NavSection) => void;
  onFileSelected: (file: File) => void;
  onValidationError: (msg: string) => void;
}

export function DashboardView({
  originalImage,
  degradedImage,
  restoredImage,
  modelInfo,
  backendOnline,
  onNavigate,
  onFileSelected,
  onValidationError,
}: DashboardViewProps) {
  return (
    <div className="h-full overflow-y-auto p-6 lg:p-8">
      <div className="mx-auto max-w-6xl space-y-8">
        {/* Hero Header */}
        <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4 rounded-2xl border border-slate-200 dark:border-slate-800/90 bg-white dark:bg-[#0d1322] p-6 shadow-xl">
          <div className="space-y-1.5">
            <div className="inline-flex items-center gap-2 rounded-full bg-blue-500/10 px-3 py-1 text-xs font-medium text-blue-500">
              <Sparkles className="h-3.5 w-3.5" />
              Deep Learning Creative Studio
            </div>
            <h1 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-white">
              ImageRestore AI
            </h1>
            <p className="text-sm text-slate-600 dark:text-slate-400 max-w-2xl">
              Simulate blur and Gaussian noise, restore degraded RGB images with your
              trained Convolutional Autoencoder, annotate in Sketch Studio, and compare
              outputs side-by-side.
            </p>
          </div>

          <div className="flex flex-wrap gap-2.5">
            <button
              type="button"
              onClick={() => onNavigate('restoration')}
              className="inline-flex items-center gap-2 rounded-xl bg-blue-600 px-4 py-2.5 text-xs font-semibold text-white shadow-lg shadow-blue-600/25 hover:bg-blue-500 transition-colors"
            >
              <Wand2 className="h-4 w-4" />
              Open Restoration
            </button>
            <button
              type="button"
              onClick={() => onNavigate('sketch')}
              className="inline-flex items-center gap-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#131b2e] px-4 py-2.5 text-xs font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
            >
              <PenTool className="h-4 w-4 text-violet-400" />
              Sketch Studio
            </button>
          </div>
        </div>

        {/* Quick Upload or Active Session */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <div className="lg:col-span-2">
            {!originalImage ? (
              <UploadDropzone
                onFileSelected={(file) => {
                  onFileSelected(file);
                  onNavigate('restoration');
                }}
                onValidationError={onValidationError}
              />
            ) : (
              <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0d1322] p-5 space-y-4">
                <div className="flex items-center justify-between">
                  <h2 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                    Active Workspace Image
                  </h2>
                  <span className="text-xs font-mono text-slate-400">
                    {originalImage.width}×{originalImage.height} ·{' '}
                    {formatBytes(originalImage.sizeBytes)}
                  </span>
                </div>
                <div className="grid grid-cols-3 gap-3">
                  {[
                    { label: 'Original', asset: originalImage },
                    { label: 'Degraded', asset: degradedImage },
                    { label: 'AI Restored', asset: restoredImage },
                  ].map((item) => (
                    <div
                      key={item.label}
                      className="rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-[#131b2e] p-2.5"
                    >
                      <span className="block text-[11px] font-medium text-slate-500 dark:text-slate-400 mb-2">
                        {item.label}
                      </span>
                      {item.asset ? (
                        <img
                          src={item.asset.dataUrl}
                          alt={item.label}
                          className="h-28 w-full rounded-lg object-cover"
                        />
                      ) : (
                        <div className="flex h-28 items-center justify-center rounded-lg border border-dashed border-slate-300 dark:border-slate-700 text-[11px] text-slate-400">
                          Pending
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>

          {/* System & Model Summary */}
          <div className="space-y-4">
            <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0d1322] p-5 space-y-3">
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold uppercase tracking-wider text-slate-400">
                  Inference Engine
                </span>
                <span
                  className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-[11px] font-medium ${
                    backendOnline
                      ? 'bg-emerald-500/10 text-emerald-500'
                      : 'bg-rose-500/10 text-rose-500'
                  }`}
                >
                  {backendOnline ? 'Online' : 'Offline'}
                </span>
              </div>
              <div className="flex items-center gap-3">
                <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-violet-500/15 text-violet-400">
                  <Cpu className="h-5 w-5" />
                </div>
                <div>
                  <p className="text-sm font-semibold text-slate-900 dark:text-white">
                    {modelInfo?.model_file || 'denoise.h5'}
                  </p>
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    {modelInfo
                      ? `${modelInfo.color_mode} · ${modelInfo.total_params.toLocaleString()} params`
                      : 'Convolutional Autoencoder'}
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => onNavigate('model')}
                className="inline-flex items-center gap-1 text-xs font-medium text-blue-500 hover:text-blue-400"
              >
                Inspect architecture <ArrowRight className="h-3.5 w-3.5" />
              </button>
            </div>

            <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0d1322] p-5 space-y-2">
              <div className="flex items-center gap-2">
                <Columns2 className="h-4 w-4 text-blue-500" />
                <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                  Compare Results
                </h3>
              </div>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Use the interactive before/after slider or 3-way grid to inspect denoising
                quality.
              </p>
              <button
                type="button"
                onClick={() => onNavigate('comparison')}
                className="inline-flex items-center gap-1 text-xs font-medium text-blue-500 hover:text-blue-400"
              >
                Open Comparison <ArrowRight className="h-3.5 w-3.5" />
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
