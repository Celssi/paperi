'use client';

import {
  Input,
  VStack,
  HStack,
  Button,
  Text,
  Box,
  Badge,
  Spinner,
} from '@chakra-ui/react';
import {
  DialogRoot,
  DialogContent,
  DialogHeader,
  DialogBody,
  DialogCloseTrigger,
} from '@/components/ui/dialog';
import { toaster } from '@/components/ui/toaster';
import { useState, useEffect, useCallback, useRef } from 'react';
import { useAuth } from '@/context/AuthContext';
import { Note, NoteCategory } from '@/types';
import {
  createNote,
  updateNote,
  subscribeToNote,
  updateLastOpened,
} from '@/lib/firestore';
import TipTapEditor from './TipTapEditor';
import { Edit, Eye, Share, Lock } from 'lucide-react';

interface NoteEditorProps {
  note?: Note | null;
  isOpen: boolean;
  onClose: () => void;
  defaultCategory?: NoteCategory;
}

export default function NoteEditor({
  note,
  isOpen,
  onClose,
  defaultCategory = 'private',
}: NoteEditorProps) {
  const [title, setTitle] = useState('');
  const [content, setContent] = useState('');
  const [category, setCategory] = useState<NoteCategory>(defaultCategory);
  const [isSaving, setIsSaving] = useState(false);
  const [hasChanges, setHasChanges] = useState(false);
  const [currentNoteId, setCurrentNoteId] = useState<string | null>(null);
  const [isEditMode, setIsEditMode] = useState(false);
  const [isTyping, setIsTyping] = useState(false);
  const { user } = useAuth();

  const debounceTimeoutRef = useRef<NodeJS.Timeout | null>(null);
  const typingTimeoutRef = useRef<NodeJS.Timeout | null>(null);
  const titleInputRef = useRef<HTMLInputElement | null>(null);
  const stateRef = useRef({
    isEditMode,
    hasChanges,
    isSaving,
    isTyping,
    content,
    title,
    category,
  });

  useEffect(() => {
    stateRef.current = {
      isEditMode,
      hasChanges,
      isSaving,
      isTyping,
      content,
      title,
      category,
    };
  }, [isEditMode, hasChanges, isSaving, isTyping, content, title, category]);

  const enterEditMode = useCallback(async () => {
    setIsEditMode(true);
    setTimeout(() => {
      titleInputRef.current?.focus();
    }, 100);
  }, []);

  useEffect(() => {
    if (note) {
      setTitle(note.title);
      setContent(note.content);
      setCategory(note.category);
      setCurrentNoteId(note.id);
      setHasChanges(false);
      setIsEditMode(false);

      updateLastOpened(note.id).catch(error => {
        console.error('Failed to update lastOpened:', error);
      });

      const unsubscribe = subscribeToNote(note.id, updatedNote => {
        if (updatedNote === null) {
          toaster.info({
            title: 'Muistiinpano poistettu',
            description: 'Muistiinpano on poistettu.',
          });
          onClose();
          return;
        }

        const currentState = stateRef.current;

        const isSharedNote = updatedNote.category === 'shared';

        const shouldUpdateContent = isSharedNote
          ? !currentState.isSaving && !currentState.isTyping // Prevent updates while saving or typing
          : !currentState.isEditMode ||
            (!currentState.hasChanges &&
              !currentState.isSaving &&
              !currentState.isTyping);

        if (shouldUpdateContent) {
          if (updatedNote.content !== currentState.content) {
            setContent(updatedNote.content);
          }
          if (updatedNote.title !== currentState.title) {
            setTitle(updatedNote.title);
          }
        }

        if (updatedNote.category !== currentState.category) {
          setCategory(updatedNote.category);
        }
      });

      return unsubscribe;
    } else {
      setTitle('');
      setContent('');
      setCategory(defaultCategory);
      setCurrentNoteId(null);
      setHasChanges(false);
      setIsEditMode(true);
    }
  }, [note, defaultCategory, user, onClose]);

  useEffect(() => {
    return () => {
      if (debounceTimeoutRef.current) {
        clearTimeout(debounceTimeoutRef.current);
      }
      if (typingTimeoutRef.current) {
        clearTimeout(typingTimeoutRef.current);
      }
    };
  }, []);

  const autoSave = useCallback(
    async (
      forceTitle?: string,
      forceContent?: string,
      forceCategory?: NoteCategory,
      allowViewMode?: boolean
    ) => {
      if (!user || isSaving || (!isEditMode && !allowViewMode)) {
        return;
      }

      const activeElement = document.activeElement as HTMLElement;
      const wasTitleInputFocused = activeElement === titleInputRef.current;

      setIsSaving(true);
      try {
        const currentTitle = forceTitle !== undefined ? forceTitle : title;
        const currentContent =
          forceContent !== undefined ? forceContent : content;
        const currentCategory =
          forceCategory !== undefined ? forceCategory : category;

        const noteData = {
          title: currentTitle.trim() || 'Nimetön',
          content: currentContent,
          category: currentCategory,
          createdBy: user.uid,
        };

        if (currentNoteId) {
          await updateNote(currentNoteId, noteData);
        } else {
          const newNoteId = await createNote(noteData);
          setCurrentNoteId(newNoteId);
        }

        setHasChanges(false);
      } catch (error) {
        console.error('Auto-save failed:', error);
        toaster.error({
          title: 'Virhe',
          description:
            'Automaattinen tallennus epäonnistui. Yritä tallentaa manuaalisesti.',
        });
      } finally {
        setIsSaving(false);

        if (wasTitleInputFocused && titleInputRef.current) {
          setTimeout(() => {
            titleInputRef.current?.focus();
            const input = titleInputRef.current;
            if (input) {
              const length = input.value.length;
              input.setSelectionRange(length, length);
            }
          }, 10);
        }
      }
    },
    [user, title, content, category, currentNoteId, isSaving, isEditMode]
  );

  const exitEditMode = useCallback(async () => {
    if (hasChanges && !isSaving) {
      await autoSave();
    }

    setIsEditMode(false);
  }, [hasChanges, isSaving, autoSave]);

  const handleContentChange = useCallback(
    (newContent: string) => {
      // Check if this is a checkbox change in view mode
      const isCheckboxChange =
        !isEditMode &&
        content !== newContent &&
        (newContent.includes('data-checked="true"') ||
          newContent.includes('data-checked="false"'));

      // Allow content changes in edit mode OR if it's a checkbox change in view mode
      if (!isEditMode && !isCheckboxChange) return;

      setContent(newContent);
      setHasChanges(true);

      if (isEditMode) {
        setIsTyping(true);
      }

      if (debounceTimeoutRef.current) {
        clearTimeout(debounceTimeoutRef.current);
      }
      if (typingTimeoutRef.current) {
        clearTimeout(typingTimeoutRef.current);
      }

      // Clear typing state after a short delay (only in edit mode)
      if (isEditMode) {
        typingTimeoutRef.current = setTimeout(() => {
          setIsTyping(false);
        }, 500);
      }

      // Use shorter delay for checkbox changes in view mode
      const autoSaveDelay = isCheckboxChange
        ? 100
        : category === 'shared'
          ? 400
          : 800;
      debounceTimeoutRef.current = setTimeout(() => {
        autoSave(undefined, newContent, undefined, isCheckboxChange);
      }, autoSaveDelay);
    },
    [autoSave, isEditMode, category, content]
  );

  const handleTitleChange = useCallback(
    (newTitle: string) => {
      if (!isEditMode) return;

      setTitle(newTitle);
      setHasChanges(true);
      setIsTyping(true);

      if (debounceTimeoutRef.current) {
        clearTimeout(debounceTimeoutRef.current);
      }
      if (typingTimeoutRef.current) {
        clearTimeout(typingTimeoutRef.current);
      }

      typingTimeoutRef.current = setTimeout(() => {
        setIsTyping(false);
      }, 300);

      const titleAutoSaveDelay = category === 'shared' ? 600 : 1200;
      debounceTimeoutRef.current = setTimeout(() => {
        autoSave(newTitle, undefined, undefined);
      }, titleAutoSaveDelay);
    },
    [autoSave, isEditMode, category]
  );

  const handleCategoryChange = useCallback(
    (newCategory: NoteCategory) => {
      if (!isEditMode) return;

      setCategory(newCategory);
      setHasChanges(true);

      if (debounceTimeoutRef.current) {
        clearTimeout(debounceTimeoutRef.current);
      }

      debounceTimeoutRef.current = setTimeout(() => {
        autoSave(undefined, undefined, newCategory);
      }, 500);
    },
    [autoSave, isEditMode]
  );

  const handleClose = async () => {
    if (hasChanges && !isSaving && isEditMode) {
      await autoSave();
    }

    onClose();
  };

  return (
    <DialogRoot
      open={isOpen}
      onOpenChange={e => !e.open && handleClose()}
      size={{ base: 'full', md: 'xl' }}
      motionPreset="slide-in-bottom"
    >
      <DialogContent
        maxH={{ base: '100%', md: 'calc(100vh - 2rem)' }}
        h={{ base: '100%', md: 'auto' }}
        borderRadius={{ base: 0, md: 'md' }}
        display="flex"
        flexDirection="column"
        overflow="hidden"
        className="mobile-keyboard-container"
      >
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
                  bg="gray.50"
                  borderRadius="full"
                  p={{ base: 0.5, md: 1 }}
                  width="fit-content"
                  border="1px solid"
                  borderColor="gray.200"
                >
                  <Button
                    size="xs"
                    variant={category === 'private' ? 'solid' : 'ghost'}
                    colorPalette={category === 'private' ? 'orange' : 'gray'}
                    bg={category === 'private' ? 'orange.500' : 'transparent'}
                    color={category === 'private' ? 'white' : 'gray.500'}
                    borderRadius="full"
                    onClick={() => handleCategoryChange('private')}
                    _hover={{
                      bg: category === 'private' ? 'orange.600' : 'gray.100',
                    }}
                    shadow={category === 'private' ? 'sm' : 'none'}
                    fontSize={{ base: 'xs', md: 'sm' }}
                    px={{ base: 1.5, md: 3 }}
                    py={{ base: 0.5, md: 2 }}
                    minW={{ base: '28px', md: 'auto' }}
                    h={{ base: '24px', md: 'auto' }}
                  >
                    <Box display={{ base: 'block', md: 'none' }}>
                      <Lock size={14} />
                    </Box>
                    <HStack display={{ base: 'none', md: 'flex' }} gap={1}>
                      <Lock size={10} />
                      <Text>Yksityinen</Text>
                    </HStack>
                  </Button>
                  <Button
                    size="xs"
                    variant={category === 'shared' ? 'solid' : 'ghost'}
                    colorPalette={category === 'shared' ? 'teal' : 'gray'}
                    bg={category === 'shared' ? 'teal.500' : 'transparent'}
                    color={category === 'shared' ? 'white' : 'gray.500'}
                    borderRadius="full"
                    onClick={() => handleCategoryChange('shared')}
                    _hover={{
                      bg: category === 'shared' ? 'teal.600' : 'gray.100',
                    }}
                    shadow={category === 'shared' ? 'sm' : 'none'}
                    fontSize={{ base: 'xs', md: 'sm' }}
                    px={{ base: 1.5, md: 3 }}
                    py={{ base: 0.5, md: 2 }}
                    minW={{ base: '28px', md: 'auto' }}
                    h={{ base: '24px', md: 'auto' }}
                  >
                    <Box display={{ base: 'block', md: 'none' }}>
                      <Share size={14} />
                    </Box>
                    <HStack display={{ base: 'none', md: 'flex' }} gap={1}>
                      <Share size={10} />
                      <Text>Jaettu</Text>
                    </HStack>
                  </Button>
                </HStack>
              ) : (
                <Badge
                  colorPalette={category === 'shared' ? 'teal' : 'orange'}
                  variant="solid"
                  borderRadius="full"
                  px={{ base: 2, md: 3 }}
                  py={{ base: 1, md: 2 }}
                  fontSize="xs"
                  fontWeight="medium"
                  display="flex"
                  alignItems="center"
                  gap={1}
                  height={{ base: '24px', md: '32px' }}
                >
                  {category === 'shared' ? (
                    <Share size={12} />
                  ) : (
                    <Lock size={12} />
                  )}
                  {category === 'shared' ? 'Jaettu' : 'Yksityinen'}
                </Badge>
              )}

              <HStack gap={{ base: 0, md: 2 }} flexShrink={0} align="center">
                {isSaving && <Spinner size="sm" color="blue.500" />}

                {!isEditMode && note && (
                  <Button
                    size="xs"
                    onClick={enterEditMode}
                    colorPalette="blue"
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
                    onClick={exitEditMode}
                    variant="outline"
                    colorPalette="gray"
                    borderColor="gray.300"
                    bg="white"
                    _hover={{
                      bg: 'gray.50',
                      borderColor: 'gray.400',
                    }}
                    _active={{
                      bg: 'gray.100',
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
                    bg: 'gray.100',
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
                  onChange={e => handleTitleChange(e.target.value)}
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

        <DialogBody
          pb={{ base: 6, md: 6 }}
          px={{ base: 4, md: 6 }}
          flex={1}
          display="flex"
          flexDirection="column"
          maxW="100%"
          overflowY="auto"
          overflowX="hidden"
          className="mobile-safe-area"
          css={{
            wordWrap: 'break-word',
            overflowWrap: 'break-word',
          }}
        >
          <Box
            flex={1}
            display="flex"
            flexDirection="column"
            maxW="100%"
            w="100%"
            overflowY="auto"
            overflowX="hidden"
          >
            <TipTapEditor
              content={content}
              onChange={handleContentChange}
              placeholder="Aloita kirjoittamaan muistiinpanoasi..."
              editable={isEditMode}
              isCollaborativeMode={category === 'shared' && isEditMode}
            />
          </Box>
        </DialogBody>
      </DialogContent>
    </DialogRoot>
  );
}
