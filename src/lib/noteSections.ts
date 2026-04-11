import type { NoteCategory } from '@/types';

export type NoteSectionKey = NoteCategory | 'all';

export interface NoteSectionLabels {
  tabLabel: string;
  pageTitle: string;
  drawerLabel: string;
}

export const NOTE_SECTIONS: Record<NoteSectionKey, NoteSectionLabels> = {
  all: {
    tabLabel: 'Kaikki',
    pageTitle: 'Kaikki Muistiinpanot',
    drawerLabel: 'Kaikki Muistiinpanot',
  },
  shared: {
    tabLabel: 'Jaetut',
    pageTitle: 'Jaetut Muistiinpanot',
    drawerLabel: 'Jaetut Muistiinpanot',
  },
  private: {
    tabLabel: 'Yksityiset',
    pageTitle: 'Yksityiset Muistiinpanot',
    drawerLabel: 'Yksityiset Muistiinpanot',
  },
};

export const NOTE_SECTION_ORDER: NoteSectionKey[] = [
  'all',
  'shared',
  'private',
];
