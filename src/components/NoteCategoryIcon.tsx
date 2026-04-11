'use client';

import { Lock, Share } from 'lucide-react';
import type { NoteCategory } from '@/types';

interface NoteCategoryIconProps {
  category: NoteCategory;
  size: number;
  strokeWidth?: number;
}

export function NoteCategoryIcon({
  category,
  size,
  strokeWidth = 2,
}: NoteCategoryIconProps) {
  return category === 'shared' ? (
    <Share size={size} strokeWidth={strokeWidth} />
  ) : (
    <Lock size={size} strokeWidth={strokeWidth} />
  );
}
