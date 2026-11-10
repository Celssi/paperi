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
        color="ink.500"
      >
        <Search size={18} strokeWidth={2} aria-hidden />
      </Box>
      <Input
        aria-label="Hae muistiinpanoja"
        placeholder="Hae otsikosta tai sisällöstä…"
        value={value}
        onChange={e => onChange(e.target.value)}
        size="lg"
        bg="white"
        borderWidth="1px"
        borderColor="paper.200"
        borderRadius="xl"
        pl={11}
        pr={value ? 11 : 4}
        color="gray.800"
        _placeholder={{ color: 'ink.500' }}
        boxShadow="sm"
        _hover={{
          borderColor: 'ink.200',
          boxShadow: 'md',
        }}
        _focus={{
          borderColor: 'ink.500',
          boxShadow:
            '0 0 0 1px var(--chakra-colors-ink-500), 0 1px 2px 0 rgba(0, 0, 0, 0.05)',
        }}
        _focusVisible={{
          borderColor: 'ink.500',
          boxShadow:
            '0 0 0 1px var(--chakra-colors-ink-500), 0 1px 2px 0 rgba(0, 0, 0, 0.05)',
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
            color="ink.600"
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
