import type { Editor } from '@tiptap/react';
import { toaster } from '@/components/ui/toaster-instance';
import { NoteImageError } from '@/lib/noteImage';
import { compressImageFileAsBlob } from '@/lib/noteStorage';

const STORAGE_UNAVAILABLE_MESSAGE =
  'Kuvavarasto ei ole käytössä. Kuvia ei voi lisätä.';
const STORAGE_UNAVAILABLE_TOAST_ID = 'storage-unavailable';

/**
 * Compresses image files and inserts them as block images, either at `pos`
 * (drag and drop) or at the current selection. With a storage bucket
 * configured the images are local blob URLs until the first save uploads
 * them; without a bucket a new image is rejected with a toast — only older
 * notes' base64 images may still live inline. Files that fail validation are
 * skipped with a toast.
 *
 * `pendingObjectUrls` tracks the created blob URLs so the editor can revoke
 * the ones its document no longer references (node removed, or upload failed
 * and the content was never saved).
 */
export async function insertImageFiles(
  editor: Editor,
  files: File[],
  pos?: number,
  pendingObjectUrls?: Set<string>
) {
  if (files.length === 0) return;

  const prepared = await Promise.all(
    files.map(async file => {
      try {
        const blob = await compressImageFileAsBlob(file);
        if (!blob) {
          // No storage bucket configured: reject the image instead of silently
          // storing base64 in the note document.
          return { kind: 'unavailable' as const };
        }
        // TipTapEditor revokes this blob URL when the image leaves the document.
        // react-doctor-disable-next-line react-doctor/no-create-object-url-without-revoke
        return { kind: 'ok' as const, src: URL.createObjectURL(blob) };
      } catch (error) {
        return { kind: 'error' as const, error };
      }
    })
  );

  const sources: string[] = [];
  let storageUnavailable = false;
  for (const item of prepared) {
    if (item.kind === 'unavailable') {
      storageUnavailable = true;
      continue;
    }
    if (item.kind === 'error') {
      console.error('Image insert failed:', item.error);
      toaster.error({
        title: 'Kuvan lisääminen epäonnistui',
        description:
          item.error instanceof NoteImageError
            ? item.error.message
            : 'Kuvaa ei voitu käsitellä.',
      });
      continue;
    }
    sources.push(item.src);
  }

  if (storageUnavailable) {
    if (!toaster.isVisible(STORAGE_UNAVAILABLE_TOAST_ID)) {
      toaster.error({
        id: STORAGE_UNAVAILABLE_TOAST_ID,
        title: 'Kuvavarasto ei ole käytössä',
        description: STORAGE_UNAVAILABLE_MESSAGE,
      });
    }
    return;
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
  for (const src of sources) {
    pendingObjectUrls?.add(src);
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
