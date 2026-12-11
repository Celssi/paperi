'use client';

import {
  useReducer,
  useCallback,
  useRef,
  useEffect,
  useLayoutEffect,
} from 'react';
import { toaster } from '@/components/ui/toaster-instance';
import { useAuth } from '@/context/AuthContext';
import { Note, NoteCategory } from '@/types';
import {
  createNote,
  updateNote,
  subscribeToNote,
  updateLastOpened,
  createNoteWithId,
} from '@/lib/firestore';
import {
  MAX_SAVEABLE_NOTE_BYTES,
  findBlobImageSources,
  findDataImageSources,
  noteByteSize,
  replaceImageSources,
} from '@/lib/noteImage';
import {
  generateImageId,
  deleteUploadedImages,
  uploadNoteImage,
} from '@/lib/noteStorage';
import { getNoteStorage } from '@/lib/firebase';

const NOTE_TOO_LARGE_TOAST_ID = 'note-too-large';

type EditorState = {
  title: string;
  content: string;
  category: NoteCategory;
  currentNoteId: string | null;
  hasChanges: boolean;
  isEditMode: boolean;
  isSaving: boolean;
};

type EditorAction =
  | { type: 'SET_TITLE'; title: string }
  | { type: 'SET_CONTENT'; content: string }
  | { type: 'SET_CATEGORY'; category: NoteCategory }
  | { type: 'SET_CURRENT_NOTE_ID'; id: string }
  | { type: 'SET_HAS_CHANGES'; hasChanges: boolean }
  | { type: 'SET_IS_EDIT_MODE'; isEditMode: boolean }
  | { type: 'SET_IS_SAVING'; isSaving: boolean }
  | {
      type: 'SYNC_REMOTE';
      title?: string;
      content?: string;
      category?: NoteCategory;
    }
  | { type: 'SAVE_COMPLETE' };

export function getNoteEditorInitialState(
  note: Note | null | undefined,
  defaultCategory: NoteCategory
): EditorState {
  if (note) {
    return {
      title: note.title,
      content: note.content,
      category: note.category,
      currentNoteId: note.id,
      hasChanges: false,
      isEditMode: false,
      isSaving: false,
    };
  }
  return {
    title: '',
    content: '',
    category: defaultCategory,
    currentNoteId: null,
    hasChanges: false,
    isEditMode: true,
    isSaving: false,
  };
}

function editorReducer(state: EditorState, action: EditorAction): EditorState {
  switch (action.type) {
    case 'SET_TITLE':
      return { ...state, title: action.title };
    case 'SET_CONTENT':
      return { ...state, content: action.content };
    case 'SET_CATEGORY':
      return { ...state, category: action.category };
    case 'SET_CURRENT_NOTE_ID':
      return { ...state, currentNoteId: action.id };
    case 'SET_HAS_CHANGES':
      return { ...state, hasChanges: action.hasChanges };
    case 'SET_IS_EDIT_MODE':
      return { ...state, isEditMode: action.isEditMode };
    case 'SET_IS_SAVING':
      return { ...state, isSaving: action.isSaving };
    case 'SYNC_REMOTE':
      return {
        ...state,
        ...(action.title !== undefined ? { title: action.title } : {}),
        ...(action.content !== undefined ? { content: action.content } : {}),
        ...(action.category !== undefined ? { category: action.category } : {}),
      };
    case 'SAVE_COMPLETE':
      return { ...state, hasChanges: false, isSaving: false };
    default:
      return state;
  }
}

export function useNoteEditor(
  initialState: EditorState,
  noteId: string | null,
  onClose: () => void
) {
  const [state, dispatch] = useReducer(editorReducer, initialState);
  const { user } = useAuth();

  const debounceTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const typingTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const titleInputRef = useRef<HTMLInputElement | null>(null);
  const isTypingRef = useRef(false);
  const stateRef = useRef(state);

  useLayoutEffect(() => {
    stateRef.current = state;
  }, [state]);

  useEffect(() => {
    if (!noteId) return;

    updateLastOpened(noteId).catch(error => {
      console.error('Failed to update lastOpened:', error);
    });

    const unsubscribe = subscribeToNote(
      noteId,
      updatedNote => {
        if (updatedNote === null) {
          toaster.info({
            title: 'Muistiinpano poistettu',
            description: 'Muistiinpano on poistettu.',
          });
          onClose();
          return;
        }

        const current = stateRef.current;
        const isSharedNote = updatedNote.category === 'shared';

        const shouldUpdateContent = isSharedNote
          ? !current.isSaving && !isTypingRef.current
          : !current.isEditMode ||
            (!current.hasChanges && !current.isSaving && !isTypingRef.current);

        const syncAction: Extract<EditorAction, { type: 'SYNC_REMOTE' }> = {
          type: 'SYNC_REMOTE',
        };

        if (shouldUpdateContent) {
          if (updatedNote.content !== current.content) {
            syncAction.content = updatedNote.content;
          }
          if (updatedNote.title !== current.title) {
            syncAction.title = updatedNote.title;
          }
        }

        if (updatedNote.category !== current.category) {
          syncAction.category = updatedNote.category;
        }

        if (
          syncAction.title !== undefined ||
          syncAction.content !== undefined ||
          syncAction.category !== undefined
        ) {
          dispatch(syncAction);
        }
      },
      () => {
        toaster.error({
          title: 'Virhe',
          description:
            'Muistiinpanon kuuntelu epäonnistui. Tarkista verkko tai oikeudet.',
        });
      }
    );

    return unsubscribe;
  }, [noteId, onClose]);

  useEffect(() => {
    const debounceTimeout = debounceTimeoutRef;
    const typingTimeout = typingTimeoutRef;

    return () => {
      const debounceId = debounceTimeout.current;
      const typingId = typingTimeout.current;
      if (debounceId) clearTimeout(debounceId);
      if (typingId) clearTimeout(typingId);
    };
  }, []);

  /**
   * Uploads every local image reference (blob URL for a newly inserted image,
   * base64 data URL for older notes) into Storage and returns the HTML whose
   * `src` values point at download URLs. Plain http(s) sources are never
   * re-uploaded. Throws when an upload fails so the caller skips the Firestore
   * write, and the mapping is only applied after every upload resolved — a
   * failed upload never writes half-replaced HTML. When no bucket is
   * configured the content is returned as-is.
   *
   * On failure the objects written before the error are deleted, so a retry
   * (which picks fresh image ids) does not leave orphans in Storage.
   */
  const uploadLocalImages = useCallback(
    async (content: string, noteId: string): Promise<string> => {
      if (!getNoteStorage()) return content;

      const dataUrls = findDataImageSources(content);
      const blobUrls = findBlobImageSources(content);
      if (dataUrls.length === 0 && blobUrls.length === 0) {
        return content;
      }

      const mapping = new Map<string, string>();
      const uploadedImageIds: string[] = [];

      try {
        // Upload sequentially: the first failure must abort before any mapping
        // is applied, so a failed upload never writes half-replaced HTML.
        for (const src of dataUrls) {
          // uploadNoteImage accepts data URLs directly and preserves their
          // content type; no decoding round-trip is needed.
          const imageId = generateImageId();
          // A failed upload must stop the rest so the note never stores a partial set of new URLs.
          // react-doctor-disable-next-line react-doctor/async-await-in-loop
          const downloadUrl = await uploadNoteImage(
            user!.uid,
            noteId,
            src,
            imageId
          );
          mapping.set(src, downloadUrl);
          uploadedImageIds.push(imageId);
        }

        for (const src of blobUrls) {
          // Read one local blob at a time so a missing object aborts before later uploads start.
          // react-doctor-disable-next-line react-doctor/async-await-in-loop
          const response = await fetch(src);
          if (!response.ok) {
            throw new Error(`Failed to read local image: ${response.status}`);
          }
          // react-doctor-disable-next-line react-doctor/async-await-in-loop
          const blob = await response.blob();
          const imageId = generateImageId();
          // A failed upload must stop the rest so the note never stores a partial set of new URLs.
          // react-doctor-disable-next-line react-doctor/async-await-in-loop
          const downloadUrl = await uploadNoteImage(
            user!.uid,
            noteId,
            blob,
            imageId
          );
          mapping.set(src, downloadUrl);
          uploadedImageIds.push(imageId);
        }
      } catch (error) {
        // Best effort: deleteUploadedImages logs and swallows per-object
        // errors, so the cleanup itself can never mask the upload failure.
        await deleteUploadedImages(user!.uid, noteId, uploadedImageIds);
        throw error;
      }

      return replaceImageSources(content, mapping);
    },
    [user]
  );

  const autoSave = useCallback(
    async (
      forceTitle?: string,
      forceContent?: string,
      forceCategory?: NoteCategory,
      allowViewMode?: boolean
    ) => {
      if (!user || state.isSaving || (!state.isEditMode && !allowViewMode)) {
        return;
      }

      const activeElement = document.activeElement as HTMLElement;
      const wasTitleInputFocused = activeElement === titleInputRef.current;

      const currentTitle = forceTitle !== undefined ? forceTitle : state.title;
      const currentContent =
        forceContent !== undefined ? forceContent : state.content;
      const currentCategory =
        forceCategory !== undefined ? forceCategory : state.category;

      const noteFields = {
        title: currentTitle.trim() || 'Nimetön',
        content: currentContent,
        category: currentCategory,
      };

      // New images are inserted as local blob URLs and older notes may still
      // hold base64 data URLs; both are uploaded to Storage before the
      // document is written. A failed upload must not write the document.
      let savedContent = currentContent;
      let newNoteIdForUpload: string | null = null;
      if (getNoteStorage()) {
        const hasLocalImages =
          findDataImageSources(currentContent).length > 0 ||
          findBlobImageSources(currentContent).length > 0;
        if (hasLocalImages) {
          // A note without an id yet needs one before its images can be
          // uploaded, because the Storage path is per note. The id is chosen
          // here and reused for the first document write below, so no document
          // is written until every upload has succeeded.
          const noteIdForUpload = state.currentNoteId ?? generateImageId();
          try {
            savedContent = await uploadLocalImages(
              currentContent,
              noteIdForUpload
            );
            if (!state.currentNoteId) {
              newNoteIdForUpload = noteIdForUpload;
            }
          } catch (error) {
            console.error('Note image upload failed:', error);
            dispatch({ type: 'SET_IS_SAVING', isSaving: false });
            toaster.error({
              title: 'Virhe',
              description: 'Kuvan tallennus epäonnistui.',
            });
            return;
          }
        }
      }

      // Firestore rejects documents over 1 MiB; say so instead of a generic
      // save error. Changes stay unsaved until the note shrinks. With a
      // bucket configured images live in Storage, so the text itself stays
      // small and this limit only guards the no-bucket base64 fallback.
      if (
        !getNoteStorage() &&
        noteByteSize(noteFields) > MAX_SAVEABLE_NOTE_BYTES
      ) {
        if (!toaster.isVisible(NOTE_TOO_LARGE_TOAST_ID)) {
          toaster.error({
            id: NOTE_TOO_LARGE_TOAST_ID,
            title: 'Muistiinpano on liian suuri',
            description:
              'Muutoksia ei tallennettu. Poista kuvia tai lyhennä sisältöä.',
          });
        }
        return;
      }

      dispatch({ type: 'SET_IS_SAVING', isSaving: true });
      try {
        const writeNoteId = state.currentNoteId ?? newNoteIdForUpload;
        if (newNoteIdForUpload) {
          // First save of a note that had images: create it with the id its
          // images were uploaded under, so their paths stay valid.
          await createNoteWithId(newNoteIdForUpload, {
            ...noteFields,
            content: savedContent,
            createdBy: user.uid,
          });
          dispatch({ type: 'SET_CURRENT_NOTE_ID', id: newNoteIdForUpload });
        } else if (writeNoteId) {
          await updateNote(writeNoteId, {
            ...noteFields,
            content: savedContent,
          });
        } else {
          const newNoteId = await createNote({
            ...noteFields,
            createdBy: user.uid,
          });
          dispatch({ type: 'SET_CURRENT_NOTE_ID', id: newNoteId });
        }

        dispatch({ type: 'SAVE_COMPLETE' });
      } catch (error) {
        console.error('Auto-save failed:', error);
        dispatch({ type: 'SET_IS_SAVING', isSaving: false });
        toaster.error({
          title: 'Virhe',
          description:
            'Automaattinen tallennus epäonnistui. Yritä tallentaa manuaalisesti.',
        });
      } finally {
        if (wasTitleInputFocused && titleInputRef.current) {
          setTimeout(() => {
            titleInputRef.current?.focus();
            const input = titleInputRef.current;
            if (input) {
              const length = input.value.length;
              input.setSelectionRange(length, length);
            }
          }, 10);
        }
      }
    },
    [user, state, uploadLocalImages]
  );

  const enterEditMode = useCallback(() => {
    dispatch({ type: 'SET_IS_EDIT_MODE', isEditMode: true });
    setTimeout(() => {
      titleInputRef.current?.focus();
    }, 100);
  }, []);

  const exitEditMode = useCallback(async () => {
    if (state.hasChanges && !state.isSaving) {
      await autoSave();
    }

    dispatch({ type: 'SET_IS_EDIT_MODE', isEditMode: false });
  }, [state.hasChanges, state.isSaving, autoSave]);

  const handleContentChange = useCallback(
    (newContent: string) => {
      const isCheckboxChange =
        !state.isEditMode &&
        state.content !== newContent &&
        (newContent.includes('data-checked="true"') ||
          newContent.includes('data-checked="false"'));

      if (!state.isEditMode && !isCheckboxChange) return;

      dispatch({ type: 'SET_CONTENT', content: newContent });
      dispatch({ type: 'SET_HAS_CHANGES', hasChanges: true });

      if (state.isEditMode) {
        isTypingRef.current = true;
      }

      if (debounceTimeoutRef.current) {
        clearTimeout(debounceTimeoutRef.current);
      }
      if (typingTimeoutRef.current) {
        clearTimeout(typingTimeoutRef.current);
      }

      if (state.isEditMode) {
        typingTimeoutRef.current = setTimeout(() => {
          isTypingRef.current = false;
        }, 500);
      }

      const autoSaveDelay = isCheckboxChange
        ? 100
        : state.category === 'shared'
          ? 400
          : 800;
      debounceTimeoutRef.current = setTimeout(() => {
        autoSave(undefined, newContent, undefined, isCheckboxChange);
      }, autoSaveDelay);
    },
    [autoSave, state.isEditMode, state.category, state.content]
  );

  const handleTitleChange = useCallback(
    (newTitle: string) => {
      if (!state.isEditMode) return;

      dispatch({ type: 'SET_TITLE', title: newTitle });
      dispatch({ type: 'SET_HAS_CHANGES', hasChanges: true });
      isTypingRef.current = true;

      if (debounceTimeoutRef.current) {
        clearTimeout(debounceTimeoutRef.current);
      }
      if (typingTimeoutRef.current) {
        clearTimeout(typingTimeoutRef.current);
      }

      typingTimeoutRef.current = setTimeout(() => {
        isTypingRef.current = false;
      }, 300);

      const titleAutoSaveDelay = state.category === 'shared' ? 600 : 1200;
      debounceTimeoutRef.current = setTimeout(() => {
        autoSave(newTitle, undefined, undefined);
      }, titleAutoSaveDelay);
    },
    [autoSave, state.isEditMode, state.category]
  );

  const handleCategoryChange = useCallback(
    (newCategory: NoteCategory) => {
      if (!state.isEditMode) return;

      dispatch({ type: 'SET_CATEGORY', category: newCategory });
      dispatch({ type: 'SET_HAS_CHANGES', hasChanges: true });

      if (debounceTimeoutRef.current) {
        clearTimeout(debounceTimeoutRef.current);
      }

      debounceTimeoutRef.current = setTimeout(() => {
        autoSave(undefined, undefined, newCategory);
      }, 500);
    },
    [autoSave, state.isEditMode]
  );

  const handleClose = useCallback(async () => {
    if (state.hasChanges && !state.isSaving && state.isEditMode) {
      await autoSave();
    }

    onClose();
  }, [state.hasChanges, state.isSaving, state.isEditMode, autoSave, onClose]);

  return {
    state,
    titleInputRef,
    enterEditMode,
    exitEditMode,
    handleContentChange,
    handleTitleChange,
    handleCategoryChange,
    handleClose,
  };
}
