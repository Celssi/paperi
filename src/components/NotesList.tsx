'use client';

import {
  Box,
  Button,
  CardRoot,
  CardBody,
  CardHeader,
  Center,
  Container,
  Flex,
  Heading,
  IconButton,
  Input,
  SimpleGrid,
  Spinner,
  Text,
  VStack,
  useDisclosure,
} from '@chakra-ui/react';
import { Plus, MoreHorizontal, Edit, Trash2, Search, X } from 'lucide-react';
import { useEffect, useState, useCallback } from 'react';
import { useAuth } from '@/context/AuthContext';
import { Note, NoteCategory } from '@/types';
import { getUserNotes, deleteNote } from '@/lib/firestore';
import { extractPlainTextFromNoteHtml } from '@/lib/noteHtml';
import { buildNotesMarkdownExport } from '@/lib/noteContent';
import { NOTE_SECTIONS } from '@/lib/noteSections';
import { formatDistanceToNow } from 'date-fns';
import { fi } from 'date-fns/locale';
import NoteEditor from './NoteEditor';
import { NoteCategoryTag } from './NoteCategoryTag';
import { toaster } from '@/components/ui/toaster';
import {
  MenuRoot,
  MenuTrigger,
  MenuContent,
  MenuItem,
} from '@/components/ui/menu';

interface NotesListProps {
  category: NoteCategory | 'all';
  onRegisterMarkdownExport?: (fn: (() => void) | null) => void;
}

export default function NotesList({
  category,
  onRegisterMarkdownExport,
}: NotesListProps) {
  const [notes, setNotes] = useState<Note[]>([]);
  const [filteredNotes, setFilteredNotes] = useState<Note[]>([]);
  const [selectedNote, setSelectedNote] = useState<Note | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [preventCardClick, setPreventCardClick] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const { user } = useAuth();
  const { open: isOpen, onOpen, onClose } = useDisclosure();

  const filterNotes = useCallback(
    (notesToFilter: Note[], query: string): Note[] => {
      if (!query.trim()) return notesToFilter;

      const searchTerm = query.toLowerCase().trim();
      return notesToFilter.filter(note => {
        const titleMatch = note.title.toLowerCase().includes(searchTerm);
        const contentText = extractPlainTextFromNoteHtml(note.content);
        const contentMatch = contentText.toLowerCase().includes(searchTerm);
        return titleMatch || contentMatch;
      });
    },
    []
  );

  useEffect(() => {
    if (!user) return;

    const unsubscribe = getUserNotes(
      user.uid,
      category,
      notesData => {
        setNotes(notesData);
        setIsLoading(false);
      },
      () => {
        setIsLoading(false);
        toaster.error({
          title: 'Virhe',
          description:
            'Muistiinpanojen lataus epäonnistui. Tarkista verkko tai Firestore-indeksit.',
        });
      }
    );

    return unsubscribe;
  }, [user, category]);

  useEffect(() => {
    setFilteredNotes(filterNotes(notes, searchQuery));
  }, [notes, searchQuery, filterNotes]);

  const handleCreateNote = () => {
    setSelectedNote(null);
    onOpen();
  };

  const handleEditNote = (note: Note) => {
    if (preventCardClick) return;
    setSelectedNote(note);
    onOpen();
  };

  const handleDeleteNote = async (noteId: string) => {
    setPreventCardClick(true);
    try {
      await deleteNote(noteId);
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
    setTimeout(() => setPreventCardClick(false), 250);
  };

  const exportNotesToMarkdown = useCallback(() => {
    if (notes.length === 0) {
      toaster.error({
        title: 'Virhe',
        description: 'Ei muistiinpanoja vietäväksi.',
      });
      return;
    }

    const markdown = buildNotesMarkdownExport(notes);

    const blob = new Blob([markdown], { type: 'text/markdown;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    const filename = `paperi-muistiinpanot-${new Date().toISOString().split('T')[0]}.md`;
    link.download = filename;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);

    toaster.success({
      title: 'Onnistui',
      description: `${notes.length} muistiinpanoa viety markdownina.`,
    });
  }, [notes]);

  useEffect(() => {
    onRegisterMarkdownExport?.(exportNotesToMarkdown);
    return () => onRegisterMarkdownExport?.(null);
  }, [onRegisterMarkdownExport, exportNotesToMarkdown]);

  if (isLoading) {
    return (
      <Container maxW="6xl" py={8}>
        <Center minH="40vh">
          <Spinner size="lg" color="ink.500" />
        </Center>
      </Container>
    );
  }

  return (
    <>
      <Container maxW="6xl" py={{ base: 4, md: 8 }} px={{ base: 4, md: 6 }}>
        <Flex
          justify="space-between"
          align={{ base: 'start', md: 'center' }}
          mb={{ base: 6, md: 8 }}
          direction={{ base: 'column', md: 'row' }}
          gap={{ base: 4, md: 0 }}
        >
          <Heading size={{ base: 'md', md: 'lg' }}>
            {NOTE_SECTIONS[category].pageTitle}
          </Heading>
          <Button
            colorPalette="ink"
            onClick={handleCreateNote}
            size={{ base: 'md', md: 'md' }}
            w={{ base: 'full', md: 'auto' }}
          >
            <Plus size={20} />
            Uusi Muistiinpano
          </Button>
        </Flex>

        <Box mb={6} position="relative">
          <Box
            position="absolute"
            left={4}
            top="50%"
            transform="translateY(-50%)"
            zIndex={2}
            pointerEvents="none"
            color="ink.500"
          >
            <Search size={20} strokeWidth={2} aria-hidden />
          </Box>
          <Input
            placeholder="Hae muistiinpanojen otsikosta tai sisällöstä..."
            value={searchQuery}
            onChange={e => setSearchQuery(e.target.value)}
            size="lg"
            bg="white"
            borderWidth="1px"
            borderColor="paper.200"
            borderRadius="xl"
            pl={11}
            pr={searchQuery ? 11 : 4}
            color="gray.800"
            _placeholder={{ color: 'gray.500' }}
            boxShadow="sm"
            _hover={{
              borderColor: 'ink.200',
              boxShadow: 'md',
            }}
            _focus={{
              borderColor: 'ink.500',
              boxShadow:
                '0 0 0 1px var(--chakra-colors-ink-500), 0 1px 2px 0 rgba(0, 0, 0, 0.05)',
            }}
            _focusVisible={{
              borderColor: 'ink.500',
              boxShadow:
                '0 0 0 1px var(--chakra-colors-ink-500), 0 1px 2px 0 rgba(0, 0, 0, 0.05)',
            }}
          />
          {searchQuery && (
            <Box
              position="absolute"
              right={2}
              top="50%"
              transform="translateY(-50%)"
              zIndex={2}
            >
              <IconButton
                aria-label="Clear search"
                size="sm"
                variant="ghost"
                onClick={() => setSearchQuery('')}
              >
                <X size={16} />
              </IconButton>
            </Box>
          )}
        </Box>

        {notes.length === 0 ? (
          <Box textAlign="center" py={20}>
            <Text fontSize="lg" color="gray.500">
              Ei vielä muistiinpanoja
            </Text>
          </Box>
        ) : filteredNotes.length === 0 ? (
          <Box textAlign="center" py={20}>
            <Text fontSize="lg" color="gray.500">
              {`Ei hakutuloksia haulle "${searchQuery}"`}
            </Text>
            <Text fontSize="sm" color="gray.400" mt={2}>
              Kokeile eri hakusanoja tai tyhjennä haku nähdäksesi kaikki
              muistiinpanot
            </Text>
          </Box>
        ) : (
          <SimpleGrid columns={{ base: 1, md: 2, lg: 3 }} gap={6}>
            {filteredNotes.map(note => (
              <CardRoot
                key={note.id}
                size="sm"
                variant="outline"
                cursor="pointer"
                borderRadius="xl"
                borderColor="paper.200"
                shadow="sm"
                onClick={() => handleEditNote(note)}
                _hover={{
                  shadow: 'md',
                  borderColor: 'ink.200',
                }}
                transition="all 0.2s"
              >
                <CardHeader pb={2}>
                  <Flex justify="space-between" align="start">
                    <VStack align="start" gap={3} flex={1}>
                      <NoteCategoryTag category={note.category} />
                      <Text
                        fontWeight="semibold"
                        fontSize="md"
                        lineClamp={2}
                        css={{
                          display: '-webkit-box',
                          WebkitLineClamp: 2,
                          WebkitBoxOrient: 'vertical',
                          overflow: 'hidden',
                        }}
                      >
                        {note.title || 'Nimetön'}
                      </Text>
                    </VStack>
                    <MenuRoot closeOnSelect={true}>
                      <MenuTrigger asChild>
                        <IconButton
                          variant="ghost"
                          size="sm"
                          aria-label="Note options"
                          onClick={e => e.stopPropagation()}
                        >
                          <MoreHorizontal size={16} />
                        </IconButton>
                      </MenuTrigger>
                      <MenuContent onClick={e => e.stopPropagation()}>
                        <MenuItem
                          value="edit"
                          onClick={e => {
                            e.stopPropagation();
                            handleEditNote(note);
                          }}
                        >
                          <Edit size={16} />
                          Muokkaa
                        </MenuItem>
                        <MenuItem
                          value="delete"
                          color="red.500"
                          onClick={e => {
                            e.stopPropagation();
                            handleDeleteNote(note.id);
                          }}
                        >
                          <Trash2 size={16} />
                          Poista
                        </MenuItem>
                      </MenuContent>
                    </MenuRoot>
                  </Flex>
                </CardHeader>
                <CardBody pt={0}>
                  <Text fontSize="xs" color="gray.400">
                    {note.lastOpened
                      ? `Viimeksi avattu ${formatDistanceToNow(
                          note.lastOpened.toDate(),
                          {
                            addSuffix: true,
                            locale: fi,
                          }
                        )}`
                      : note.updatedAt
                        ? `Päivitetty ${formatDistanceToNow(
                            note.updatedAt.toDate(),
                            {
                              addSuffix: true,
                              locale: fi,
                            }
                          )}`
                        : 'Juuri nyt'}
                  </Text>
                </CardBody>
              </CardRoot>
            ))}
          </SimpleGrid>
        )}
      </Container>

      {isOpen && (
        <NoteEditor
          note={selectedNote}
          isOpen={isOpen}
          onClose={onClose}
          defaultCategory={category === 'all' ? 'private' : category}
        />
      )}
    </>
  );
}
