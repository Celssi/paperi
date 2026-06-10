'use client';

import { Box, HStack, IconButton, Separator } from '@chakra-ui/react';
import type { Editor } from '@tiptap/react';
import {
  List,
  ListOrdered,
  CheckSquare,
  Bold,
  Italic,
  Strikethrough,
  Undo,
  Redo,
  Link as LinkIcon,
  Trash2,
} from 'lucide-react';
import { type ReactElement, type ReactNode } from 'react';

type EditorToolbarButtonProps = {
  onClick: () => void;
  isActive?: boolean;
  children: ReactNode;
  disabled?: boolean;
  ariaLabel: string;
};

function EditorToolbarButton({
  onClick,
  isActive = false,
  children,
  disabled = false,
  ariaLabel,
}: EditorToolbarButtonProps) {
  return (
    <IconButton
      aria-label={ariaLabel}
      size="sm"
      variant={isActive ? 'solid' : 'ghost'}
      colorPalette={isActive ? 'ink' : 'gray'}
      onClick={e => {
        e.preventDefault();
        e.stopPropagation();
        onClick();
      }}
      onMouseDown={e => {
        e.preventDefault();
      }}
      disabled={disabled}
    >
      {children as ReactElement}
    </IconButton>
  );
}

type TipTapToolbarProps = {
  editor: Editor;
  onAddLink: () => void;
  onRemoveCompletedTasks: () => void;
};

export default function TipTapToolbar({
  editor,
  onAddLink,
  onRemoveCompletedTasks,
}: TipTapToolbarProps) {
  let hasCompletedTask = false;
  editor.state.doc.descendants(node => {
    if (node.type.name === 'taskItem') {
      const attrs = node.attrs as { checked?: boolean };
      if (attrs.checked === true) {
        hasCompletedTask = true;
        return false;
      }
    }
    return true;
  });

  return (
    <Box
      p={{ base: 0, md: 2 }}
      borderBottom="1px"
      borderColor="gray.200"
      flexShrink={0}
    >
      <HStack gap={{ base: 0.5, md: 1 }} wrap="wrap" justify="start">
        <EditorToolbarButton
          onClick={() => editor.chain().focus().toggleBold().run()}
          isActive={editor.isActive('bold')}
          ariaLabel="Lihavoi"
        >
          <Bold size={16} />
        </EditorToolbarButton>

        <EditorToolbarButton
          onClick={() => editor.chain().focus().toggleItalic().run()}
          isActive={editor.isActive('italic')}
          ariaLabel="Kursivoi"
        >
          <Italic size={16} />
        </EditorToolbarButton>

        <EditorToolbarButton
          onClick={() => editor.chain().focus().toggleStrike().run()}
          isActive={editor.isActive('strike')}
          ariaLabel="Yliviivaus"
        >
          <Strikethrough size={16} />
        </EditorToolbarButton>

        <EditorToolbarButton
          onClick={onAddLink}
          isActive={editor.isActive('link')}
          ariaLabel="Linkki"
        >
          <LinkIcon size={16} />
        </EditorToolbarButton>

        <Separator
          orientation="vertical"
          height={{ base: '20px', md: '24px' }}
        />

        <EditorToolbarButton
          onClick={() => editor.chain().focus().toggleBulletList().run()}
          isActive={editor.isActive('bulletList')}
          ariaLabel="Luettelomerkkeillä"
        >
          <List size={16} />
        </EditorToolbarButton>

        <EditorToolbarButton
          onClick={() => editor.chain().focus().toggleOrderedList().run()}
          isActive={editor.isActive('orderedList')}
          ariaLabel="Numeroidulla listalla"
        >
          <ListOrdered size={16} />
        </EditorToolbarButton>

        <EditorToolbarButton
          onClick={() => {
            if (editor.isActive('taskList')) {
              editor.chain().focus().liftListItem('taskItem').run();
            } else {
              editor.chain().focus().toggleTaskList().run();
            }
          }}
          isActive={editor.isActive('taskList')}
          ariaLabel="Tehtävälista"
        >
          <CheckSquare size={16} />
        </EditorToolbarButton>

        <EditorToolbarButton
          onClick={onRemoveCompletedTasks}
          ariaLabel="Poista valitut tehtävät"
          disabled={!hasCompletedTask}
        >
          <Trash2 size={16} />
        </EditorToolbarButton>

        <Separator
          orientation="vertical"
          height={{ base: '20px', md: '24px' }}
        />

        <EditorToolbarButton
          onClick={() => editor.chain().focus().undo().run()}
          disabled={!editor.can().undo()}
          ariaLabel="Kumoa"
        >
          <Undo size={16} />
        </EditorToolbarButton>

        <EditorToolbarButton
          onClick={() => editor.chain().focus().redo().run()}
          disabled={!editor.can().redo()}
          ariaLabel="Tee uudelleen"
        >
          <Redo size={16} />
        </EditorToolbarButton>
      </HStack>
    </Box>
  );
}
