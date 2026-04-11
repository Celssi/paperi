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
        bg: {
          canvas: { value: '{colors.paper.50}' },
        },
      },
    },
    semanticTokens: {
      colors: {
        bg: {
          DEFAULT: { value: '#ffffff' },
          subtle: { value: '{colors.paper.100}' },
        },
      },
    },
  },
});
