'use client';

import { Button, HStack } from '@chakra-ui/react';
import {
  DialogRoot,
  DialogContent,
  DialogHeader,
  DialogBody,
  DialogTitle,
  DialogDescription,
} from '@/components/ui/dialog';

const DESKTOP_DIALOG_MAX_W = 'min(90vw, 24rem)';

interface ConfirmDialogProps {
  open: boolean;
  onClose: () => void;
  onConfirm: () => void;
  title: string;
  description: string;
  confirmLabel?: string;
  cancelLabel?: string;
}

export default function ConfirmDialog({
  open,
  onClose,
  onConfirm,
  title,
  description,
  confirmLabel = 'Poista',
  cancelLabel = 'Peruuta',
}: ConfirmDialogProps) {
  return (
    <DialogRoot
      open={open}
      onOpenChange={e => {
        if (!e.open) onClose();
      }}
      size="md"
      placement="center"
      scrollBehavior="outside"
      motionPreset="slide-in-bottom"
    >
      <DialogContent
        // Height follows content instead of filling the viewport: size="full"
        // would set minH 100dvh on the content. Capped at the viewport so the
        // positioner (which scrolls outside) can still reach long content.
        maxW={{ base: '100%', md: DESKTOP_DIALOG_MAX_W }}
        w="100%"
        maxH="100dvh"
        borderRadius={{ base: 0, md: 'xl' }}
        shadow={{ base: 'none', md: 'xl' }}
        borderWidth={{ base: 0, md: '1px' }}
        borderColor={{ base: 'transparent', md: 'border.muted' }}
      >
        <DialogHeader px={4} pb={2}>
          <DialogTitle fontSize="lg" fontWeight="semibold" color="fg.heading">
            {title}
          </DialogTitle>
        </DialogHeader>

        <DialogBody px={4} pb={4}>
          <DialogDescription fontSize="sm" color="fg.ink">
            {description}
          </DialogDescription>
        </DialogBody>

        <HStack
          px={4}
          pb={{ base: 5, md: 6 }}
          gap={3}
          justify="flex-end"
          className="mobile-safe-area"
        >
          <Button
            variant="outline"
            colorPalette="gray"
            borderColor="border.emphasized"
            bg="bg"
            onClick={onClose}
            size="lg"
            minH="44px"
            flex={{ base: 1, md: 'unset' }}
          >
            {cancelLabel}
          </Button>
          <Button
            colorPalette="red"
            variant="solid"
            onClick={onConfirm}
            size="lg"
            minH="44px"
            flex={{ base: 1, md: 'unset' }}
          >
            {confirmLabel}
          </Button>
        </HStack>
      </DialogContent>
    </DialogRoot>
  );
}
