import {
  Columns2,
  Cpu,
  LayoutDashboard,
  Moon,
  PenTool,
  Settings,
  Sparkles,
  Sun,
  Wand2,
  X,
} from 'lucide-react';
import type { NavSection, ThemeMode } from '../types/studio';

interface SidebarProps {
  activeSection: NavSection;
  onSelectSection: (section: NavSection) => void;
  theme: ThemeMode;
  onToggleTheme: () => void;
  backendOnline: boolean | null;
  mobileOpen: boolean;
  onCloseMobile: () => void;
}

const NAV_ITEMS: Array<{
  id: NavSection;
  label: string;
  icon: typeof LayoutDashboard;
  badge?: string;
}> = [
  { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard },
  { id: 'restoration', label: 'Image Restoration', icon: Wand2 },
  { id: 'sketch', label: 'Sketch Studio', icon: PenTool },
  { id: 'comparison', label: 'Image Comparison', icon: Columns2 },
  { id: 'model', label: 'Model Information', icon: Cpu },
  { id: 'settings', label: 'Settings', icon: Settings },
];

export function Sidebar({
  activeSection,
  onSelectSection,
  theme,
  onToggleTheme,
  backendOnline,
  mobileOpen,
  onCloseMobile,
}: SidebarProps) {
  const navContent = (
    <div className="flex h-full flex-col justify-between bg-white dark:bg-[#0a0f1d] border-r border-slate-200 dark:border-slate-800/80 px-3.5 py-4">
      <div>
        {/* Brand */}
        <div className="flex items-center justify-between px-2 pb-5">
          <div className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br from-blue-600 to-violet-600 text-white shadow-lg shadow-blue-600/25">
              <Sparkles className="h-4.5 w-4.5" />
            </div>
            <div>
              <span className="block text-sm font-bold tracking-tight text-slate-900 dark:text-white">
                ImageRestore AI
              </span>
              <span className="block text-[11px] font-medium text-slate-500 dark:text-slate-400">
                Neural Studio
              </span>
            </div>
          </div>
          <button
            type="button"
            onClick={onCloseMobile}
            className="lg:hidden rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800"
            aria-label="Close navigation"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Navigation Links */}
        <nav className="space-y-1" aria-label="Main navigation">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const active = activeSection === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => {
                  onSelectSection(item.id);
                  onCloseMobile();
                }}
                className={`group flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium transition-all duration-150 ${
                  active
                    ? 'bg-blue-600/12 text-blue-600 dark:bg-blue-500/15 dark:text-blue-400 shadow-sm ring-1 ring-blue-500/25'
                    : 'text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800/60 hover:text-slate-900 dark:hover:text-slate-200'
                }`}
              >
                <Icon
                  className={`h-4 w-4 shrink-0 transition-colors ${
                    active
                      ? 'text-blue-600 dark:text-blue-400'
                      : 'text-slate-400 group-hover:text-slate-600 dark:group-hover:text-slate-300'
                  }`}
                />
                <span className="truncate">{item.label}</span>
              </button>
            );
          })}
        </nav>
      </div>

      {/* Footer Status & Theme Toggle */}
      <div className="space-y-2.5 pt-4 border-t border-slate-200 dark:border-slate-800/80">
        <div className="flex items-center justify-between rounded-xl bg-slate-100/80 dark:bg-[#111829] px-3 py-2">
          <div className="flex items-center gap-2 min-w-0">
            <span
              className={`h-2 w-2 rounded-full shrink-0 ${
                backendOnline === true
                  ? 'bg-emerald-500 shadow-[0_0_8px_rgba(16,185,129,0.7)]'
                  : backendOnline === false
                    ? 'bg-rose-500'
                    : 'bg-amber-400 animate-pulse'
              }`}
            />
            <span className="truncate text-xs font-medium text-slate-600 dark:text-slate-300">
              {backendOnline === true
                ? 'Model Ready'
                : backendOnline === false
                  ? 'Backend Offline'
                  : 'Connecting...'}
            </span>
          </div>
          <span className="text-[10px] font-mono text-slate-400">API</span>
        </div>

        <button
          type="button"
          onClick={onToggleTheme}
          className="flex w-full items-center justify-between rounded-xl border border-slate-200 dark:border-slate-800 px-3 py-2 text-xs font-medium text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800/60 transition-colors"
        >
          <span className="flex items-center gap-2">
            {theme === 'dark' ? (
              <Moon className="h-3.5 w-3.5 text-violet-400" />
            ) : (
              <Sun className="h-3.5 w-3.5 text-amber-500" />
            )}
            {theme === 'dark' ? 'Dark Studio' : 'Light Studio'}
          </span>
          <span className="text-[10px] uppercase tracking-wider text-slate-400">
            Switch
          </span>
        </button>
      </div>
    </div>
  );

  return (
    <>
      {/* Desktop sidebar */}
      <aside className="hidden lg:block w-60 shrink-0 h-full">{navContent}</aside>

      {/* Mobile drawer */}
      {mobileOpen && (
        <div className="fixed inset-0 z-40 flex lg:hidden">
          <div
            className="fixed inset-0 bg-black/60 backdrop-blur-xs"
            onClick={onCloseMobile}
          />
          <aside className="relative z-50 w-64 h-full">{navContent}</aside>
        </div>
      )}
    </>
  );
}
