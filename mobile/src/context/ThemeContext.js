import React, { createContext, useContext, useState } from 'react';
import { COLORS } from '../utils/theme';

const ThemeContext = createContext(null);

export const useTheme = () => {
  const context = useContext(ThemeContext);
  if (!context) throw new Error('useTheme must be used within ThemeProvider');
  return context;
};

export const ThemeProvider = ({ children }) => {
  const [isDark, setIsDark] = useState(false);

  const toggleTheme = () => setIsDark(prev => !prev);

  const colors = {
    ...COLORS,
    background: isDark ? COLORS.dark.background : COLORS.background,
    surface: isDark ? COLORS.dark.surface : COLORS.surface,
    surfaceAlt: isDark ? COLORS.dark.surfaceAlt : COLORS.surfaceAlt,
    border: isDark ? COLORS.dark.border : COLORS.border,
    text: isDark ? COLORS.dark.text : COLORS.text,
    textSecondary: isDark ? COLORS.dark.textSecondary : COLORS.textSecondary,
    textTertiary: isDark ? COLORS.dark.textTertiary : COLORS.textTertiary,
  };

  return (
    <ThemeContext.Provider value={{ isDark, toggleTheme, colors }}>
      {children}
    </ThemeContext.Provider>
  );
};
