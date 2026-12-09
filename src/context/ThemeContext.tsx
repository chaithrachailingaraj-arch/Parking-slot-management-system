import React, { createContext, useContext, useState, useEffect } from 'react';

export type ThemeId = 'navy' | 'obsidian' | 'emerald' | 'sapphire' | 'light';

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
    id: 'navy',
    name: 'Cyber Dark Navy',
    tagline: 'High-Tech Automotive Night',
    badge: 'DEFAULT',
    primaryColor: '#7957FF',
    bgColor: '#101828',
    cardColor: '#151f33',
    borderColor: '#1e293b',
    description: 'Deep navy background with electric purple neon highlights. Ideal for night operations and low-light glare reduction.'
  },
  {
    id: 'obsidian',
    name: 'Obsidian Gold VIP',
    tagline: 'Luxury Executive Concierge',
    badge: 'LUXURY',
    primaryColor: '#F59E0B',
    bgColor: '#0B0D11',
    cardColor: '#161920',
    borderColor: '#262934',
    description: 'Pure obsidian noir with warm champagne amber accents. Designed for VIP valet plazas and executive suites.'
  },
  {
    id: 'emerald',
    name: 'Emerald Eco-Drive',
    tagline: 'Sustainable Green EV Plaza',
    badge: 'ECO-FRIENDLY',
    primaryColor: '#10B981',
    bgColor: '#0A1813',
    cardColor: '#11261E',
    borderColor: '#1B4332',
    description: 'Deep botanical forest with bright emerald charging accents. Tailored for EV charging hubs and eco fleets.'
  },
  {
    id: 'sapphire',
    name: 'Sapphire Tech Oceanic',
    tagline: 'Aerospace & Transit Control',
    badge: 'TECH',
    primaryColor: '#0EA5E9',
    bgColor: '#0A192F',
    cardColor: '#112340',
    borderColor: '#1E3A5F',
    description: 'Subsea oceanic navy with crisp cyan status indicators. Built for multi-deck transit terminals and airport hubs.'
  },
  {
    id: 'light',
    name: 'Clean Daylight Workspace',
    tagline: 'Modern Enterprise Daylight',
    badge: 'DAYLIGHT',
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
  currentTheme: ThemeOption;
  availableThemes: ThemeOption[];
}

const ThemeContext = createContext<ThemeContextType | undefined>(undefined);

export const ThemeProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [theme, setThemeState] = useState<ThemeId>(() => {
    const saved = localStorage.getItem('smart_parking_theme') as ThemeId | null;
    if (saved && THEME_OPTIONS.some(t => t.id === saved)) {
      return saved;
    }
    return 'navy';
  });

  const setTheme = (newTheme: ThemeId) => {
    setThemeState(newTheme);
    localStorage.setItem('smart_parking_theme', newTheme);
  };

  useEffect(() => {
    // Apply data-theme attribute and class to root document element
    const root = document.documentElement;
    root.setAttribute('data-theme', theme);

    THEME_OPTIONS.forEach(t => {
      root.classList.remove(`theme-${t.id}`);
    });
    root.classList.add(`theme-${theme}`);

    if (theme === 'light') {
      root.classList.remove('dark');
    } else {
      root.classList.add('dark');
    }
  }, [theme]);

  const currentTheme = THEME_OPTIONS.find(t => t.id === theme) || THEME_OPTIONS[0];

  return (
    <ThemeContext.Provider
      value={{
        theme,
        setTheme,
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
