import type { Editor } from '@tiptap/react';

export function addEditorLink(editor: Editor) {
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
    return;
  }

  const url = window.prompt(
    'Syötä URL-osoite tekstille "' + selectedText + '":'
  );
  if (!url) return;
  const finalUrl = url.startsWith('www.') ? 'https://' + url : url;
  editor.chain().focus().setLink({ href: finalUrl }).run();
}

export function removeCompletedTasks(
  editor: Editor,
  onChange?: (html: string) => void
) {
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

  if (newTr.steps.length === 0) return;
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

    onChange?.(editor.getHTML());
  });
}
