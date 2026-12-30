'use client';

import { useEditor, EditorContent } from '@tiptap/react';
import StarterKit from '@tiptap/starter-kit';
import TaskList from '@tiptap/extension-task-list';
import BulletList from '@tiptap/extension-bullet-list';
import OrderedList from '@tiptap/extension-ordered-list';
import ListItem from '@tiptap/extension-list-item';
import Placeholder from '@tiptap/extension-placeholder';
import Link from '@tiptap/extension-link';
import { Box } from '@chakra-ui/react';
import { useLayoutEffect, useRef, useCallback, useMemo, useState } from 'react';
import {
  AutoLink,
  ImageFileHandler,
  MobileSafeTaskItem,
  NoteImage,
  ReadOnlyCheckboxPlugin,
  READ_ONLY_TOGGLE_META,
} from './tiptapExtensions';
import TipTapToolbar from './TipTapToolbar';
import { addEditorLink, insertImageFiles, removeCompletedTasks } from './tiptapCommands';
import { getNoteStorage } from '@/lib/firebase';
import { findBlobImageSources } from '@/lib/noteImage';

let insertImagesImpl: (files: File[], pos?: number) => void = () => {};

function insertImagesFromEditor(files: File[], pos?: number) {
  insertImagesImpl(files, pos);
}

interface TipTapEditorProps {
  content?: string;
  onChange?: (content: string) => void;
  placeholder?: string;
  editable?: boolean;
  isCollaborativeMode?: boolean;
}

export default function TipTapEditor({
  content = '',
  onChange,
  placeholder = 'Aloita kirjoittamaan...',
  editable = true,
}: TipTapEditorProps) {
  const editorRef = useRef<HTMLDivElement>(null);
  const lastContentRef = useRef(content);
  const isUpdatingRef = useRef(false);
  const onChangeRef = useRef(onChange);
  const pendingContentRef = useRef(content);
  // useEditor compares options by reference; live `content` must not be in
  // options or every keystroke calls setOptions/setProps and sticky-shifts
  // the mobile keyboard (seen on Android Gboard; same path can hit iOS).
  // Initial editor content is captured once and never replaced.
  // oxlint-disable-next-line eslint/no-unused-vars -- setter is required by hook-use-state naming
  const [initialContent, setInitialContent] = useState(content);
  // Blob URL objects must be revoked once the editor content no longer
  // references them, otherwise closing the editor leaks memory.
  const pendingObjectUrlsRef = useRef<Set<string>>(new Set());
  const updateContentRef = useRef<(newContent: string) => boolean>(() => false);
  useLayoutEffect(() => {
    onChangeRef.current = onChange;
  }, [onChange]);

  useLayoutEffect(() => {
    pendingContentRef.current = content;
  }, [content]);

  const extensions = useMemo(
    () => [
      StarterKit.configure({
        bulletList: false,
        orderedList: false,
        listItem: false,
        link: false,
      }),
      BulletList.configure({
        HTMLAttributes: {
          class: 'bullet-list',
        },
      }),
      OrderedList.configure({
        HTMLAttributes: {
          class: 'ordered-list',
        },
      }),
      ListItem,
      TaskList.configure({
        HTMLAttributes: {
          class: 'task-list',
        },
      }),
      MobileSafeTaskItem.configure({
        nested: true,
        HTMLAttributes: {
          class: 'task-item',
        },
        onReadOnlyChecked: () => true,
      }),
      ReadOnlyCheckboxPlugin,
      Link.configure({
        // Click handling is CSS pointer-events based on contenteditable.
        openOnClick: false,
        HTMLAttributes: {
          class: 'editor-link',
        },
      }),
      NoteImage.configure({
        inline: false,
        // Blob URLs are only used when a storage bucket is configured, so
        // base64 stays rejected to keep pasted web content from hotlinking.
        allowBase64: getNoteStorage() === null,
        HTMLAttributes: {
          class: 'note-image',
        },
      }),
      // Before AutoLink so pasted image files never reach the text handler.
      ImageFileHandler.configure({
        onFiles: insertImagesFromEditor,
      }),
      AutoLink,
      Placeholder.configure({
        placeholder,
      }),
    ],
    [placeholder],
  );

  const editorProps = useMemo(
    () => ({
      attributes: {
        class: 'prose prose-sm sm:prose lg:prose-lg xl:prose-2xl focus:outline-none min-h-[200px] max-w-none',
        style:
          'height: 100%; flex: 1; display: flex; flex-direction: column; word-wrap: break-word; overflow-wrap: break-word;',
        // Keep sentence caps; without a stable attr Android Gboard often sticks
        // on shift after ProseMirror selection/DOM updates.
        autocapitalize: 'sentences',
        autocorrect: 'on',
        autocomplete: 'off',
        spellcheck: 'true',
      },
    }),
    [],
  );

  const editor = useEditor({
    immediatelyRender: false,
    autofocus: false,
    extensions,
    content: initialContent,
    editable,
    onUpdate: ({ editor: ed, transaction }) => {
      const html = ed.getHTML();
      lastContentRef.current = html;

      // Only real document edits may reach autosave. setEditable() and
      // schema/plugin normalisation fire updates without user intent, and
      // saving those bumped updatedAt just by opening a note.
      if (!transaction.docChanged) return;

      if (ed.isEditable) {
        onChangeRef.current?.(html);
      } else if (transaction.getMeta(READ_ONLY_TOGGLE_META)) {
        onChangeRef.current?.(html);
      }
    },
    editorProps,
  });

  const addLink = useCallback(() => {
    if (!editor) return;
    addEditorLink(editor);
  }, [editor]);

  const addImages = useCallback(
    (files: File[], pos?: number) => {
      if (!editor) return;
      void insertImageFiles(editor, files, pos, pendingObjectUrlsRef.current);
    },
    [editor],
  );

  useLayoutEffect(() => {
    insertImagesImpl = addImages;
    return () => {
      insertImagesImpl = () => {};
    };
  }, [addImages]);

  // Release blob URLs the document no longer references. Blob URLs keep the
  // image bytes in memory (and, for an unsaved insert, in Storage terms are
  // pure waste), so every dropped image URL is revoked right after the
  // change that removed it.
  useLayoutEffect(() => {
    if (!editor) return;

    const pending = pendingObjectUrlsRef.current;

    const releaseUnusedBlobUrls = () => {
      if (pending.size === 0) return;
      const inDocument = new Set(findBlobImageSources(editor.getHTML()));
      for (const src of pending) {
        if (!inDocument.has(src)) {
          URL.revokeObjectURL(src);
          pending.delete(src);
        }
      }
    };

    editor.on('update', releaseUnusedBlobUrls);
    editor.on('selectionUpdate', releaseUnusedBlobUrls);

    return () => {
      editor.off('update', releaseUnusedBlobUrls);
      editor.off('selectionUpdate', releaseUnusedBlobUrls);
      // The editor's document is going away with it: anything still
      // referenced by it would otherwise leak its image bytes.
      for (const src of pending) {
        URL.revokeObjectURL(src);
      }
      pending.clear();
    };
  }, [editor]);

  const clearCompletedTasks = useCallback(() => {
    if (!editor) return;
    removeCompletedTasks(editor, (html) => {
      lastContentRef.current = html;
      onChangeRef.current?.(html);
    });
  }, [editor]);

  const updateContentCollaboratively = useCallback(
    (newContent: string) => {
      if (!editor || isUpdatingRef.current) return false;
      // Remounting selection while composing or focused sticky-shifts Gboard.
      if (editor.view.composing) return false;

      const currentContent = editor.getHTML();

      if (currentContent === newContent) {
        lastContentRef.current = newContent;
        return false;
      }

      // While the user is typing, skip remote setContent; apply on next blur/sync.
      if (editor.isFocused) {
        return false;
      }

      isUpdatingRef.current = true;
      editor.commands.setContent(newContent, { emitUpdate: false });
      isUpdatingRef.current = false;
      lastContentRef.current = newContent;
      return true;
    },
    [editor],
  );

  useLayoutEffect(() => {
    updateContentRef.current = updateContentCollaboratively;
  }, [updateContentCollaboratively]);

  useLayoutEffect(() => {
    if (editor && editor.isEditable !== editable) {
      editor.setEditable(editable);
    }
  }, [editor, editable]);

  useLayoutEffect(() => {
    if (!editor || content === lastContentRef.current) return;
    updateContentCollaboratively(content);
  }, [content, editor, updateContentCollaboratively]);

  // Apply deferred remote updates after the user leaves the editor.
  useLayoutEffect(() => {
    if (!editor) return;

    const onBlur = () => {
      const pending = pendingContentRef.current;
      if (pending !== lastContentRef.current) {
        updateContentRef.current(pending);
      }
    };

    editor.on('blur', onBlur);
    return () => {
      editor.off('blur', onBlur);
    };
  }, [editor]);

  if (!editor) {
    return null;
  }

  return (
    <Box
      ref={editorRef}
      border='1px'
      borderColor='border'
      borderRadius='md'
      bg='bg'
      display='flex'
      flexDirection='column'
      flex={1}
      minH={0}
      className='mobile-keyboard-aware'
    >
      {editable && (
        <TipTapToolbar
          editor={editor}
          onAddLink={addLink}
          onAddImages={addImages}
          onRemoveCompletedTasks={clearCompletedTasks}
        />
      )}

      <Box
        flex={1}
        display='flex'
        flexDirection='column'
        minH={0}
        position='relative'
        overflowY='auto'
        overflowX='hidden'
        maxW='100%'
        w='100%'
        css={{
          wordWrap: 'break-word',
          overflowWrap: 'break-word',
          wordBreak: 'break-word',
        }}
      >
        <EditorContent editor={editor} className='tiptap-editor-content' />
      </Box>
    </Box>
  );
}
