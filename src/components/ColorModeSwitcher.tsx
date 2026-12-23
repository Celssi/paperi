'use client';

import { Button, VStack } from '@chakra-ui/react';
import { useColorMode } from '@/components/ui/color-mode';
import {
  COLOR_MODE_OPTIONS,
  type ColorModePreference,
} from '@/components/ui/colorModeOptions';
import {
  MenuItemGroupLabel,
  MenuRadioItem,
  MenuRadioItemGroup,
} from '@/components/ui/menu';

/** Teemavalinta käyttäjävalikkoon (desktop). */
export function ColorModeMenuGroup() {
  const { preference, setPreference } = useColorMode();
  return (
    <MenuRadioItemGroup
      value={preference}
      onValueChange={details =>
        setPreference(details.value as ColorModePreference)
      }
    >
      <MenuItemGroupLabel fontSize="xs" color="fg.muted">
        Teema
      </MenuItemGroupLabel>
      {COLOR_MODE_OPTIONS.map(({ value, label, icon: Icon }) => (
        <MenuRadioItem key={value} value={value} fontSize="sm">
          <Icon size={16} aria-hidden />
          {label}
        </MenuRadioItem>
      ))}
    </MenuRadioItemGroup>
  );
}

/** Teemavalinta mobiilivalikkoon, samaan tyyliin kuin osionavigaatio. */
export function ColorModeButtonGroup() {
  const { preference, setPreference } = useColorMode();
  return (
    <VStack
      as="fieldset"
      aria-label="Teema"
      align="stretch"
      gap={1}
      w="full"
      border="none"
      p={0}
      m={0}
      minW={0}
    >
      {COLOR_MODE_OPTIONS.map(({ value, label, icon: Icon }) => {
        const selected = preference === value;
        return (
          <Button
            key={value}
            variant={selected ? 'solid' : 'ghost'}
            colorPalette={selected ? 'ink' : 'gray'}
            justifyContent="flex-start"
            w="full"
            size="lg"
            minH="44px"
            aria-pressed={selected}
            onClick={() => setPreference(value)}
          >
            <Icon size={16} aria-hidden />
            {label}
          </Button>
        );
      })}
    </VStack>
  );
}
