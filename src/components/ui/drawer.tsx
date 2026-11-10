import { Drawer as ChakraDrawer, Portal } from '@chakra-ui/react';
import { CloseButton } from './close-button';
import type { Ref } from 'react';

interface DrawerContentProps extends ChakraDrawer.ContentProps {
  portalled?: boolean;
  portalRef?: React.RefObject<HTMLElement | null>;
  offset?: ChakraDrawer.ContentProps['padding'];
  ref?: Ref<HTMLDivElement>;
}

export function DrawerContent({
  ref,
  children,
  portalled = true,
  portalRef,
  offset,
  ...rest
}: DrawerContentProps) {
  return (
    <Portal disabled={!portalled} container={portalRef}>
      <ChakraDrawer.Positioner padding={offset}>
        <ChakraDrawer.Content ref={ref} {...rest} asChild={false}>
          {children}
        </ChakraDrawer.Content>
      </ChakraDrawer.Positioner>
    </Portal>
  );
}

type DrawerCloseTriggerProps = ChakraDrawer.CloseTriggerProps & {
  ref?: Ref<HTMLButtonElement>;
};

export function DrawerCloseTrigger({
  ref,
  'aria-label': ariaLabel = 'Sulje',
  ...props
}: DrawerCloseTriggerProps) {
  return (
    <ChakraDrawer.CloseTrigger
      position="absolute"
      top="2"
      insetEnd="2"
      {...props}
      asChild
    >
      <CloseButton
        size="md"
        minH="44px"
        minW="44px"
        aria-label={ariaLabel}
        ref={ref}
      />
    </ChakraDrawer.CloseTrigger>
  );
}

export const DrawerRoot = ChakraDrawer.Root;
export const DrawerHeader = ChakraDrawer.Header;
export const DrawerTitle = ChakraDrawer.Title;
export const DrawerBody = ChakraDrawer.Body;
export const DrawerBackdrop = ChakraDrawer.Backdrop;
