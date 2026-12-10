import { Dialog as ChakraDialog, Portal } from '@chakra-ui/react';
import { CloseButton } from './close-button';
import type { Ref } from 'react';

interface DialogContentProps extends ChakraDialog.ContentProps {
  portalled?: boolean;
  portalRef?: React.RefObject<HTMLElement | null>;
  backdrop?: boolean;
  ref?: Ref<HTMLDivElement>;
}

export function DialogContent({
  ref,
  children,
  portalled = true,
  portalRef,
  backdrop = true,
  ...rest
}: DialogContentProps) {
  return (
    <Portal disabled={!portalled} container={portalRef}>
      {backdrop && <ChakraDialog.Backdrop />}
      <ChakraDialog.Positioner
        display="flex"
        alignItems="center"
        justifyContent="center"
        p={{ base: 0, md: 4 }}
        h="100vh"
        maxH="100vh"
        overflow="hidden"
      >
        <ChakraDialog.Content ref={ref} {...rest} asChild={false}>
          {children}
        </ChakraDialog.Content>
      </ChakraDialog.Positioner>
    </Portal>
  );
}

type DialogCloseTriggerProps = ChakraDialog.CloseTriggerProps & {
  ref?: Ref<HTMLButtonElement>;
};

export function DialogCloseTrigger({ ref, ...props }: DialogCloseTriggerProps) {
  return (
    <ChakraDialog.CloseTrigger
      position="absolute"
      top="2"
      insetEnd="2"
      {...props}
      asChild
    >
      <CloseButton
        size={{ base: 'md', md: 'sm' }}
        minH={{ base: '44px', md: 'auto' }}
        minW={{ base: '44px', md: 'auto' }}
        ref={ref}
      >
        {props.children}
      </CloseButton>
    </ChakraDialog.CloseTrigger>
  );
}

export const DialogRoot = ChakraDialog.Root;
export const DialogHeader = ChakraDialog.Header;
export const DialogBody = ChakraDialog.Body;
export const DialogTitle = ChakraDialog.Title;
export const DialogDescription = ChakraDialog.Description;
