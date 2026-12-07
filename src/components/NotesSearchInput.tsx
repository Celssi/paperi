'use client';

import { Box, IconButton, Input } from '@chakra-ui/react';
import { Search, X } from 'lucide-react';

interface NotesSearchInputProps {
  value: string;
  onChange: (value: string) => void;
}

export default function NotesSearchInput({
  value,
  onChange,
}: NotesSearchInputProps) {
  return (
    <Box mb={6} position="relative">
      <Box
        position="absolute"
        left={4}
        top="50%"
        transform="translateY(-50%)"
        zIndex={2}
        pointerEvents="none"
        color="fg.inkSubtle"
      >
        <Search size={18} strokeWidth={2} aria-hidden />
      </Box>
      <Input
        aria-label="Hae muistiinpanoja"
        placeholder="Hae otsikosta tai sisällöstä…"
        value={value}
        onChange={e => onChange(e.target.value)}
        size="lg"
        bg="bg"
        borderWidth="1px"
        borderColor="border.paper"
        borderRadius="xl"
        pl={11}
        pr={value ? 11 : 4}
        color="fg.input"
        _placeholder={{ color: 'fg.inkSubtle' }}
        boxShadow="sm"
        _hover={{
          borderColor: 'border.ink',
          boxShadow: 'md',
        }}
        _focus={{
          borderColor: 'ink.focusRing',
          boxShadow:
            '0 0 0 1px var(--chakra-colors-ink-focus-ring), 0 1px 2px 0 rgba(0, 0, 0, 0.05)',
        }}
        _focusVisible={{
          borderColor: 'ink.focusRing',
          boxShadow:
            '0 0 0 1px var(--chakra-colors-ink-focus-ring), 0 1px 2px 0 rgba(0, 0, 0, 0.05)',
        }}
      />
      {value && (
        <Box
          position="absolute"
          right={0}
          top="50%"
          transform="translateY(-50%)"
          zIndex={2}
        >
          <IconButton
            aria-label="Tyhjennä haku"
            size="sm"
            minW="44px"
            minH="44px"
            color="fg.ink"
            variant="ghost"
            onClick={() => onChange('')}
          >
            <X size={18} aria-hidden />
          </IconButton>
        </Box>
      )}
    </Box>
  );
}
