'use client';

import {
  chakra,
  CardRoot,
  CardBody,
  CardHeader,
  Flex,
  IconButton,
  Text,
  VStack,
} from '@chakra-ui/react';
import { MoreHorizontal, Edit, Trash2 } from 'lucide-react';
import { formatDistanceToNow } from 'date-fns';
import { fi } from 'date-fns/locale';
import { Note } from '@/types';
import { NoteCategoryTag } from './NoteCategoryTag';
import {
  MenuRoot,
  MenuTrigger,
  MenuContent,
  MenuItem,
} from '@/components/ui/menu';

interface NoteCardProps {
  note: Note;
  onEdit: (note: Note) => void;
  onDelete: (noteId: string) => void;
}

export default function NoteCard({ note, onEdit, onDelete }: NoteCardProps) {
  const title = note.title || 'Nimetön';
  return (
    <CardRoot
      size="sm"
      variant="outline"
      cursor="pointer"
      borderRadius="xl"
      borderColor="paper.200"
      shadow="sm"
      position="relative"
      onClick={() => onEdit(note)}
      _hover={{
        shadow: 'md',
        borderColor: 'ink.300',
        transform: 'translateY(-1px)',
      }}
      css={{
        '&:has(.note-card-open:focus-visible)': {
          outline: '3px solid var(--chakra-colors-ink-500)',
          outlineOffset: '2px',
          borderColor: 'var(--chakra-colors-ink-500)',
          boxShadow: 'var(--chakra-shadows-md)',
        },
      }}
      transition="all 0.2s"
    >
      <CardHeader pb={2}>
        <Flex justify="space-between" align="start">
          <VStack align="start" gap={3} flex={1}>
            <NoteCategoryTag category={note.category} />
            {/* Real button so the card opens with Tab + Enter/Space. Its
                ::after overlay stretches the hit area over the whole card
                (well over 44px); the options button sits above it. */}
            <chakra.button
              type="button"
              className="note-card-open"
              textAlign="left"
              w="full"
              minH="44px"
              p={0}
              bg="transparent"
              color="inherit"
              cursor="pointer"
              outline="none"
              fontWeight="semibold"
              fontSize="md"
              lineHeight="short"
              display="flex"
              alignItems="center"
              _after={{
                content: '""',
                position: 'absolute',
                inset: 0,
                borderRadius: 'inherit',
              }}
            >
              <chakra.span
                css={{
                  display: '-webkit-box',
                  WebkitLineClamp: 2,
                  WebkitBoxOrient: 'vertical',
                  overflow: 'hidden',
                }}
              >
                {title}
              </chakra.span>
            </chakra.button>
          </VStack>
          <MenuRoot closeOnSelect={true}>
            <MenuTrigger asChild>
              <IconButton
                variant="ghost"
                size="sm"
                minW="44px"
                minH="44px"
                mt={-2}
                me={-2}
                position="relative"
                zIndex={1}
                color="ink.600"
                aria-label={`Muistiinpanon ${title} valinnat`}
                onClick={e => e.stopPropagation()}
              >
                <MoreHorizontal size={18} aria-hidden />
              </IconButton>
            </MenuTrigger>
            <MenuContent onClick={e => e.stopPropagation()}>
              <MenuItem
                value="edit"
                onClick={e => {
                  e.stopPropagation();
                  onEdit(note);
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
                  onDelete(note.id);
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
        <Text fontSize="xs" color={{ base: 'ink.600', _dark: 'gray.400' }}>
          {noteTimestampLabel(note)}
        </Text>
      </CardBody>
    </CardRoot>
  );
}

const relative = (date: Date) =>
  formatDistanceToNow(date, { addSuffix: true, locale: fi });

/** "Päivitetty" always reflects content edits; opening only adds "avattu". */
function noteTimestampLabel(note: Note): string {
  if (!note.updatedAt) return 'Juuri nyt';
  const updated = note.updatedAt.toDate();
  const opened = note.lastOpened?.toDate();
  const label = `Päivitetty ${relative(updated)}`;
  return opened && opened.getTime() > updated.getTime() + 60_000
    ? `${label} · avattu ${relative(opened)}`
    : label;
}
