import React from 'react';
import { Sun, Moon, Check } from 'lucide-react';
import { useTheme, THEME_OPTIONS } from '../context/ThemeContext.tsx';

interface ThemeSelectorProps {
  layout?: 'grid' | 'list' | 'compact';
  title?: string;
  subtitle?: string;
}

export const ThemeSelector: React.FC<ThemeSelectorProps> = ({
  layout = 'grid',
  title = 'Appearance & Theme Settings',
  subtitle = 'Choose between Dark Mode and Light Mode for your workspace'
}) => {
  const { theme, setTheme } = useTheme();

  return (
    <div className="w-full">
      {title && (
        <div className="flex items-center justify-between mb-4">
          <div>
            <div className="flex items-center gap-2">
              <div className="p-1.5 rounded-lg bg-[var(--theme-accent-subtle)] text-[var(--theme-accent)]">
                {theme === 'dark' ? <Moon className="w-4 h-4" /> : <Sun className="w-4 h-4" />}
              </div>
              <h3 className="font-bold text-sm sm:text-base text-slate-900 dark:text-white">
                {title}
              </h3>
            </div>
            {subtitle && (
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
                {subtitle}
              </p>
            )}
          </div>
          <span className="text-[11px] font-semibold text-[var(--theme-accent)] bg-[var(--theme-accent-subtle)] px-2.5 py-1 rounded-full border border-[var(--theme-accent)]/20">
            Dark & Light
          </span>
        </div>
      )}

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        {THEME_OPTIONS.map((t) => {
          const isSelected = theme === t.id;

          return (
            <button
              key={t.id}
              type="button"
              onClick={() => setTheme(t.id)}
              className={`text-left p-4 rounded-2xl border transition-all duration-200 relative group overflow-hidden flex items-center justify-between ${
                isSelected
                  ? 'border-[var(--theme-accent)] ring-2 ring-[var(--theme-accent)]/30 bg-white/5 dark:bg-white/5 shadow-md'
                  : 'border-slate-200 dark:border-slate-800 hover:border-slate-300 dark:hover:border-slate-700 bg-white dark:bg-slate-900/60'
              }`}
            >
              <div className="flex items-center gap-3">
                <div
                  className="w-10 h-10 rounded-xl flex items-center justify-center text-white shrink-0 shadow-sm"
                  style={{ backgroundColor: t.primaryColor }}
                >
                  {t.id === 'dark' ? <Moon className="w-5 h-5" /> : <Sun className="w-5 h-5" />}
                </div>
                <div>
                  <span className="font-bold text-xs sm:text-sm text-slate-900 dark:text-white block">
                    {t.name}
                  </span>
                  <span className="text-[11px] text-slate-500 dark:text-slate-400 block mt-0.5">
                    {t.tagline}
                  </span>
                </div>
              </div>

              {isSelected && (
                <span
                  className="w-6 h-6 rounded-full flex items-center justify-center text-white shrink-0 shadow-xs"
                  style={{ backgroundColor: t.primaryColor }}
                >
                  <Check className="w-3.5 h-3.5 stroke-[3]" />
                </span>
              )}
            </button>
          );
        })}
      </div>
    </div>
  );
};
