import React, { createContext, useContext, useState, useEffect } from 'react';

export type ThemeId = 'dark' | 'light';

export interface ThemeOption {
  id: ThemeId;
  name: string;
  tagline: string;
  badge: string;
  primaryColor: string;
  bgColor: string;
  cardColor: string;
  borderColor: string;
  description: string;
}

export const THEME_OPTIONS: ThemeOption[] = [
  {
    id: 'dark',
    name: 'Dark Mode',
    tagline: 'High-Tech Automotive Night',
    badge: 'DARK',
    primaryColor: '#7957FF',
    bgColor: '#101828',
    cardColor: '#151f33',
    borderColor: '#1e293b',
    description: 'Deep navy background with electric purple neon highlights. Ideal for night operations and low-light glare reduction.'
  },
  {
    id: 'light',
    name: 'Light Mode',
    tagline: 'Modern Enterprise Daylight',
    badge: 'LIGHT',
    primaryColor: '#2563EB',
    bgColor: '#F8FAFC',
    cardColor: '#FFFFFF',
    borderColor: '#E2E8F0',
    description: 'Crisp white and slate daylight palette with royal cobalt accents. Perfect for bright outdoor control booths.'
  }
];

interface ThemeContextType {
  theme: ThemeId;
  setTheme: (theme: ThemeId) => void;
  toggleTheme: () => void;
  currentTheme: ThemeOption;
  availableThemes: ThemeOption[];
}

const ThemeContext = createContext<ThemeContextType | undefined>(undefined);

export const ThemeProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [theme, setThemeState] = useState<ThemeId>(() => {
    const saved = localStorage.getItem('smart_parking_theme') as ThemeId | null;
    if (saved === 'dark' || saved === 'light') {
      return saved;
    }
    return 'dark';
  });

  const setTheme = (newTheme: ThemeId) => {
    setThemeState(newTheme);
    localStorage.setItem('smart_parking_theme', newTheme);
  };

  const toggleTheme = () => {
    setTheme(theme === 'dark' ? 'light' : 'dark');
  };

  useEffect(() => {
    const root = document.documentElement;
    root.setAttribute('data-theme', theme);

    if (theme === 'light') {
      root.classList.remove('dark');
      root.classList.remove('theme-navy');
      root.classList.add('theme-light');
    } else {
      root.classList.add('dark');
      root.classList.remove('theme-light');
      root.classList.add('theme-navy');
    }
  }, [theme]);

  const currentTheme = THEME_OPTIONS.find(t => t.id === theme) || THEME_OPTIONS[0];

  return (
    <ThemeContext.Provider
      value={{
        theme,
        setTheme,
        toggleTheme,
        currentTheme,
        availableThemes: THEME_OPTIONS
      }}
    >
      {children}
    </ThemeContext.Provider>
  );
};

export const useTheme = () => {
  const context = useContext(ThemeContext);
  if (!context) {
    throw new Error('useTheme must be used within a ThemeProvider');
  }
  return context;
};
