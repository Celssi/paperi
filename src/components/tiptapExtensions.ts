import { Extension } from '@tiptap/core';
import { Plugin, PluginKey } from '@tiptap/pm/state';
import { Node } from '@tiptap/pm/model';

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

export const ReadOnlyCheckboxPlugin = Extension.create({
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
                  try {
                    let taskItemPos: number | null = null;
                    let taskItemNode: Node | null = null;

                    const clickedTaskText = taskItem.textContent?.trim() || '';

                    view.state.doc.descendants((node, pos) => {
                      if (node.type.name === 'taskItem') {
                        const nodeText = node.textContent?.trim() || '';

                        if (nodeText === clickedTaskText) {
                          taskItemPos = pos;
                          taskItemNode = node;
                          return false;
                        }
                      }
                      return true;
                    });

                    if (taskItemNode && taskItemPos !== null) {
                      const nodeAttrs = (
                        taskItemNode as Node & { attrs: { checked?: boolean } }
                      ).attrs;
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

                      setTimeout(() => {
                        const checkbox = target as HTMLInputElement;
                        checkbox.checked = newChecked;
                      }, 0);

                      event.preventDefault();
                      return true;
                    }
                  } catch {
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
