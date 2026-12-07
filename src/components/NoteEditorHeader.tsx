'use client';

import {
  Input,
  VStack,
  HStack,
  Button,
  Text,
  Box,
  Spinner,
} from '@chakra-ui/react';
import { DialogHeader, DialogCloseTrigger } from '@/components/ui/dialog';
import { Edit, Eye } from 'lucide-react';
import { noteCategoryLabel } from '@/lib/noteCategory';
import { NoteCategoryIcon } from './NoteCategoryIcon';
import { NoteCategoryTag } from './NoteCategoryTag';
import { Note, NoteCategory } from '@/types';
import { type RefObject } from 'react';

interface NoteEditorHeaderProps {
  note?: Note | null;
  title: string;
  category: NoteCategory;
  isEditMode: boolean;
  isSaving: boolean;
  titleInputRef: RefObject<HTMLInputElement | null>;
  onTitleChange: (title: string) => void;
  onCategoryChange: (category: NoteCategory) => void;
  onEnterEditMode: () => void;
  onExitEditMode: () => void;
}

export default function NoteEditorHeader({
  note,
  title,
  category,
  isEditMode,
  isSaving,
  titleInputRef,
  onTitleChange,
  onCategoryChange,
  onEnterEditMode,
  onExitEditMode,
}: NoteEditorHeaderProps) {
  return (
    <DialogHeader
      pb={{ base: 1, md: 2 }}
      pt={{ base: 4, md: 6 }}
      position="relative"
    >
      <VStack gap={{ base: 0, md: 3 }} align="stretch" width="full">
        <HStack
          justify="space-between"
          align="center"
          minH={{ base: '28px', md: '36px' }}
          width="full"
        >
          {isEditMode ? (
            <HStack
              gap={{ base: 1, md: 2 }}
              bg="bg.subtle"
              borderRadius="full"
              p={{ base: 0.5, md: 1 }}
              width="fit-content"
              border="1px solid"
              borderColor="border.paper"
            >
              <Button
                size="xs"
                variant={category === 'private' ? 'solid' : 'ghost'}
                colorPalette={category === 'private' ? 'amber' : 'gray'}
                borderRadius="full"
                onClick={() => onCategoryChange('private')}
                fontSize={{ base: 'xs', md: 'sm' }}
                px={{ base: 1.5, md: 3 }}
                py={{ base: 0.5, md: 2 }}
                minW={{ base: '28px', md: 'auto' }}
                h={{ base: '24px', md: 'auto' }}
              >
                <Box display={{ base: 'block', md: 'none' }}>
                  <NoteCategoryIcon category="private" size={14} />
                </Box>
                <HStack display={{ base: 'none', md: 'flex' }} gap={1}>
                  <NoteCategoryIcon category="private" size={10} />
                  <Text>{noteCategoryLabel('private')}</Text>
                </HStack>
              </Button>
              <Button
                size="xs"
                variant={category === 'shared' ? 'solid' : 'ghost'}
                colorPalette={category === 'shared' ? 'teal' : 'gray'}
                borderRadius="full"
                onClick={() => onCategoryChange('shared')}
                fontSize={{ base: 'xs', md: 'sm' }}
                px={{ base: 1.5, md: 3 }}
                py={{ base: 0.5, md: 2 }}
                minW={{ base: '28px', md: 'auto' }}
                h={{ base: '24px', md: 'auto' }}
              >
                <Box display={{ base: 'block', md: 'none' }}>
                  <NoteCategoryIcon category="shared" size={14} />
                </Box>
                <HStack display={{ base: 'none', md: 'flex' }} gap={1}>
                  <NoteCategoryIcon category="shared" size={10} />
                  <Text>{noteCategoryLabel('shared')}</Text>
                </HStack>
              </Button>
            </HStack>
          ) : (
            <NoteCategoryTag category={category} iconSize={12} size="sm" />
          )}

          <HStack gap={{ base: 0, md: 2 }} flexShrink={0} align="center">
            {isSaving && <Spinner size="sm" color="fg.inkSubtle" />}

            {!isEditMode && note && (
              <Button
                size="xs"
                onClick={onEnterEditMode}
                colorPalette="ink"
                fontSize={{ base: 'xs', md: 'sm' }}
                px={{ base: 2, md: 3 }}
                py={{ base: 0, md: 2 }}
                height="auto"
                minH={{ base: '24px', md: '32px' }}
              >
                <Edit size={16} />
                Muokkaa
              </Button>
            )}

            {isEditMode && (
              <Button
                size="xs"
                onClick={onExitEditMode}
                variant="outline"
                colorPalette="gray"
                borderColor="border.emphasized"
                bg="bg"
                _hover={{
                  bg: { base: 'gray.50', _dark: 'bg.subtle' },
                  borderColor: { base: 'gray.400', _dark: 'ink.500' },
                }}
                _active={{
                  bg: 'bg.muted',
                }}
                fontSize={{ base: 'xs', md: 'sm' }}
                px={{ base: 2, md: 3 }}
                py={{ base: 1, md: 2 }}
                height="auto"
                minH={{ base: '24px', md: '32px' }}
              >
                <Eye size={16} />
                Esikatselu
              </Button>
            )}

            <DialogCloseTrigger
              position="static"
              _hover={{
                bg: 'bg.muted',
              }}
            />
          </HStack>
        </HStack>

        <HStack
          justify="space-between"
          align="center"
          minH={{ base: '32px', md: '40px' }}
        >
          {isEditMode ? (
            <Input
              ref={titleInputRef}
              placeholder="Muistiinpanon otsikko..."
              value={title}
              onChange={e => onTitleChange(e.target.value)}
              variant="flushed"
              fontSize={{ base: '16px', md: 'xl' }}
              fontWeight="semibold"
              flex={1}
              autoComplete="off"
              autoCorrect="off"
              autoCapitalize="off"
              spellCheck="false"
            />
          ) : (
            <Text
              fontSize={{ base: 'lg', md: 'xl' }}
              fontWeight="semibold"
              flex={1}
            >
              {title || 'Nimetön'}
            </Text>
          )}
        </HStack>
      </VStack>
    </DialogHeader>
  );
}
