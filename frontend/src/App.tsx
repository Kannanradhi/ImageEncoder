import { Menu, Sparkles } from 'lucide-react';
import { useCallback, useEffect, useRef, useState } from 'react';
import { ComparisonWorkspace } from './components/ComparisonWorkspace';
import { DashboardView } from './components/DashboardView';
import { ModelInfoView } from './components/ModelInfoView';
import { RestorationWorkspace } from './components/RestorationWorkspace';
import { SettingsView } from './components/SettingsView';
import { Sidebar } from './components/Sidebar';
import { SketchStudio } from './components/SketchStudio';
import { ToastContainer } from './components/ToastContainer';
import {
  checkHealth,
  degradeImageApi,
  fetchModelInfo,
  restoreImageApi,
} from './services/api';
import type {
  ActiveCanvasTab,
  AdjustmentSettings,
  DegradationSettings,
  ImageAsset,
  ModelInfo,
  NavSection,
  ThemeMode,
  ToastMessage,
  ToastType,
} from './types/studio';
import {
  DEFAULT_ADJUSTMENTS,
  dataUrlToBlob,
  readFileAsImageAsset,
} from './utils/imageUtils';

export function App() {
  const [activeSection, setActiveSection] = useState<NavSection>('restoration');
  const [theme, setTheme] = useState<ThemeMode>('dark');
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const [backendOnline, setBackendOnline] = useState<boolean | null>(null);
  const [modelInfo, setModelInfo] = useState<ModelInfo | null>(null);

  const [originalImage, setOriginalImage] = useState<ImageAsset | null>(null);
  const [degradedImage, setDegradedImage] = useState<ImageAsset | null>(null);
  const [restoredImage, setRestoredImage] = useState<ImageAsset | null>(null);
  const [activeTab, setActiveTab] = useState<ActiveCanvasTab>('original');

  const [degradation, setDegradation] = useState<DegradationSettings>({
    blur: 15,
    noise: 45,
  });
  const [liveDegradePreview, setLiveDegradePreview] = useState(true);
  const [adjustments, setAdjustments] = useState<AdjustmentSettings>(DEFAULT_ADJUSTMENTS);

  const [isDegrading, setIsDegrading] = useState(false);
  const [isRestoring, setIsRestoring] = useState(false);
  const [lastInferenceMs, setLastInferenceMs] = useState<number | null>(null);
  const [savedSketchUrl, setSavedSketchUrl] = useState<string | null>(null);
  const [toasts, setToasts] = useState<ToastMessage[]>([]);

  const debounceTimerRef = useRef<number | null>(null);

  const notify = useCallback(
    (type: ToastType, title: string, description?: string) => {
      const id = `${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;
      setToasts((prev) => [...prev.slice(-4), { id, type, title, description }]);
      window.setTimeout(() => {
        setToasts((prev) => prev.filter((t) => t.id !== id));
      }, 4200);
    },
    []
  );

  const dismissToast = useCallback((id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  // Sync dark/light class on <html>
  useEffect(() => {
    const root = document.documentElement;
    if (theme === 'dark') {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
  }, [theme]);

  const refreshBackendStatus = useCallback(async () => {
    try {
      const health = await checkHealth();
      setBackendOnline(health.model_loaded);
      const info = await fetchModelInfo();
      setModelInfo(info);
    } catch {
      setBackendOnline(false);
    }
  }, []);

  useEffect(() => {
    refreshBackendStatus();
  }, [refreshBackendStatus]);

  const handleApplyDegradation = useCallback(
    async (overrideSettings?: DegradationSettings, sourceAsset?: ImageAsset) => {
      const target = sourceAsset || originalImage;
      if (!target) return;
      const cfg = overrideSettings || degradation;

      setIsDegrading(true);
      try {
        const blob = await dataUrlToBlob(target.dataUrl);
        const res = await degradeImageApi(blob, cfg.blur, cfg.noise);
        setDegradedImage({
          dataUrl: res.image,
          width: res.width,
          height: res.height,
          name: `${target.name}_degraded`,
        });
        setActiveTab('degraded');
        if (!overrideSettings) {
          notify(
            'success',
            'Image degradation completed',
            `Blur: ${cfg.blur}% · Noise: ${cfg.noise}%`
          );
        }
      } catch (err) {
        notify(
          'error',
          'Backend connection failed',
          err instanceof Error ? err.message : 'Unable to apply degradation'
        );
      } finally {
        setIsDegrading(false);
      }
    },
    [originalImage, degradation, notify]
  );

  // Live preview debounce when blur/noise sliders move
  useEffect(() => {
    if (!liveDegradePreview || !originalImage) return;
    if (debounceTimerRef.current) {
      window.clearTimeout(debounceTimerRef.current);
    }
    debounceTimerRef.current = window.setTimeout(() => {
      handleApplyDegradation(degradation, originalImage);
    }, 320);

    return () => {
      if (debounceTimerRef.current) {
        window.clearTimeout(debounceTimerRef.current);
      }
    };
  }, [degradation.blur, degradation.noise, liveDegradePreview, originalImage]);

  const handleFileSelected = async (file: File) => {
    try {
      const asset = await readFileAsImageAsset(file);
      setOriginalImage(asset);
      setDegradedImage(null);
      setRestoredImage(null);
      setLastInferenceMs(null);
      setAdjustments(DEFAULT_ADJUSTMENTS);
      setActiveTab('original');
      notify(
        'success',
        'Image uploaded successfully',
        `${asset.name} (${asset.width}×${asset.height}px)`
      );
    } catch (err) {
      notify(
        'error',
        'Image upload failed',
        err instanceof Error ? err.message : 'Could not read image'
      );
    }
  };

  const handleRemoveImage = () => {
    setOriginalImage(null);
    setDegradedImage(null);
    setRestoredImage(null);
    setLastInferenceMs(null);
    setAdjustments(DEFAULT_ADJUSTMENTS);
    setActiveTab('original');
    notify('info', 'Workspace image cleared');
  };

  const handleResetDegradation = () => {
    const reset = { blur: 0, noise: 0 };
    setDegradation(reset);
    if (!liveDegradePreview && originalImage) {
      handleApplyDegradation(reset, originalImage);
    }
    notify('info', 'Degradation settings reset');
  };

  const handleRunRestoration = async () => {
    const inputAsset = degradedImage || originalImage;
    if (!inputAsset) return;

    setIsRestoring(true);
    notify('info', 'AI restoration started', 'Running denoise.h5 autoencoder...');
    try {
      const blob = await dataUrlToBlob(inputAsset.dataUrl);
      const res = await restoreImageApi(blob, true);
      setRestoredImage({
        dataUrl: res.image,
        width: res.width,
        height: res.height,
        name: `${originalImage?.name || 'image'}_restored`,
      });
      setLastInferenceMs(res.inference_time_ms);
      setActiveTab('restored');
      notify(
        'success',
        'AI restoration completed',
        `Restored in ${res.inference_time_ms} ms (${res.color_mode})`
      );
    } catch (err) {
      notify(
        'error',
        'Model inference failed',
        err instanceof Error ? err.message : 'Unable to restore image'
      );
    } finally {
      setIsRestoring(false);
    }
  };

  return (
    <div className="flex h-screen w-screen flex-col lg:flex-row overflow-hidden bg-[#f4f6fb] dark:bg-[#070b14] text-slate-900 dark:text-slate-100">
      {/* Mobile Header */}
      <header className="flex lg:hidden items-center justify-between border-b border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0a0f1d] px-4 py-2.5">
        <div className="flex items-center gap-2">
          <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-gradient-to-br from-blue-600 to-violet-600 text-white">
            <Sparkles className="h-4 w-4" />
          </div>
          <span className="text-sm font-bold">ImageRestore AI</span>
        </div>
        <button
          type="button"
          onClick={() => setMobileMenuOpen(true)}
          className="rounded-lg p-1.5 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800"
          aria-label="Open menu"
        >
          <Menu className="h-5 w-5" />
        </button>
      </header>

      {/* Left Sidebar Navigation */}
      <Sidebar
        activeSection={activeSection}
        onSelectSection={setActiveSection}
        theme={theme}
        onToggleTheme={() => setTheme((t) => (t === 'dark' ? 'light' : 'dark'))}
        backendOnline={backendOnline}
        mobileOpen={mobileMenuOpen}
        onCloseMobile={() => setMobileMenuOpen(false)}
      />

      {/* Main Content Area */}
      <main className="flex-1 min-w-0 min-h-0 overflow-hidden">
        {activeSection === 'dashboard' && (
          <DashboardView
            originalImage={originalImage}
            degradedImage={degradedImage}
            restoredImage={restoredImage}
            modelInfo={modelInfo}
            backendOnline={backendOnline}
            onNavigate={setActiveSection}
            onFileSelected={handleFileSelected}
            onValidationError={(msg) => notify('error', 'Unsupported image format', msg)}
          />
        )}

        {activeSection === 'restoration' && (
          <RestorationWorkspace
            originalImage={originalImage}
            degradedImage={degradedImage}
            restoredImage={restoredImage}
            activeTab={activeTab}
            onChangeTab={setActiveTab}
            degradation={degradation}
            onChangeDegradation={setDegradation}
            adjustments={adjustments}
            onChangeAdjustments={setAdjustments}
            onResetAdjustments={() => {
              setAdjustments(DEFAULT_ADJUSTMENTS);
              notify('info', 'Adjustments reset');
            }}
            liveDegradePreview={liveDegradePreview}
            onToggleLiveDegrade={setLiveDegradePreview}
            onFileSelected={handleFileSelected}
            onValidationError={(msg) => notify('error', 'Unsupported image format', msg)}
            onRemoveImage={handleRemoveImage}
            onApplyDegradation={() => handleApplyDegradation()}
            onResetDegradation={handleResetDegradation}
            onRunRestoration={handleRunRestoration}
            isDegrading={isDegrading}
            isRestoring={isRestoring}
            lastInferenceMs={lastInferenceMs}
            onNotify={notify}
          />
        )}

        {activeSection === 'sketch' && (
          <SketchStudio
            originalImage={originalImage}
            savedSketchUrl={savedSketchUrl}
            onSaveSketch={setSavedSketchUrl}
            onNotify={notify}
          />
        )}

        {activeSection === 'comparison' && (
          <ComparisonWorkspace
            originalImage={originalImage}
            degradedImage={degradedImage}
            restoredImage={restoredImage}
            onGoToRestore={() => setActiveSection('restoration')}
            onNotify={notify}
          />
        )}

        {activeSection === 'model' && (
          <ModelInfoView modelInfo={modelInfo} onRefresh={refreshBackendStatus} />
        )}

        {activeSection === 'settings' && (
          <SettingsView
            theme={theme}
            onToggleTheme={() => setTheme((t) => (t === 'dark' ? 'light' : 'dark'))}
            liveDegradePreview={liveDegradePreview}
            onToggleLiveDegrade={setLiveDegradePreview}
            backendOnline={backendOnline}
            onTestConnection={refreshBackendStatus}
            onNotify={notify}
          />
        )}
      </main>

      <ToastContainer toasts={toasts} onDismiss={dismissToast} />
    </div>
  );
}

export default App;
