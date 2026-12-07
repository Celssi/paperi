'use client';

import { ThemeProvider, useTheme } from 'next-themes';
import type { ThemeProviderProps } from 'next-themes';
import { Monitor, Moon, Sun, type LucideIcon } from 'lucide-react';

export interface ColorModeProviderProps extends ThemeProviderProps {}

export function ColorModeProvider(props: ColorModeProviderProps) {
  return (
    <ThemeProvider attribute="class" disableTransitionOnChange {...props} />
  );
}

type ColorMode = 'light' | 'dark';

/** Käyttäjän valinta: "system" seuraa käyttöjärjestelmän asetusta. */
export type ColorModePreference = 'system' | 'light' | 'dark';

export const COLOR_MODE_OPTIONS: ReadonlyArray<{
  value: ColorModePreference;
  label: string;
  icon: LucideIcon;
}> = [
  { value: 'system', label: 'Järjestelmä', icon: Monitor },
  { value: 'light', label: 'Vaalea', icon: Sun },
  { value: 'dark', label: 'Tumma', icon: Moon },
];

function isColorModePreference(value: unknown): value is ColorModePreference {
  return value === 'system' || value === 'light' || value === 'dark';
}

/** Valittu teema (tallentuu localStorageen next-themesin kautta). */
export function useColorMode() {
  const { theme, setTheme } = useTheme();
  const preference: ColorModePreference = isColorModePreference(theme)
    ? theme
    : 'system';
  return {
    preference,
    setPreference: (value: ColorModePreference) => setTheme(value),
  };
}

export function useColorModeValue<T>(light: T, dark: T) {
  const { resolvedTheme, forcedTheme } = useTheme();
  const colorMode = (forcedTheme || resolvedTheme) as ColorMode;
  return colorMode === 'dark' ? dark : light;
}
