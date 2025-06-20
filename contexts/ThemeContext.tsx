import React, { createContext, useContext, useEffect, useState } from 'react';
import { themeService, ThemeName } from '@/services/theme/ThemeService';

interface ThemeContextProps {
  theme: ThemeName;
  setTheme: (name: ThemeName) => void;
}

const ThemeContext = createContext<ThemeContextProps>({
  theme: 'light',
  setTheme: () => {},
});

export const ThemeProvider = ({ children }: { children: React.ReactNode }) => {
  const [theme, setThemeState] = useState<ThemeName>('light');

  useEffect(() => {
    themeService.init().then(() => {
      setThemeState(themeService.getThemeName());
    });
    const unsub = themeService.subscribe((t) => setThemeState(t));
    return unsub;
  }, []);

  const setTheme = (name: ThemeName) => {
    themeService.setTheme(name);
  };

  return (
    <ThemeContext.Provider value={{ theme, setTheme }}>
      {children}
    </ThemeContext.Provider>
  );
};

export const useTheme = () => useContext(ThemeContext);
