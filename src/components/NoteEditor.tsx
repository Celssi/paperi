'use client';

import { Box } from '@chakra-ui/react';
import { DialogRoot, DialogContent, DialogBody } from '@/components/ui/dialog';
import { Note, NoteCategory } from '@/types';
import TipTapEditor from './TipTapEditor';
import NoteEditorHeader from './NoteEditorHeader';
import {
  getNoteEditorInitialState,
  useNoteEditor,
} from '@/hooks/useNoteEditor';

const DESKTOP_DIALOG_MAX_W = 'min(90vw, 48rem)';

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
  const {
    state,
    titleInputRef,
    enterEditMode,
    exitEditMode,
    handleContentChange,
    handleTitleChange,
    handleCategoryChange,
    handleClose,
  } = useNoteEditor(
    getNoteEditorInitialState(note, defaultCategory),
    note?.id ?? null,
    onClose
  );

  return (
    <DialogRoot
      open={isOpen}
      onOpenChange={e => !e.open && handleClose()}
      size={{ base: 'full', md: 'xl' }}
      placement="center"
      scrollBehavior="inside"
      motionPreset="slide-in-bottom"
    >
      <DialogContent
        // Same width in read and edit mode so the dialog doesn't jump when
        // toggling. Height follows content on desktop, capped by maxH.
        // size="full" sets minH 100dvh, and the xl size does not clear it,
        // so desktop must reset minH explicitly or the dialog stays full viewport.
        maxW={{ base: '100%', md: DESKTOP_DIALOG_MAX_W }}
        w="100%"
        maxH={{ base: '100%', md: 'calc(100vh - 2rem)' }}
        h={{ base: '100%', md: 'auto' }}
        minH={{ base: '100dvh', md: 'auto' }}
        borderRadius={{ base: 0, md: 'xl' }}
        shadow={{ base: 'none', md: 'xl' }}
        borderWidth={{ base: 0, md: '1px' }}
        borderColor={{ base: 'transparent', md: 'border.muted' }}
        display="flex"
        flexDirection="column"
        overflow="hidden"
        className="mobile-keyboard-container"
      >
        <NoteEditorHeader
          note={note}
          title={state.title}
          category={state.category}
          isEditMode={state.isEditMode}
          isSaving={state.isSaving}
          titleInputRef={titleInputRef}
          onTitleChange={handleTitleChange}
          onCategoryChange={handleCategoryChange}
          onEnterEditMode={enterEditMode}
          onExitEditMode={exitEditMode}
        />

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
              content={state.content}
              onChange={handleContentChange}
              placeholder="Aloita kirjoittamaan muistiinpanoasi..."
              editable={state.isEditMode}
              isCollaborativeMode={
                state.category === 'shared' && state.isEditMode
              }
            />
          </Box>
        </DialogBody>
      </DialogContent>
    </DialogRoot>
  );
}
