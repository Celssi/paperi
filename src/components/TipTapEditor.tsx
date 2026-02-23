'use client';

import { useEditor, EditorContent } from '@tiptap/react';
import StarterKit from '@tiptap/starter-kit';
import TaskList from '@tiptap/extension-task-list';
import TaskItem from '@tiptap/extension-task-item';
import BulletList from '@tiptap/extension-bullet-list';
import OrderedList from '@tiptap/extension-ordered-list';
import ListItem from '@tiptap/extension-list-item';
import Placeholder from '@tiptap/extension-placeholder';
import Link from '@tiptap/extension-link';
import { Extension } from '@tiptap/core';
import { Plugin, PluginKey } from '@tiptap/pm/state';
import { Node } from '@tiptap/pm/model';
import { Box, HStack, IconButton, Separator } from '@chakra-ui/react';
import {
  List,
  ListOrdered,
  CheckSquare,
  Bold,
  Italic,
  Underline,
  Undo,
  Redo,
  Link as LinkIcon,
  Trash2,
} from 'lucide-react';
import { useEffect, useRef, useCallback } from 'react';

const AutoLink = Extension.create({
  name: 'autoLink',

  addProseMirrorPlugins() {
    return [
      new Plugin({
        props: {
          handlePaste(view, event) {
            const text = event.clipboardData?.getData('text/plain');
            if (!text) return false;

            const urlPattern = /^(https?:\/\/[^\s]+|www\.[^\s]+)$/i;
            const trimmedText = text.trim();

            if (urlPattern.test(trimmedText)) {
              const { tr } = view.state;
              const { from, to } = view.state.selection;

              let url = trimmedText;
              if (url.startsWith('www.')) {
                url = 'https://' + url;
              }

              tr.insertText(trimmedText, from, to);

              const linkMark = view.state.schema.marks.link.create({
                href: url,
              });
              tr.addMark(from, from + trimmedText.length, linkMark);

              view.dispatch(tr);
              return true;
            }
            return false;
          },

          transformPastedText(text) {
            const urlRegex = /(https?:\/\/[^\s]+|www\.[^\s]+)/gi;

            return text.replace(urlRegex, match => {
              return match;
            });
          },

          handleDOMEvents: {
            paste(view, event) {
              setTimeout(() => {
                const { tr, selection } = view.state;
                const { from } = selection;

                const doc = view.state.doc;
                const startPos = Math.max(0, from - 100);
                const endPos = Math.min(doc.content.size, from + 100);
                const textContent = doc.textBetween(startPos, endPos);

                const urlRegex = /(https?:\/\/[^\s]+|www\.[^\s]+)/gi;
                let match;
                let newTr = tr;

                while ((match = urlRegex.exec(textContent)) !== null) {
                  const matchStartPos = startPos + match.index;
                  const matchEndPos = matchStartPos + match[0].length;

                  if (matchStartPos >= 0 && matchEndPos <= doc.content.size) {
                    const existingMarks = doc.rangeHasMark(
                      matchStartPos,
                      matchEndPos,
                      view.state.schema.marks.link
                    );

                    if (!existingMarks) {
                      let url = match[0];
                      if (url.startsWith('www.')) {
                        url = 'https://' + url;
                      }

                      const linkMark = view.state.schema.marks.link.create({
                        href: url,
                      });
                      newTr = newTr.addMark(
                        matchStartPos,
                        matchEndPos,
                        linkMark
                      );
                    }
                  }
                }

                if (newTr.steps.length > 0) {
                  view.dispatch(newTr);
                }
              }, 50);

              return false;
            },
          },
        },
      }),
    ];
  },
});

// Extension to handle read-only checkbox clicks
const ReadOnlyCheckboxPlugin = Extension.create({
  name: 'readOnlyCheckboxPlugin',

  addProseMirrorPlugins() {
    return [
      new Plugin({
        key: new PluginKey('readOnlyCheckbox'),
        props: {
          handleDOMEvents: {
            click: (view, event) => {
              if (view.editable) return false;

              const target = event.target as HTMLInputElement;

              if (target.type === 'checkbox') {
                const taskItem = target.closest('li.task-item');

                if (taskItem) {
                  // Find the exact taskItem node that matches this DOM element
                  try {
                    let taskItemPos: number | null = null;
                    let taskItemNode: Node | null = null;

                    // Get the text content of the clicked task item to match it
                    const clickedTaskText = taskItem.textContent?.trim() || '';

                    // Search through all taskItem nodes to find the one with matching text
                    view.state.doc.descendants((node, pos) => {
                      if (node.type.name === 'taskItem') {
                        const nodeText = node.textContent?.trim() || '';

                        if (nodeText === clickedTaskText) {
                          taskItemPos = pos;
                          taskItemNode = node;
                          return false; // Stop searching
                        }
                      }
                      return true; // Continue searching
                    });

                    if (taskItemNode && taskItemPos !== null) {
                      const nodeAttrs = (taskItemNode as any).attrs;
                      const newChecked = !nodeAttrs.checked;

                      const tr = view.state.tr.setNodeMarkup(
                        taskItemPos,
                        undefined,
                        {
                          ...nodeAttrs,
                          checked: newChecked,
                        }
                      );

                      view.dispatch(tr);

                      // Update the DOM checkbox state immediately
                      setTimeout(() => {
                        const checkbox = target as HTMLInputElement;
                        checkbox.checked = newChecked;
                      }, 0);

                      event.preventDefault();
                      return true;
                    }
                  } catch (e) {
                    // Continue if error
                  }
                }
              }
              return false;
            },
          },
        },
      }),
    ];
  },
});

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
  isCollaborativeMode = false,
}: TipTapEditorProps) {
  const editorRef = useRef<HTMLDivElement>(null);

  const editor = useEditor({
    immediatelyRender: false,
    autofocus: false,
    extensions: [
      StarterKit.configure({
        bulletList: false,
        orderedList: false,
        listItem: false,
        link: false, // Disable the default link extension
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
      TaskItem.configure({
        nested: true,
        HTMLAttributes: {
          class: 'task-item',
        },
      }),
      ReadOnlyCheckboxPlugin,
      Link.configure({
        openOnClick: !editable,
        HTMLAttributes: {
          class: 'editor-link',
        },
      }),
      AutoLink,
      Placeholder.configure({
        placeholder,
      }),
    ],
    content,
    editable,
    onUpdate: ({ editor, transaction }) => {
      const html = editor.getHTML();

      // In edit mode, always save changes
      if (editor.isEditable) {
        onChange?.(html);
      }
      // In read-only mode, only save if there are actual changes (steps > 0)
      else if (!editor.isEditable && transaction.steps.length > 0) {
        onChange?.(html);
      }
    },
    editorProps: {
      attributes: {
        class:
          'prose prose-sm sm:prose lg:prose-lg xl:prose-2xl focus:outline-none min-h-[200px] max-w-none',
        style:
          'height: 100%; flex: 1; display: flex; flex-direction: column; word-wrap: break-word; overflow-wrap: break-word;',
      },
    },
  });

  const lastContentRef = useRef(content);
  const isUpdatingRef = useRef(false);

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

    // Find all completed task items
    doc.descendants((node, pos) => {
      if (node.type.name === 'taskItem') {
        const attrs = node.attrs as { checked?: boolean };
        if (attrs.checked === true) {
          positionsToDelete.push({ from: pos, to: pos + node.nodeSize });
        }
      }
    });

    if (positionsToDelete.length === 0) return;

    // Delete from end to start to maintain correct positions
    positionsToDelete.sort((a, b) => b.from - a.from);

    let newTr = tr;
    for (const { from, to } of positionsToDelete) {
      newTr = newTr.delete(from, to);
    }

    if (newTr.steps.length > 0) {
      editor.view.dispatch(newTr);

      // After deletion, check for and remove empty task lists
      // Use requestAnimationFrame to ensure the DOM is updated first
      requestAnimationFrame(() => {
        const updatedDoc = editor.state.doc;
        const emptyTaskLists: Array<{ from: number; to: number }> = [];

        updatedDoc.descendants((node, pos) => {
          if (node.type.name === 'taskList') {
            // Check if the task list has any task items
            const hasTaskItems = node.content.content.some(
              child => child.type.name === 'taskItem'
            );
            if (!hasTaskItems) {
              emptyTaskLists.push({ from: pos, to: pos + node.nodeSize });
            }
          }
        });

        // Remove empty task lists from end to start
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

        // Trigger onChange to save the changes
        const html = editor.getHTML();
        onChange?.(html);
      });
    }
  }, [editor, onChange]);

  const updateContentCollaboratively = useCallback(
    (newContent: string) => {
      if (!editor || isUpdatingRef.current) return;

      const currentContent = editor.getHTML();

      if (currentContent === newContent) {
        lastContentRef.current = newContent;
        return;
      }

      // In collaborative mode, be more conservative about updates to prevent conflicts
      if (isCollaborativeMode && editor.isFocused) {
        // Only update if the change is significant (more than just cursor position changes)
        // This prevents minor formatting changes from overwriting user input
        const currentText = editor.getText();

        // Create a temporary editor to get the text of the new content
        const tempDiv = document.createElement('div');
        tempDiv.innerHTML = newContent;
        const newText = tempDiv.textContent || tempDiv.innerText || '';

        // If the text content is substantially different, it's likely a real collaboration update
        const textDifference = Math.abs(currentText.length - newText.length);
        const significantChange =
          textDifference > 5 ||
          (textDifference > 0 &&
            Math.abs(currentText.length - newText.length) /
              Math.max(currentText.length, 1) >
              0.1);

        if (significantChange) {
          isUpdatingRef.current = true;

          const { from, to } = editor.state.selection;

          editor.commands.setContent(newContent, { emitUpdate: false });

          setTimeout(() => {
            try {
              const docSize = editor.state.doc.content.size;
              const safeFrom = Math.min(from, docSize);
              const safeTo = Math.min(to, docSize);

              editor.commands.setTextSelection({ from: safeFrom, to: safeTo });
            } catch (error) {
              console.warn('Could not restore selection:', error);
              editor.commands.focus();
            }
            isUpdatingRef.current = false;
          }, 0);
        }
      } else if (!editor.isFocused) {
        isUpdatingRef.current = true;
        editor.commands.setContent(newContent);
        isUpdatingRef.current = false;
      }

      lastContentRef.current = newContent;
    },
    [editor, isCollaborativeMode]
  );

  useEffect(() => {
    if (editor && content !== lastContentRef.current) {
      updateContentCollaboratively(content);
    }
  }, [content, editor, updateContentCollaboratively]);

  // Handle editable state changes
  useEffect(() => {
    if (editor) {
      editor.setEditable(editable);
    }
  }, [editor, editable]);

  if (!editor) {
    return null;
  }

  const ToolbarButton = ({
    onClick,
    isActive = false,
    children,
    disabled = false,
    ariaLabel,
  }: {
    onClick: () => void;
    isActive?: boolean;
    children: React.ReactNode;
    disabled?: boolean;
    ariaLabel: string;
  }) => (
    <IconButton
      aria-label={ariaLabel}
      size="sm"
      variant={isActive ? 'solid' : 'ghost'}
      colorPalette={isActive ? 'blue' : 'gray'}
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
      {children as React.ReactElement}
    </IconButton>
  );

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
        <Box
          p={{ base: 0, md: 2 }}
          borderBottom="1px"
          borderColor="gray.200"
          flexShrink={0}
        >
          <HStack gap={{ base: 0.5, md: 1 }} wrap="wrap" justify="start">
            <ToolbarButton
              onClick={() => editor.chain().focus().toggleBold().run()}
              isActive={editor.isActive('bold')}
              ariaLabel="Lihavoi"
            >
              <Bold size={16} />
            </ToolbarButton>

            <ToolbarButton
              onClick={() => editor.chain().focus().toggleItalic().run()}
              isActive={editor.isActive('italic')}
              ariaLabel="Kursivoi"
            >
              <Italic size={16} />
            </ToolbarButton>

            <ToolbarButton
              onClick={() => editor.chain().focus().toggleStrike().run()}
              isActive={editor.isActive('strike')}
              ariaLabel="Yliviivaus"
            >
              <Underline size={16} />
            </ToolbarButton>

            <ToolbarButton
              onClick={addLink}
              isActive={editor.isActive('link')}
              ariaLabel="Linkki"
            >
              <LinkIcon size={16} />
            </ToolbarButton>

            <Separator
              orientation="vertical"
              height={{ base: '20px', md: '24px' }}
            />

            <ToolbarButton
              onClick={() => editor.chain().focus().toggleBulletList().run()}
              isActive={editor.isActive('bulletList')}
              ariaLabel="Luettelomerkkeillä"
            >
              <List size={16} />
            </ToolbarButton>

            <ToolbarButton
              onClick={() => editor.chain().focus().toggleOrderedList().run()}
              isActive={editor.isActive('orderedList')}
              ariaLabel="Numeroidulla listalla"
            >
              <ListOrdered size={16} />
            </ToolbarButton>

            <ToolbarButton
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
            </ToolbarButton>

            <ToolbarButton
              onClick={removeCompletedTasks}
              ariaLabel="Poista valitut tehtävät"
              disabled={(() => {
                let hasCompletedTask = false;
                editor.state.doc.descendants(node => {
                  if (node.type.name === 'taskItem') {
                    const attrs = node.attrs as { checked?: boolean };
                    if (attrs.checked === true) {
                      hasCompletedTask = true;
                      return false; // Stop searching
                    }
                  }
                  return true; // Continue searching
                });
                return !hasCompletedTask;
              })()}
            >
              <Trash2 size={16} />
            </ToolbarButton>

            <Separator
              orientation="vertical"
              height={{ base: '20px', md: '24px' }}
            />

            <ToolbarButton
              onClick={() => editor.chain().focus().undo().run()}
              disabled={!editor.can().undo()}
              ariaLabel="Kumoa"
            >
              <Undo size={16} />
            </ToolbarButton>

            <ToolbarButton
              onClick={() => editor.chain().focus().redo().run()}
              disabled={!editor.can().redo()}
              ariaLabel="Tee uudelleen"
            >
              <Redo size={16} />
            </ToolbarButton>
          </HStack>
        </Box>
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
        <EditorContent
          editor={editor}
          className="tiptap-editor-content"
          style={{
            flex: 1,
            display: 'flex',
            flexDirection: 'column',
            minHeight: 0,
            height: '100%',
            maxWidth: '100%',
            width: '100%',
            overflowY: 'auto',
            overflowX: 'hidden',
            wordWrap: 'break-word',
            overflowWrap: 'break-word',
            wordBreak: 'break-word',
          }}
        />
      </Box>
    </Box>
  );
}
