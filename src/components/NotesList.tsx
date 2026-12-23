'use client';

import { matchesFinnishQuery } from '@/lib/finnishSearch';
import NotesListSkeleton from './NotesListSkeleton';
import {
  Box,
  Button,
  Container,
  Flex,
  Heading,
  SimpleGrid,
  Text,
  useDisclosure,
} from '@chakra-ui/react';
import { Plus } from 'lucide-react';
import {
  useEffect,
  useState,
  useCallback,
  useMemo,
  useLayoutEffect,
  useReducer,
  useRef,
} from 'react';
import { useAuth } from '@/context/AuthContext';
import { Note, NoteCategory } from '@/types';
import { getUserNotes, deleteNote } from '@/lib/firestore';
import { deleteNoteImages } from '@/lib/noteStorage';
import { buildNotesMarkdownExport } from '@/lib/noteContent';
import { downloadBlob } from '@/lib/downloadFile';
import { importNotesFromMarkdown } from '@/lib/accountData';
import { NOTE_SECTIONS } from '@/lib/noteSections';
import NoteEditor from './NoteEditor';
import NoteCard from './NoteCard';
import NotesSearchInput from './NotesSearchInput';
import ConfirmDialog from './ConfirmDialog';
import { toaster } from '@/components/ui/toaster-instance';

interface NotesListProps {
  category: NoteCategory | 'all';
  onRegisterMarkdownExport?: (fn: (() => void) | null) => void;
  onRegisterMarkdownImport?: (fn: (() => void) | null) => void;
}

type NotesListState = {
  notes: Note[];
  isLoading: boolean;
  searchQuery: string;
};

type NotesListAction =
  | { type: 'SET_NOTES'; notes: Note[] }
  | { type: 'SET_LOADING'; isLoading: boolean }
  | { type: 'SET_SEARCH'; searchQuery: string };

function notesListReducer(
  state: NotesListState,
  action: NotesListAction
): NotesListState {
  switch (action.type) {
    case 'SET_NOTES':
      return { ...state, notes: action.notes };
    case 'SET_LOADING':
      return { ...state, isLoading: action.isLoading };
    case 'SET_SEARCH':
      return { ...state, searchQuery: action.searchQuery };
    default:
      return state;
  }
}

export default function NotesList({
  category,
  onRegisterMarkdownExport,
  onRegisterMarkdownImport,
}: NotesListProps) {
  const [state, dispatch] = useReducer(notesListReducer, {
    notes: [],
    isLoading: true,
    searchQuery: '',
  });
  const [selectedNote, setSelectedNote] = useState<Note | null>(null);
  const [pendingDelete, setPendingDelete] = useState<Note | null>(null);
  const importInputRef = useRef<HTMLInputElement>(null);
  const preventCardClickRef = useRef(false);
  const { user } = useAuth();
  const { open: isOpen, onOpen, onClose } = useDisclosure();

  const filteredNotes = useMemo(() => {
    const query = state.searchQuery.trim();
    if (!query) return state.notes;
    return state.notes.filter(note => matchesFinnishQuery(note.title, query));
  }, [state.notes, state.searchQuery]);

  useEffect(() => {
    if (!user) return;

    dispatch({ type: 'SET_LOADING', isLoading: true });

    const unsubscribe = getUserNotes(
      user.uid,
      category,
      notesData => {
        dispatch({ type: 'SET_NOTES', notes: notesData });
        dispatch({ type: 'SET_LOADING', isLoading: false });
      },
      () => {
        dispatch({ type: 'SET_LOADING', isLoading: false });
        toaster.error({
          title: 'Virhe',
          description:
            'Muistiinpanojen lataus epäonnistui. Tarkista verkko tai Firestore-indeksit.',
        });
      }
    );

    return unsubscribe;
  }, [user, category]);

  const handleCreateNote = () => {
    setSelectedNote(null);
    onOpen();
  };

  const handleEditNote = (note: Note) => {
    if (preventCardClickRef.current) return;
    setSelectedNote(note);
    onOpen();
  };

  const handleDeleteNote = async (noteId: string) => {
    preventCardClickRef.current = true;
    try {
      await deleteNote(noteId);
      // Storage images are cleaned up after the document is gone and without
      // waiting: a hanging or failed listing must never delay the deletion the
      // user already confirmed. deleteNoteImages logs and swallows errors.
      if (user) {
        void deleteNoteImages(user.uid, noteId);
      }
      toaster.success({
        title: 'Onnistui',
        description: 'Muistiinpano poistettu onnistuneesti.',
      });
    } catch (error) {
      console.error('Delete note failed:', error);
      toaster.error({
        title: 'Virhe',
        description: 'Muistiinpanon poistaminen epäonnistui.',
      });
    }
    setTimeout(() => {
      preventCardClickRef.current = false;
    }, 250);
  };

  /** NoteCardin valikko kutsuu tätä; poisto vaatii vielä vahvistuksen. */
  const handleRequestDeleteNote = (noteId: string) => {
    const note = state.notes.find(n => n.id === noteId);
    if (!note) return;
    setPendingDelete(note);
  };

  const handleConfirmDeleteNote = () => {
    if (pendingDelete) handleDeleteNote(pendingDelete.id);
    setPendingDelete(null);
  };

  const exportNotesToMarkdown = useCallback(() => {
    if (state.notes.length === 0) {
      toaster.error({
        title: 'Virhe',
        description: 'Ei muistiinpanoja vietäväksi.',
      });
      return;
    }

    const markdown = buildNotesMarkdownExport(state.notes);

    downloadBlob(
      new Blob([markdown], { type: 'text/markdown;charset=utf-8' }),
      `paperi-muistiinpanot-${new Date().toISOString().split('T')[0]}.md`
    );

    toaster.success({
      title: 'Onnistui',
      description: `${state.notes.length} muistiinpanoa viety markdownina.`,
    });
  }, [state.notes]);

  const importNotesFromFile = useCallback(() => {
    importInputRef.current?.click();
  }, []);

  const handleImportFile = async (file: File | undefined) => {
    if (!file || !user) return;
    try {
      const markdown = await file.text();
      const count = await importNotesFromMarkdown(user.uid, markdown);
      toaster.success({
        title: 'Onnistui',
        description: `${count} muistiinpanoa tuotu.`,
      });
    } catch (error) {
      toaster.error({
        title: 'Virhe',
        description:
          error instanceof Error
            ? error.message
            : 'Tuonti epäonnistui. Tarkista tiedosto.',
      });
    } finally {
      if (importInputRef.current) importInputRef.current.value = '';
    }
  };

  useLayoutEffect(() => {
    onRegisterMarkdownExport?.(exportNotesToMarkdown);
    return () => onRegisterMarkdownExport?.(null);
  }, [exportNotesToMarkdown, onRegisterMarkdownExport]);

  useLayoutEffect(() => {
    onRegisterMarkdownImport?.(importNotesFromFile);
    return () => onRegisterMarkdownImport?.(null);
  }, [importNotesFromFile, onRegisterMarkdownImport]);

  return (
    <>
      <Container
        as="main"
        id="paaosio"
        maxW="6xl"
        py={{ base: 4, md: 8 }}
        px={{ base: 3, md: 6 }}
      >
        <Flex
          justify="space-between"
          align={{ base: 'start', md: 'center' }}
          mb={{ base: 6, md: 8 }}
          direction={{ base: 'column', md: 'row' }}
          gap={{ base: 4, md: 0 }}
        >
          <Heading as="h1" size={{ base: 'lg', md: 'xl' }} color="fg.heading">
            {NOTE_SECTIONS[category].pageTitle}
          </Heading>
          <Button
            colorPalette="ink"
            onClick={handleCreateNote}
            size={{ base: 'lg', md: 'md' }}
            minH="44px"
            w={{ base: 'full', md: 'auto' }}
          >
            <Plus size={20} aria-hidden />
            Uusi muistiinpano
          </Button>
        </Flex>

        <input
          ref={importInputRef}
          type="file"
          accept=".md,text/markdown,text/plain"
          hidden
          onChange={event => void handleImportFile(event.target.files?.[0])}
        />

        <NotesSearchInput
          value={state.searchQuery}
          onChange={searchQuery =>
            dispatch({ type: 'SET_SEARCH', searchQuery })
          }
        />

        {state.isLoading ? (
          <NotesListSkeleton />
        ) : state.notes.length === 0 ? (
          <Box textAlign="center" py={20}>
            <Text fontSize="lg" color="fg.inkStrong">
              Ei vielä muistiinpanoja
            </Text>
          </Box>
        ) : filteredNotes.length === 0 ? (
          <Box as="output" display="block" textAlign="center" py={20}>
            <Text fontSize="lg" color="fg.inkStrong">
              {`Ei hakutuloksia haulle "${state.searchQuery}"`}
            </Text>
            <Text fontSize="sm" color="fg.ink" mt={2}>
              Kokeile eri hakusanoja tai tyhjennä haku nähdäksesi kaikki
              muistiinpanot
            </Text>
          </Box>
        ) : (
          <SimpleGrid columns={{ base: 1, md: 2, lg: 3 }} gap={6}>
            {filteredNotes.map(note => (
              <NoteCard
                key={note.id}
                note={note}
                onEdit={handleEditNote}
                onDelete={handleRequestDeleteNote}
              />
            ))}
          </SimpleGrid>
        )}
      </Container>

      {isOpen && (
        <NoteEditor
          key={selectedNote?.id ?? 'new'}
          note={selectedNote}
          isOpen={isOpen}
          onClose={onClose}
          defaultCategory={category === 'all' ? 'private' : category}
        />
      )}

      {pendingDelete && (
        <ConfirmDialog
          open
          title="Poista muistiinpano?"
          description="Muistiinpano poistetaan pysyvästi. Hanki ensin varmuuskopio, jos haluat tallentaa sen."
          onClose={() => setPendingDelete(null)}
          onConfirm={handleConfirmDeleteNote}
        />
      )}
    </>
  );
}
