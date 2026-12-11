import { Extension, mergeAttributes } from '@tiptap/core';
import TaskItem from '@tiptap/extension-task-item';
import Image from '@tiptap/extension-image';
import { Plugin, PluginKey } from '@tiptap/pm/state';
import { Node } from '@tiptap/pm/model';
import type { EditorView } from '@tiptap/pm/view';
import {
  isAllowedImageDataUrl,
  isBlobImageSource,
} from '@/lib/noteImage';

/** Transaction meta set only when the user toggles a task box in view mode. */
export const READ_ONLY_TOGGLE_META = 'paperiReadOnlyToggle';

const TASK_CHECKBOX_LABEL = 'Tehtävän valintaruutu';
const VISUALLY_HIDDEN_STYLE =
  'position:absolute;width:1px;height:1px;padding:0;margin:-1px;overflow:hidden;clip:rect(0,0,0,0);white-space:nowrap;border:0';

function isTouchDevice() {
  return (
    typeof window !== 'undefined' &&
    ('ontouchstart' in window || navigator.maxTouchPoints > 0)
  );
}

/**
 * Stock TipTap TaskItem rewrites checkbox aria-label / sibling textContent on
 * every keystroke (label includes node.textContent). On Android Gboard that
 * sibling mutation resets the IME to sentence-start caps after each letter.
 */
export const MobileSafeTaskItem = TaskItem.extend({
  addNodeView() {
    return ({ node, HTMLAttributes, getPos, editor }) => {
      const listItem = document.createElement('li');
      const checkboxWrapper = document.createElement('label');
      const checkboxStyler = document.createElement('span');
      const checkbox = document.createElement('input');
      const content = document.createElement('div');

      checkboxStyler.style.cssText = VISUALLY_HIDDEN_STYLE;
      checkboxStyler.textContent = TASK_CHECKBOX_LABEL;
      checkboxWrapper.contentEditable = 'false';
      checkbox.type = 'checkbox';
      checkbox.setAttribute('aria-label', TASK_CHECKBOX_LABEL);

      checkbox.addEventListener('mousedown', event => event.preventDefault());
      checkbox.addEventListener('change', event => {
        if (!editor.isEditable && !this.options.onReadOnlyChecked) {
          checkbox.checked = !checkbox.checked;
          return;
        }

        const { checked } = event.target as HTMLInputElement;

        if (editor.isEditable && typeof getPos === 'function') {
          const chain = editor.chain();
          // Avoid popping the soft keyboard when only toggling the box.
          if (!isTouchDevice()) {
            chain.focus(undefined, { scrollIntoView: false });
          }
          chain
            .command(({ tr }) => {
              const position = getPos();
              if (typeof position !== 'number') return false;
              const currentNode = tr.doc.nodeAt(position);
              tr.setNodeMarkup(position, undefined, {
                ...currentNode?.attrs,
                checked,
              });
              return true;
            })
            .run();
        }

        if (!editor.isEditable && this.options.onReadOnlyChecked) {
          if (!this.options.onReadOnlyChecked(node, checked)) {
            checkbox.checked = !checkbox.checked;
          }
        }
      });

      Object.entries(this.options.HTMLAttributes).forEach(([key, value]) => {
        listItem.setAttribute(key, String(value));
      });

      listItem.dataset.checked = String(node.attrs.checked);
      checkbox.checked = Boolean(node.attrs.checked);

      checkboxWrapper.append(checkbox, checkboxStyler);
      listItem.append(checkboxWrapper, content);

      Object.entries(
        mergeAttributes(this.options.HTMLAttributes, HTMLAttributes)
      ).forEach(([key, value]) => {
        if (value == null) return;
        listItem.setAttribute(key, String(value));
      });

      return {
        dom: listItem,
        contentDOM: content,
        update: updatedNode => {
          if (updatedNode.type !== this.type) return false;

          // Only touch sibling DOM when checked changes. Text edits must not
          // mutate the checkbox label or Android caps sticks after every letter.
          const checked = Boolean(updatedNode.attrs.checked);
          if (checkbox.checked !== checked) {
            checkbox.checked = checked;
          }
          if (listItem.dataset.checked !== String(checked)) {
            listItem.dataset.checked = String(checked);
          }

          return true;
        },
      };
    };
  },
});

/**
 * Block image in the note HTML. New images are local blob URLs (or Storage
 * download URLs once migrated); older notes may still hold base64 data URLs,
 * which are parsed too. Any other source is rejected, so pasted web content
 * cannot hotlink external images and SVG never gets in. The `![alt](url)`
 * input rule is disabled for the same reason.
 */
export const NoteImage = Image.extend({
  parseHTML() {
    return [
      {
        tag: 'img[src]',
        getAttrs: element => {
          const src = (element as HTMLElement).getAttribute('src');
          if (!src) return false;
          // Blob URLs look like `blob:https://origin/uuid`; only the scheme
          // prefix is fixed, so match it alone (see isBlobImageSource).
          if (
            isBlobImageSource(src) ||
            /^https?:\/\//i.test(src) ||
            isAllowedImageDataUrl(src)
          ) {
            return null;
          }
          return false;
        },
      },
    ];
  },
  addInputRules() {
    return [];
  },
});

function imageFilesFrom(list: FileList | null | undefined): File[] {
  if (!list) return [];
  return Array.from(list).filter(file => file.type.startsWith('image/'));
}

type ImageFileHandlerOptions = {
  /** `pos` is the drop position; omitted for paste (insert at selection). */
  onFiles: ((files: File[], pos?: number) => void) | null;
};

/** Routes pasted and dropped image files to the editor's image pipeline. */
export const ImageFileHandler = Extension.create<ImageFileHandlerOptions>({
  name: 'imageFileHandler',

  addOptions() {
    return { onFiles: null };
  },

  addProseMirrorPlugins() {
    const { onFiles } = this.options;
    return [
      new Plugin({
        key: new PluginKey('imageFileHandler'),
        props: {
          handlePaste(view, event) {
            if (!onFiles || !view.editable) return false;
            const files = imageFilesFrom(event.clipboardData?.files);
            if (files.length === 0) return false;
            event.preventDefault();
            onFiles(files);
            return true;
          },
          handleDrop(view, event, _slice, moved) {
            if (!onFiles || !view.editable || moved) return false;
            const files = imageFilesFrom(event.dataTransfer?.files);
            if (files.length === 0) return false;
            event.preventDefault();
            const pos = view.posAtCoords({
              left: event.clientX,
              top: event.clientY,
            })?.pos;
            onFiles(files, pos);
            return true;
          },
        },
      }),
    ];
  },
});

export const AutoLink = Extension.create({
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

type TaskItemViewDesc = {
  node: Node | null;
  posBefore: number;
};

function taskItemFromCheckbox(view: EditorView, target: EventTarget | null) {
  if (!(target instanceof HTMLInputElement) || target.type !== 'checkbox') {
    return null;
  }

  const listItem = target.closest('li');
  if (!listItem || !view.dom.contains(listItem)) return null;

  const desc = (listItem as HTMLElement & { pmViewDesc?: TaskItemViewDesc })
    .pmViewDesc;
  if (desc?.node?.type.name === 'taskItem') {
    return { pos: desc.posBefore, node: desc.node };
  }

  try {
    const pos = view.posAtDOM(listItem, 0);
    const $pos = view.state.doc.resolve(pos);
    for (let depth = $pos.depth; depth > 0; depth -= 1) {
      const node = $pos.node(depth);
      if (node.type.name === 'taskItem') {
        return { pos: $pos.before(depth), node };
      }
    }
  } catch {
    return null;
  }

  return null;
}

function syncReadOnlyCheckbox(view: EditorView, event: Event) {
  if (view.editable) return false;

  const taskItem = taskItemFromCheckbox(view, event.target);
  if (!taskItem) return false;

  const checkbox = event.target as HTMLInputElement;
  if (taskItem.node.attrs.checked === checkbox.checked) return true;

  view.dispatch(
    view.state.tr
      .setNodeMarkup(taskItem.pos, undefined, {
        ...taskItem.node.attrs,
        checked: checkbox.checked,
      })
      .setMeta(READ_ONLY_TOGGLE_META, true)
  );

  return true;
}

export const ReadOnlyCheckboxPlugin = Extension.create({
  name: 'readOnlyCheckboxPlugin',

  addProseMirrorPlugins() {
    return [
      new Plugin({
        key: new PluginKey('readOnlyCheckbox'),
        view(editorView) {
          // TipTap cancels the checkbox mousedown and then reverts the change
          // while the editor is read-only. Capture both events first so the
          // box can toggle and the document keeps that state.
          const onMouseDown = (event: Event) => {
            if (editorView.editable) return;
            if (!taskItemFromCheckbox(editorView, event.target)) return;
            event.stopPropagation();
          };

          const onChange = (event: Event) => {
            if (!syncReadOnlyCheckbox(editorView, event)) return;
            event.stopPropagation();
          };

          editorView.dom.addEventListener('mousedown', onMouseDown, true);
          editorView.dom.addEventListener('change', onChange, true);

          return {
            destroy() {
              editorView.dom.removeEventListener(
                'mousedown',
                onMouseDown,
                true
              );
              editorView.dom.removeEventListener('change', onChange, true);
            },
          };
        },
      }),
    ];
  },
});
