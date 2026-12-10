import type { Editor } from '@tiptap/react';
import { toaster } from '@/components/ui/toaster-instance';
import {
  NoteImageError,
  canInsertImage,
  compressImageFile,
  imageHtmlByteSize,
  utf8ByteLength,
} from '@/lib/noteImage';
import { compressImageFileAsBlob } from '@/lib/noteStorage';

const IMAGE_TOO_LARGE_MESSAGE =
  'Muistiinpano kasvaisi liian suureksi. Poista kuvia tai jaa sisältö useampaan muistiinpanoon.';

/**
 * Compresses image files and inserts them as block images, either at `pos`
 * (drag and drop) or at the current selection. With a storage bucket
 * configured the images are local blob URLs until the first save uploads
 * them; without a bucket they fall back to inline base64 data URLs. Files
 * that fail validation or would push the note past the size limit are
 * skipped with a toast.
 */
export async function insertImageFiles(
  editor: Editor,
  files: File[],
  pos?: number
) {
  if (files.length === 0) return;

  const sources: string[] = [];
  let contentBytes = utf8ByteLength(editor.getHTML());
  let tooLarge = false;

  for (const file of files) {
    try {
      const blob = await compressImageFileAsBlob(file);
      if (!blob) {
        // No storage bucket: keep the old inline base64 behaviour.
        const src = await compressImageFile(file);
        if (!canInsertImage(contentBytes, src)) {
          tooLarge = true;
          continue;
        }
        contentBytes += imageHtmlByteSize(src);
        sources.push(src);
        continue;
      }

      const src = URL.createObjectURL(blob);
      sources.push(src);
    } catch (error) {
      console.error('Image insert failed:', error);
      toaster.error({
        title: 'Kuvan lisääminen epäonnistui',
        description:
          error instanceof NoteImageError
            ? error.message
            : 'Kuvaa ei voitu käsitellä.',
      });
    }
  }

  if (tooLarge) {
    toaster.error({
      title: 'Kuva on liian suuri',
      description: IMAGE_TOO_LARGE_MESSAGE,
    });
  }

  if (sources.length === 0 || editor.isDestroyed || !editor.isEditable) {
    return;
  }

  const nodes = sources.map(src => ({ type: 'image', attrs: { src } }));
  if (pos === undefined) {
    editor.chain().focus().insertContent(nodes).run();
  } else {
    const at = Math.min(Math.max(0, pos), editor.state.doc.content.size);
    editor.chain().focus().insertContentAt(at, nodes).run();
  }
}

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
