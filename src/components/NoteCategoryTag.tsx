'use client';

import { Tag } from '@/components/ui/tag';
import type { NoteCategory } from '@/types';
import {
  noteCategoryColorPalette,
  noteCategoryLabel,
} from '@/lib/noteCategory';
import { NoteCategoryIcon } from '@/components/NoteCategoryIcon';

export interface NoteCategoryTagProps {
  category: NoteCategory;
  iconSize?: number;
  size?: 'sm' | 'md' | 'lg';
}

export function NoteCategoryTag({
  category,
  iconSize = 14,
  size = 'sm',
}: NoteCategoryTagProps) {
  return (
    <Tag
      size={size}
      variant="subtle"
      colorPalette={noteCategoryColorPalette(category)}
      borderRadius="full"
      px={2.5}
      py={1}
      fontSize="xs"
      fontWeight="semibold"
      letterSpacing="0.02em"
      display="inline-flex"
      alignItems="center"
      gap={1}
      startElement={
        <NoteCategoryIcon category={category} size={iconSize} strokeWidth={2} />
      }
    >
      {noteCategoryLabel(category)}
    </Tag>
  );
}
