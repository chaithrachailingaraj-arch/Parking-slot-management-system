import React from 'react';
import { Palette, Check, Sparkles } from 'lucide-react';
import { useTheme, THEME_OPTIONS, ThemeId } from '../context/ThemeContext.tsx';

interface ThemeSelectorProps {
  layout?: 'grid' | 'list' | 'compact';
  title?: string;
  subtitle?: string;
}

export const ThemeSelector: React.FC<ThemeSelectorProps> = ({
  layout = 'grid',
  title = 'System Interface Themes',
  subtitle = 'Choose from 5 high-contrast themes designed for day and night parking operations'
}) => {
  const { theme, setTheme } = useTheme();

  return (
    <div className="w-full">
      {title && (
        <div className="flex items-center justify-between mb-4">
          <div>
            <div className="flex items-center gap-2">
              <div className="p-1.5 rounded-lg bg-[var(--theme-accent-subtle)] text-[var(--theme-accent)]">
                <Palette className="w-4 h-4" />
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
            5 Themes Available
          </span>
        </div>
      )}

      <div
        className={
          layout === 'grid'
            ? 'grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3.5'
            : layout === 'compact'
            ? 'space-y-2'
            : 'space-y-3'
        }
      >
        {THEME_OPTIONS.map((t) => {
          const isSelected = theme === t.id;

          return (
            <button
              key={t.id}
              type="button"
              onClick={() => setTheme(t.id)}
              className={`text-left p-3.5 rounded-2xl border transition-all duration-200 relative group overflow-hidden ${
                isSelected
                  ? 'border-[var(--theme-accent)] ring-2 ring-[var(--theme-accent)]/30 bg-white/5 dark:bg-white/5 shadow-md'
                  : 'border-slate-200 dark:border-slate-800 hover:border-slate-300 dark:hover:border-slate-700 bg-white dark:bg-slate-900/60'
              }`}
            >
              {/* Top Row: Preview Dots & Badge */}
              <div className="flex items-center justify-between gap-2 mb-2.5">
                <div className="flex items-center gap-1.5 p-1 rounded-lg bg-slate-100 dark:bg-slate-800/80 border border-slate-200 dark:border-slate-700/60">
                  <span
                    className="w-3.5 h-3.5 rounded-full border border-black/10 shrink-0"
                    style={{ backgroundColor: t.bgColor }}
                    title={`Background: ${t.bgColor}`}
                  />
                  <span
                    className="w-3.5 h-3.5 rounded-full border border-black/10 shrink-0"
                    style={{ backgroundColor: t.cardColor }}
                    title={`Surface: ${t.cardColor}`}
                  />
                  <span
                    className="w-3.5 h-3.5 rounded-full shadow-xs shrink-0"
                    style={{ backgroundColor: t.primaryColor }}
                    title={`Accent: ${t.primaryColor}`}
                  />
                </div>

                <div className="flex items-center gap-1.5">
                  <span
                    className="text-[9px] font-extrabold uppercase tracking-wider px-2 py-0.5 rounded-md"
                    style={{
                      backgroundColor: `${t.primaryColor}20`,
                      color: t.primaryColor,
                      border: `1px solid ${t.primaryColor}40`
                    }}
                  >
                    {t.badge}
                  </span>

                  {isSelected && (
                    <span
                      className="w-5 h-5 rounded-full flex items-center justify-center text-white shrink-0 shadow-xs"
                      style={{ backgroundColor: t.primaryColor }}
                    >
                      <Check className="w-3 h-3 stroke-[3]" />
                    </span>
                  )}
                </div>
              </div>

              {/* Theme Name and Tagline */}
              <div className="mb-1">
                <span className="font-bold text-xs sm:text-sm text-slate-900 dark:text-white block">
                  {t.name}
                </span>
                <span className="text-[11px] text-slate-500 dark:text-slate-400 block font-medium">
                  {t.tagline}
                </span>
              </div>

              {/* Description */}
              <p className="text-[11px] text-slate-500 dark:text-slate-400 leading-snug line-clamp-2 mt-1">
                {t.description}
              </p>

              {/* Active Indicator Bar */}
              {isSelected && (
                <div
                  className="absolute bottom-0 left-0 right-0 h-1"
                  style={{ backgroundColor: t.primaryColor }}
                />
              )}
            </button>
          );
        })}
      </div>
    </div>
  );
};
