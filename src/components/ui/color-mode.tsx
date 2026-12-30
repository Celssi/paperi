'use client';

import { ThemeProvider, useTheme } from 'next-themes';
import type { ThemeProviderProps } from 'next-themes';
import type { ColorModePreference } from '@/components/ui/colorModeOptions';

export type { ColorModePreference };

export type ColorModeProviderProps = ThemeProviderProps;

export function ColorModeProvider(props: ColorModeProviderProps) {
  return <ThemeProvider attribute='class' disableTransitionOnChange {...props} />;
}

type ColorMode = 'light' | 'dark';

function isColorModePreference(value: unknown): value is ColorModePreference {
  return value === 'system' || value === 'light' || value === 'dark';
}

/** Valittu teema (tallentuu localStorageen next-themesin kautta). */
// oxlint-disable-next-line react/only-export-components -- hook is tied to provider context
export function useColorMode() {
  const { theme, setTheme } = useTheme();
  const preference: ColorModePreference = isColorModePreference(theme) ? theme : 'system';
  return {
    preference,
    setPreference: (value: ColorModePreference) => setTheme(value),
  };
}

// oxlint-disable-next-line react/only-export-components -- hook is tied to provider context
export function useColorModeValue<T>(light: T, dark: T) {
  const { resolvedTheme, forcedTheme } = useTheme();
  const colorMode = (forcedTheme || resolvedTheme) as ColorMode;
  return colorMode === 'dark' ? dark : light;
}
