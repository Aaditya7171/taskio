import React, { createContext, useContext, useEffect, useState } from 'react';
import { Theme, ThemeContextType } from '@/types';
import { themeCookies } from '@/utils/cookies';

const ThemeContext = createContext<ThemeContextType | undefined>(undefined);

export const useTheme = () => {
  const context = useContext(ThemeContext);
  if (context === undefined) {
    throw new Error('useTheme must be used within a ThemeProvider');
  }
  return context;
};

interface ThemeProviderProps {
  children: React.ReactNode;
}

export const ThemeProvider: React.FC<ThemeProviderProps> = ({ children }) => {
  const [theme, setTheme] = useState<Theme>(() => {
    const cookieTheme = themeCookies.getTheme();
    const savedTheme = localStorage.getItem('taskio-theme');
    if (cookieTheme) return cookieTheme;
    if (savedTheme === 'dark' || savedTheme === 'minimal') return savedTheme;
    return 'dark';
  });

  useEffect(() => {
    const root = window.document.documentElement;
    root.classList.remove('dark', 'minimal');

    if (theme === 'dark') {
      root.classList.add('dark');
    } else if (theme === 'minimal') {
      root.classList.add('minimal');
    }

    themeCookies.setTheme(theme);
    localStorage.setItem('taskio-theme', theme);
  }, [theme]);

  const toggleTheme = () => {
    setTheme(prevTheme => (prevTheme === 'dark' ? 'minimal' : 'dark'));
  };

  const value: ThemeContextType = {
    theme,
    toggleTheme
  };

  return (
    <ThemeContext.Provider value={value}>
      {children}
    </ThemeContext.Provider>
  );
};
