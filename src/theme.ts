import { createSystem, defaultConfig } from '@chakra-ui/react';

/** Pääväri: hillitty siniharmaa, kuin muste paperilla */
const ink = {
  50: { value: '#f3f5f8' },
  100: { value: '#e6eaf0' },
  200: { value: '#ccd4df' },
  300: { value: '#a8b4c6' },
  400: { value: '#7d8fa3' },
  500: { value: '#5a6d82' },
  600: { value: '#4a5c6e' },
  700: { value: '#3e4d5c' },
  800: { value: '#35424f' },
  900: { value: '#2f3a45' },
  950: { value: '#1e252d' },
};

/** Lämpimät paperipinnat */
const paper = {
  50: { value: '#faf9f6' },
  100: { value: '#f3f1eb' },
  200: { value: '#e8e4da' },
  300: { value: '#d9d3c4' },
};

/** Tumman teeman pinnat: ink-sävyjen tummimmasta päästä, kuin yöpaperi */
const night = {
  canvas: { value: '#161b21' },
  surface: { value: '#1e252d' },
  subtle: { value: '#252d36' },
  muted: { value: '#2c3540' },
  border: { value: '#36414d' },
  emphasized: { value: '#4a5866' },
};

/** Chakra v3 ei sisällä amber-palettia, joten yksityisen kategorian väri määritellään tässä. */
const amber = {
  50: { value: '#fffbeb' },
  100: { value: '#fef3c7' },
  200: { value: '#fde68a' },
  300: { value: '#fcd34d' },
  400: { value: '#fbbf24' },
  500: { value: '#f59e0b' },
  600: { value: '#d97706' },
  700: { value: '#b45309' },
  800: { value: '#92400e' },
  900: { value: '#78350f' },
  950: { value: '#451a03' },
};

const mode = (light: string, dark: string) => ({
  value: { _light: light, _dark: dark },
});

/**
 * Kaikki käyttöliittymän värit vaaleassa ja tummassa teemassa. Komponentit
 * käyttävät näitä semanttisia tokeneita raakojen ink/paper-sävyjen sijaan,
 * jotta teeman vaihto (`.dark`-luokka juurielementissä) kääntää värit.
 */
const semanticColors = {
  bg: {
    DEFAULT: mode('{colors.white}', '{colors.night.surface}'),
    canvas: mode('{colors.paper.50}', '{colors.night.canvas}'),
    subtle: mode('{colors.paper.100}', '{colors.night.subtle}'),
    muted: mode('{colors.gray.100}', '{colors.night.muted}'),
    emphasized: mode('{colors.gray.200}', '{colors.night.border}'),
    panel: mode('{colors.white}', '{colors.night.surface}'),
  },
  fg: {
    DEFAULT: mode('{colors.black}', '{colors.ink.50}'),
    muted: mode('{colors.gray.600}', '{colors.ink.300}'),
    subtle: mode('{colors.gray.400}', '{colors.ink.400}'),
    /** Sivun perusteksti */
    body: mode('{colors.ink.900}', '{colors.ink.100}'),
    /** Pääotsikot */
    heading: mode('{colors.ink.800}', '{colors.ink.50}'),
    /** Korostettu toissijainen teksti */
    inkStrong: mode('{colors.ink.700}', '{colors.ink.100}'),
    /** Toissijainen teksti ja ikonit */
    ink: mode('{colors.ink.600}', '{colors.ink.200}'),
    /** Hillityt ikonit, placeholderit ja latausindikaattorit */
    inkSubtle: mode('{colors.ink.500}', '{colors.ink.300}'),
    input: mode('{colors.gray.800}', '{colors.ink.50}'),
  },
  border: {
    DEFAULT: mode('{colors.gray.200}', '{colors.night.border}'),
    muted: mode('{colors.gray.100}', '{colors.night.muted}'),
    emphasized: mode('{colors.gray.300}', '{colors.night.emphasized}'),
    /** Korttien ja hakukentän reunat */
    paper: mode('{colors.paper.200}', '{colors.night.border}'),
    /** Muste-sävyiset reunat (esim. hover) */
    ink: mode('{colors.ink.200}', '{colors.ink.700}'),
    inkEmphasized: mode('{colors.ink.300}', '{colors.ink.500}'),
  },
  /** `colorPalette="ink"` tarvitsee nämä Chakran palettitokenit */
  ink: {
    solid: mode('{colors.ink.600}', '{colors.ink.300}'),
    contrast: mode('{colors.white}', '{colors.ink.950}'),
    fg: mode('{colors.ink.700}', '{colors.ink.200}'),
    subtle: mode('{colors.ink.100}', '{colors.night.muted}'),
    muted: mode('{colors.ink.200}', '{colors.night.border}'),
    emphasized: mode('{colors.ink.300}', '{colors.night.emphasized}'),
    focusRing: mode('{colors.ink.500}', '{colors.ink.400}'),
    border: mode('{colors.ink.500}', '{colors.ink.400}'),
  },
  amber: {
    solid: mode('{colors.amber.300}', '{colors.amber.300}'),
    contrast: mode('{colors.amber.950}', '{colors.amber.950}'),
    fg: mode('{colors.amber.800}', '{colors.amber.200}'),
    subtle: mode('{colors.amber.100}', '#3a2a12'),
    muted: mode('{colors.amber.200}', '{colors.amber.900}'),
    emphasized: mode('{colors.amber.300}', '{colors.amber.800}'),
    focusRing: mode('{colors.amber.500}', '{colors.amber.400}'),
    border: mode('{colors.amber.500}', '{colors.amber.400}'),
  },
  /** Chakran oletus (teal.600 + valkoinen) jää alle WCAG AA:n pienellä tekstillä */
  teal: {
    solid: mode('{colors.teal.700}', '{colors.teal.700}'),
  },
  /** TipTap-editorin sisällön värit (käytetään CSS-muuttujina editor.css:ssä) */
  editor: {
    accent: mode('{colors.ink.500}', '{colors.ink.300}'),
    link: mode('{colors.ink.500}', '{colors.ink.300}'),
    linkHover: mode('{colors.ink.600}', '{colors.ink.200}'),
    done: mode('#6b7280', '{colors.ink.400}'),
    placeholder: mode('#adb5bd', '{colors.ink.400}'),
    rule: mode('{colors.paper.200}', '{colors.night.border}'),
    codeBg: mode('{colors.paper.100}', '{colors.night.subtle}'),
    codeFg: mode('{colors.ink.900}', '{colors.ink.100}'),
  },
};

export const system = createSystem(defaultConfig, {
  theme: {
    tokens: {
      fonts: {
        heading: { value: `'Geist', sans-serif` },
        body: { value: `'Geist', sans-serif` },
      },
      colors: {
        ink,
        paper,
        night,
        amber,
      },
    },
    semanticTokens: {
      colors: semanticColors,
    },
  },
});
