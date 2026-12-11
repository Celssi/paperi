import { Monitor, Moon, Sun, type LucideIcon } from 'lucide-react';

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
