'use client';

import { Menu as ChakraMenu, Portal } from '@chakra-ui/react';
import type { Ref } from 'react';

interface MenuContentProps extends ChakraMenu.ContentProps {
  portalled?: boolean;
  portalRef?: React.RefObject<HTMLElement | null>;
  ref?: Ref<HTMLDivElement>;
}

export function MenuContent({
  ref,
  portalled = true,
  portalRef,
  ...rest
}: MenuContentProps) {
  return (
    <Portal disabled={!portalled} container={portalRef}>
      <ChakraMenu.Positioner>
        <ChakraMenu.Content ref={ref} {...rest} />
      </ChakraMenu.Positioner>
    </Portal>
  );
}

export const MenuRoot = ChakraMenu.Root;
export const MenuItem = ChakraMenu.Item;
export const MenuTrigger = ChakraMenu.Trigger;
