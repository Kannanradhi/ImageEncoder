import { CheckCircle2, Moon, RefreshCw, Server, Sun } from 'lucide-react';
import { useState } from 'react';
import { getApiBaseUrl, setApiBaseUrl } from '../services/api';
import type { ThemeMode } from '../types/studio';

interface SettingsViewProps {
  theme: ThemeMode;
  onToggleTheme: () => void;
  liveDegradePreview: boolean;
  onToggleLiveDegrade: (val: boolean) => void;
  backendOnline: boolean | null;
  onTestConnection: () => Promise<void>;
  onNotify: (type: 'success' | 'error' | 'info', title: string, description?: string) => void;
}

export function SettingsView({
  theme,
  onToggleTheme,
  liveDegradePreview,
  onToggleLiveDegrade,
  backendOnline,
  onTestConnection,
  onNotify,
}: SettingsViewProps) {
  const [apiUrl, setApiUrl] = useState(getApiBaseUrl());
  const [testing, setTesting] = useState(false);

  const handleSaveApiUrl = async () => {
    setApiBaseUrl(apiUrl);
    setTesting(true);
    try {
      await onTestConnection();
      onNotify('success', 'Backend endpoint updated', getApiBaseUrl());
    } finally {
      setTesting(false);
    }
  };

  return (
    <div className="h-full overflow-y-auto p-6 lg:p-8">
      <div className="mx-auto max-w-2xl space-y-6">
        <div>
          <h1 className="text-xl font-bold text-slate-900 dark:text-white">
            Studio Settings
          </h1>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
            Configure appearance, backend inference endpoint, and preview behavior.
          </p>
        </div>

        {/* Appearance */}
        <section className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0d1322] p-5 space-y-4">
          <h2 className="text-sm font-semibold text-slate-900 dark:text-white">
            Appearance
          </h2>
          <div className="flex items-center justify-between">
            <div>
              <p className="text-xs font-medium text-slate-800 dark:text-slate-200">
                Color Theme
              </p>
              <p className="text-[11px] text-slate-500 dark:text-slate-400">
                Switch between Dark Studio (default) and Light Studio.
              </p>
            </div>
            <button
              type="button"
              onClick={onToggleTheme}
              className="inline-flex items-center gap-2 rounded-xl border border-slate-200 dark:border-slate-700 px-3.5 py-2 text-xs font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800"
            >
              {theme === 'dark' ? (
                <>
                  <Moon className="h-3.5 w-3.5 text-violet-400" /> Dark Theme
                </>
              ) : (
                <>
                  <Sun className="h-3.5 w-3.5 text-amber-500" /> Light Theme
                </>
              )}
            </button>
          </div>
        </section>

        {/* Backend API Configuration */}
        <section className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0d1322] p-5 space-y-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Server className="h-4 w-4 text-blue-500" />
              <h2 className="text-sm font-semibold text-slate-900 dark:text-white">
                Backend API Endpoint
              </h2>
            </div>
            <span
              className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-[11px] font-medium ${
                backendOnline
                  ? 'bg-emerald-500/10 text-emerald-500'
                  : 'bg-rose-500/10 text-rose-500'
              }`}
            >
              <CheckCircle2 className="h-3 w-3" />
              {backendOnline ? 'Connected' : 'Disconnected'}
            </span>
          </div>

          <div className="space-y-2">
            <label className="block text-xs font-medium text-slate-600 dark:text-slate-300">
              FastAPI Server URL
            </label>
            <div className="flex gap-2">
              <input
                type="url"
                value={apiUrl}
                onChange={(e) => setApiUrl(e.target.value)}
                placeholder="http://localhost:8000"
                className="flex-1 rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-[#131b2e] px-3 py-2 text-xs font-mono text-slate-900 dark:text-slate-100 focus:border-blue-500 focus:outline-none"
              />
              <button
                type="button"
                disabled={testing}
                onClick={handleSaveApiUrl}
                className="inline-flex items-center gap-1.5 rounded-xl bg-blue-600 px-4 py-2 text-xs font-semibold text-white hover:bg-blue-500 disabled:opacity-50"
              >
                <RefreshCw className={`h-3.5 w-3.5 ${testing ? 'animate-spin' : ''}`} />
                Save & Test
              </button>
            </div>
            <p className="text-[11px] text-slate-500 dark:text-slate-400">
              Defaults to <code className="text-blue-400">VITE_API_BASE_URL</code> in
              production deployments.
            </p>
          </div>
        </section>

        {/* Workflow Preferences */}
        <section className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0d1322] p-5 space-y-3">
          <h2 className="text-sm font-semibold text-slate-900 dark:text-white">
            Processing Preferences
          </h2>
          <label className="flex items-center justify-between cursor-pointer">
            <div>
              <p className="text-xs font-medium text-slate-800 dark:text-slate-200">
                Live Degradation Preview
              </p>
              <p className="text-[11px] text-slate-500 dark:text-slate-400">
                Automatically update degraded preview when blur or noise sliders change.
              </p>
            </div>
            <input
              type="checkbox"
              checked={liveDegradePreview}
              onChange={(e) => onToggleLiveDegrade(e.target.checked)}
              className="accent-blue-600 h-4 w-4"
            />
          </label>
        </section>
      </div>
    </div>
  );
}
