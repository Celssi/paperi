'use client';

import {
  Box,
  Button,
  CardRoot,
  CardBody,
  CardHeader,
  Container,
  Flex,
  Heading,
  HStack,
  IconButton,
  Input,
  SimpleGrid,
  Text,
  VStack,
  useDisclosure,
} from '@chakra-ui/react';
import {
  Plus,
  MoreHorizontal,
  Edit,
  Trash2,
  Share,
  Lock,
  Search,
  X,
  Download,
} from 'lucide-react';
import { useEffect, useState, useCallback } from 'react';
import { useAuth } from '@/context/AuthContext';
import { Note, NoteCategory } from '@/types';
import { getUserNotes, deleteNote } from '@/lib/firestore';
import { formatDistanceToNow } from 'date-fns';
import { fi } from 'date-fns/locale';
import NoteEditor from './NoteEditor';
import { toaster } from '@/components/ui/toaster';
import {
  MenuRoot,
  MenuTrigger,
  MenuContent,
  MenuItem,
} from '@/components/ui/menu';
import { Tag } from '@/components/ui/tag';

interface NotesListProps {
  category: NoteCategory | 'all';
}

export default function NotesList({ category }: NotesListProps) {
  const [notes, setNotes] = useState<Note[]>([]);
  const [filteredNotes, setFilteredNotes] = useState<Note[]>([]);
  const [selectedNote, setSelectedNote] = useState<Note | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [preventCardClick, setPreventCardClick] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const { user } = useAuth();
  const { open: isOpen, onOpen, onClose } = useDisclosure();

  // Helper function to extract text from HTML content
  const extractTextFromHTML = useCallback((html: string): string => {
    const tempDiv = document.createElement('div');
    tempDiv.innerHTML = html;
    return tempDiv.textContent || tempDiv.innerText || '';
  }, []);

  // Filter notes based on search query
  const filterNotes = useCallback(
    (notesToFilter: Note[], query: string): Note[] => {
      if (!query.trim()) return notesToFilter;

      const searchTerm = query.toLowerCase().trim();
      return notesToFilter.filter(note => {
        const titleMatch = note.title.toLowerCase().includes(searchTerm);
        const contentText = extractTextFromHTML(note.content);
        const contentMatch = contentText.toLowerCase().includes(searchTerm);
        return titleMatch || contentMatch;
      });
    },
    [extractTextFromHTML]
  );

  useEffect(() => {
    if (!user) return;

    const unsubscribe = getUserNotes(user.uid, category, notesData => {
      setNotes(notesData);
      setIsLoading(false);
    });

    return unsubscribe;
  }, [user, category]);

  // Filter notes when notes or search query changes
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

  const getCategoryDisplay = (noteCategory: NoteCategory) => {
    return noteCategory === 'shared' ? 'Jaettu' : 'Yksityinen';
  };

  const getCategoryIcon = (noteCategory: NoteCategory) => {
    return noteCategory === 'shared' ? <Share size={14} /> : <Lock size={14} />;
  };

  const getCategoryColor = (noteCategory: NoteCategory) => {
    return noteCategory === 'shared' ? 'teal' : 'orange';
  };

  const convertHTMLToMarkdown = (html: string): string => {
    const tempDiv = document.createElement('div');
    tempDiv.innerHTML = html;

    const processNode = (node: Node): string => {
      if (node.nodeType === Node.TEXT_NODE) {
        return node.textContent || '';
      }

      if (node.nodeType !== Node.ELEMENT_NODE) {
        return '';
      }

      const element = node as HTMLElement;
      const children = Array.from(element.childNodes).map(processNode).join('');

      switch (element.tagName.toLowerCase()) {
        case 'p':
          return children + '\n\n';
        case 'br':
          return '\n';
        case 'strong':
        case 'b':
          return `**${children}**`;
        case 'em':
        case 'i':
          return `*${children}*`;
        case 'u':
        case 's':
          return `~~${children}~~`;
        case 'a':
          const href = element.getAttribute('href');
          return href ? `[${children}](${href})` : children;
        case 'h1':
          return `# ${children}\n\n`;
        case 'h2':
          return `## ${children}\n\n`;
        case 'h3':
          return `### ${children}\n\n`;
        case 'h4':
          return `#### ${children}\n\n`;
        case 'h5':
          return `##### ${children}\n\n`;
        case 'h6':
          return `###### ${children}\n\n`;
        case 'ul':
          if (element.classList.contains('task-list')) {
            return (
              Array.from(element.children)
                .map(li => processNode(li))
                .join('') + '\n'
            );
          }
          return (
            Array.from(element.children)
              .map(li => processNode(li))
              .join('') + '\n'
          );
        case 'ol':
          return (
            Array.from(element.children)
              .map((li, index) => {
                const content = processNode(li).replace(/^- /, '');
                return `${index + 1}. ${content}`;
              })
              .join('') + '\n'
          );
        case 'li':
          if (element.classList.contains('task-item')) {
            const checkbox = element.querySelector('input[type="checkbox"]');
            const taskItem = element as HTMLElement;
            const isChecked =
              checkbox?.hasAttribute('checked') ||
              taskItem.getAttribute('data-checked') === 'true';
            const textContent = Array.from(element.childNodes)
              .filter(
                node =>
                  node.nodeType === Node.TEXT_NODE ||
                  (node.nodeType === Node.ELEMENT_NODE &&
                    (node as HTMLElement).tagName !== 'INPUT')
              )
              .map(processNode)
              .join('')
              .trim();
            return `- [${isChecked ? 'x' : ' '}] ${textContent}\n`;
          }
          return `- ${children.trim()}\n`;
        case 'code':
          return `\`${children}\``;
        case 'pre':
          return `\`\`\`\n${children}\n\`\`\`\n\n`;
        case 'blockquote':
          return (
            children
              .split('\n')
              .map(line => (line ? `> ${line}` : '>'))
              .join('\n') + '\n\n'
          );
        default:
          return children;
      }
    };

    return processNode(tempDiv).trim();
  };

  const exportNotesToMarkdown = () => {
    if (notes.length === 0) {
      toaster.error({
        title: 'Virhe',
        description: 'Ei muistiinpanoja vietäväksi.',
      });
      return;
    }

    // Convert notes to markdown format
    let markdown = '# Paperi - Muistiinpanot\n\n';
    markdown += `Viety: ${new Date().toLocaleString('fi-FI')}\n\n`;
    markdown += '---\n\n';

    notes.forEach((note, index) => {
      // Add note metadata
      markdown += `## ${note.title || 'Nimetön'}\n\n`;
      markdown += `**Kategoria:** ${getCategoryDisplay(note.category)}\n\n`;
      markdown += `**Luotu:** ${note.createdAt.toDate().toLocaleString('fi-FI')}\n\n`;
      markdown += `**Päivitetty:** ${note.updatedAt.toDate().toLocaleString('fi-FI')}\n\n`;

      if (note.lastOpened) {
        markdown += `**Viimeksi avattu:** ${note.lastOpened.toDate().toLocaleString('fi-FI')}\n\n`;
      }

      // Add note content (convert HTML to markdown)
      const contentMarkdown = convertHTMLToMarkdown(note.content);
      markdown += `${contentMarkdown}\n\n`;

      // Add separator between notes
      if (index < notes.length - 1) {
        markdown += '---\n\n';
      }
    });

    // Create a Blob and download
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
  };

  if (isLoading) {
    return (
      <Container maxW="6xl" py={8}>
        <Text>Ladataan muistiinpanoja...</Text>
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
            {category === 'all'
              ? 'Kaikki Muistiinpanot'
              : category === 'shared'
                ? 'Jaetut Muistiinpanot'
                : 'Yksityiset Muistiinpanot'}
          </Heading>
          <HStack gap={2} w={{ base: 'full', md: 'auto' }}>
            <Button
              variant="outline"
              colorPalette="blue"
              onClick={exportNotesToMarkdown}
              size={{ base: 'md', md: 'md' }}
              flex={{ base: 1, md: 'unset' }}
            >
              <Download size={20} />
              Vie Markdown
            </Button>
            <Button
              colorPalette="blue"
              onClick={handleCreateNote}
              size={{ base: 'md', md: 'md' }}
              flex={{ base: 1, md: 'unset' }}
            >
              <Plus size={20} />
              Uusi Muistiinpano
            </Button>
          </HStack>
        </Flex>

        {/* Search Input */}
        <Box mb={6} position="relative">
          <Box
            position="absolute"
            left={3}
            top="50%"
            transform="translateY(-50%)"
            zIndex={2}
            pointerEvents="none"
          >
            <Search size={18} style={{ color: '#9CA3AF' }} />
          </Box>
          <Input
            placeholder="Hae muistiinpanojen otsikosta tai sisällöstä..."
            value={searchQuery}
            onChange={e => setSearchQuery(e.target.value)}
            size="md"
            bg="white"
            borderColor="gray.300"
            pl={10}
            pr={searchQuery ? 10 : 4}
            _focus={{
              borderColor: 'blue.400',
              boxShadow: '0 0 0 1px var(--chakra-colors-blue-400)',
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
              Ei hakutuloksia haulle "{searchQuery}"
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
                onClick={() => handleEditNote(note)}
                _hover={{
                  shadow: 'md',
                  borderColor: 'blue.200',
                }}
                transition="all 0.2s"
              >
                <CardHeader pb={2}>
                  <Flex justify="space-between" align="start">
                    <VStack align="start" gap={3} flex={1}>
                      <Tag
                        size="sm"
                        colorPalette={getCategoryColor(note.category)}
                        variant="solid"
                        borderRadius="full"
                        px={2}
                        py={1}
                        display="flex"
                        alignItems="center"
                        gap={1}
                        fontSize="xs"
                        startElement={getCategoryIcon(note.category)}
                      >
                        {getCategoryDisplay(note.category)}
                      </Tag>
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
