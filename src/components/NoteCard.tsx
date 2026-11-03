'use client';

import {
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
  return (
    <CardRoot
      size="sm"
      variant="outline"
      cursor="pointer"
      borderRadius="xl"
      borderColor="paper.200"
      shadow="sm"
      onClick={() => onEdit(note)}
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
        <Text fontSize="xs" color="gray.400">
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
