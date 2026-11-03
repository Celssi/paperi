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
import { useLayoutEffect, useRef, useCallback, useMemo } from 'react';
import {
  AutoLink,
  MobileSafeTaskItem,
  ReadOnlyCheckboxPlugin,
  READ_ONLY_TOGGLE_META,
} from './tiptapExtensions';
import TipTapToolbar from './TipTapToolbar';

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
  const initialContentRef = useRef(content);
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
      AutoLink,
      Placeholder.configure({
        placeholder,
      }),
    ],
    [placeholder]
  );

  const editorProps = useMemo(
    () => ({
      attributes: {
        class:
          'prose prose-sm sm:prose lg:prose-lg xl:prose-2xl focus:outline-none min-h-[200px] max-w-none',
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
    []
  );

  const editor = useEditor({
    immediatelyRender: false,
    autofocus: false,
    extensions,
    content: initialContentRef.current,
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

    if (editor.isActive('link')) {
      editor.chain().focus().extendMarkRange('link').unsetLink().run();
      return;
    }

    const { from, to } = editor.state.selection;
    const selectedText = editor.state.doc.textBetween(from, to);

    if (!selectedText) {
      const url = window.prompt('Syötä URL-osoite:');
      if (url) {
        editor.chain().focus().setLink({ href: url }).run();
      }
      return;
    }

    const urlPattern = /^(https?:\/\/[^\s]+|www\.[^\s]+)$/i;

    if (urlPattern.test(selectedText.trim())) {
      let url = selectedText.trim();
      if (url.startsWith('www.')) {
        url = 'https://' + url;
      }
      editor.chain().focus().setLink({ href: url }).run();
    } else {
      const url = window.prompt(
        'Syötä URL-osoite tekstille "' + selectedText + '":'
      );
      if (url) {
        let finalUrl = url;
        if (finalUrl.startsWith('www.')) {
          finalUrl = 'https://' + finalUrl;
        }
        editor.chain().focus().setLink({ href: finalUrl }).run();
      }
    }
  }, [editor]);

  const removeCompletedTasks = useCallback(() => {
    if (!editor) return;

    const { tr, doc } = editor.state;
    const positionsToDelete: Array<{ from: number; to: number }> = [];

    doc.descendants((node, pos) => {
      if (node.type.name === 'taskItem') {
        const attrs = node.attrs as { checked?: boolean };
        if (attrs.checked === true) {
          positionsToDelete.push({ from: pos, to: pos + node.nodeSize });
        }
      }
    });

    if (positionsToDelete.length === 0) return;

    positionsToDelete.sort((a, b) => b.from - a.from);

    let newTr = tr;
    for (const { from, to } of positionsToDelete) {
      newTr = newTr.delete(from, to);
    }

    if (newTr.steps.length > 0) {
      editor.view.dispatch(newTr);

      requestAnimationFrame(() => {
        const updatedDoc = editor.state.doc;
        const emptyTaskLists: Array<{ from: number; to: number }> = [];

        updatedDoc.descendants((node, pos) => {
          if (node.type.name === 'taskList') {
            const hasTaskItems = node.content.content.some(
              child => child.type.name === 'taskItem'
            );
            if (!hasTaskItems) {
              emptyTaskLists.push({ from: pos, to: pos + node.nodeSize });
            }
          }
        });

        if (emptyTaskLists.length > 0) {
          emptyTaskLists.sort((a, b) => b.from - a.from);
          let finalTr = editor.state.tr;
          for (const { from, to } of emptyTaskLists) {
            finalTr = finalTr.delete(from, to);
          }

          if (finalTr.steps.length > 0) {
            editor.view.dispatch(finalTr);
          }
        }

        const html = editor.getHTML();
        lastContentRef.current = html;
        onChangeRef.current?.(html);
      });
    }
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
    [editor]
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
      border="1px"
      borderColor="gray.200"
      borderRadius="md"
      bg="white"
      display="flex"
      flexDirection="column"
      flex={1}
      minH={0}
      className="mobile-keyboard-aware"
    >
      {editable && (
        <TipTapToolbar
          editor={editor}
          onAddLink={addLink}
          onRemoveCompletedTasks={removeCompletedTasks}
        />
      )}

      <Box
        flex={1}
        display="flex"
        flexDirection="column"
        minH={0}
        position="relative"
        overflowY="auto"
        overflowX="hidden"
        maxW="100%"
        w="100%"
        css={{
          wordWrap: 'break-word',
          overflowWrap: 'break-word',
          wordBreak: 'break-word',
        }}
      >
        <EditorContent editor={editor} className="tiptap-editor-content" />
      </Box>
    </Box>
  );
}
