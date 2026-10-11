import { Extension } from '@tiptap/core';
import { Plugin, PluginKey } from '@tiptap/pm/state';
import { Node } from '@tiptap/pm/model';
import type { EditorView } from '@tiptap/pm/view';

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
    view.state.tr.setNodeMarkup(taskItem.pos, undefined, {
      ...taskItem.node.attrs,
      checked: checkbox.checked,
    })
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
